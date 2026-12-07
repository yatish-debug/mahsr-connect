"""
MAHSR Connect — Integrated High-Speed Rail Passenger Platform Backend Engine
FastAPI + Uvicorn + Server-Sent Events (SSE) Real-Time Telemetry & Simulation Engine
"""

import os
import asyncio
import json
from datetime import datetime
from typing import Set, Optional, Dict, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse, HTMLResponse, Response, JSONResponse

from storage import initialize_storage
from routers import planner, booking, operations, simulator

# -----------------------------------------------------------------------------
# Real-Time SSE Event Broadcaster
# -----------------------------------------------------------------------------

class EventBroadcaster:
    """
    In-memory async pub/sub manager for Server-Sent Events (SSE).
    Supports client-level filtering by booking_id and train_id.
    """
    def __init__(self):
        self._subscribers: Set[asyncio.Queue] = set()
        self._meta: Dict[asyncio.Queue, Dict[str, Optional[str]]] = {}
        self._lock = asyncio.Lock()

    async def subscribe(self, booking_id: Optional[str] = None, train_id: Optional[str] = None) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        async with self._lock:
            self._subscribers.add(q)
            self._meta[q] = {"booking_id": booking_id, "train_id": train_id}
        return q

    async def unsubscribe(self, q: asyncio.Queue):
        async with self._lock:
            self._subscribers.discard(q)
            self._meta.pop(q, None)

    async def broadcast(
        self,
        event_type: str,
        payload: Dict[str, Any],
        target_booking_id: Optional[str] = None,
        target_train_id: Optional[str] = None
    ):
        event_data = {
            "event": event_type,
            "data": payload,
            "timestamp": datetime.utcnow().isoformat() + "Z"
        }
        json_str = json.dumps(event_data)
        sse_message = f"event: {event_type}\ndata: {json_str}\n\n"

        async with self._lock:
            for q, meta in list(self._meta.items()):
                # Filter matching
                b_match = not target_booking_id or not meta["booking_id"] or meta["booking_id"] == target_booking_id
                t_match = not target_train_id or not meta["train_id"] or meta["train_id"] == target_train_id

                if b_match and t_match:
                    try:
                        q.put_nowait(sse_message)
                    except asyncio.QueueFull:
                        pass

    @property
    def active_connections_count(self) -> int:
        return len(self._subscribers)


broadcaster = EventBroadcaster()
_main_loop: Optional[asyncio.AbstractEventLoop] = None


def broadcast_event_sync(
    event_type: str,
    payload: Dict[str, Any],
    target_booking_id: Optional[str] = None,
    target_train_id: Optional[str] = None
):
    """Bridge for synchronous router contexts to broadcast async SSE messages thread-safely."""
    global _main_loop
    if _main_loop and _main_loop.is_running():
        try:
            asyncio.run_coroutine_threadsafe(
                broadcaster.broadcast(
                    event_type=event_type,
                    payload=payload,
                    target_booking_id=target_booking_id,
                    target_train_id=target_train_id
                ),
                _main_loop
            )
        except Exception as e:
            print("Error broadcasting SSE event:", e)


# -----------------------------------------------------------------------------
# Lifespan Context Manager
# -----------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    global _main_loop
    _main_loop = asyncio.get_running_loop()
    initialize_storage()
    print("✓ MAHSR Connect Backend Storage Initialized.")
    yield
    print("Shutting down MAHSR Connect Backend Engine.")


# -----------------------------------------------------------------------------
# FastAPI App Creation & Middleware
# -----------------------------------------------------------------------------

app = FastAPI(
    title="MAHSR Connect — High-Speed Rail Backend Engine",
    description="Integrated Digital Passenger Platform for Mumbai–Ahmedabad High-Speed Rail (MAHSR).",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for all frontends (Vercel, Localhost, Render, Custom Domains)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_origin_regex=r"^https://.*\.vercel\.app$|^https://.*\.onrender\.com$|^http://localhost(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Register Routers
app.include_router(planner.router)
app.include_router(booking.router)
app.include_router(operations.router)
app.include_router(simulator.router)


# -----------------------------------------------------------------------------
# Real-Time SSE Endpoint
# -----------------------------------------------------------------------------

@app.get("/api/stream/events", summary="Server-Sent Events (SSE) Stream")
async def sse_stream(
    request: Request,
    booking_id: Optional[str] = Query(None, description="Optional booking ID to filter events"),
    train_id: Optional[str] = Query(None, description="Optional train ID to filter events")
):
    """
    FR-G1 & Section 7.2: Server-Sent Events (SSE) real-time stream.
    Pushes live JSON events:
    - NOTIFICATION (Lifecycle alerts)
    - PLATFORM_CHANGE (Urgent platform reassignment overrides)
    - TELEMETRY_UPDATE (Corridor progress, speeds, auto-adjusted ETAs)
    - PHASE_CHANGE (Transitions between PRE_BOARDING, IN_TRANSIT, ARRIVING)
    """
    queue = await broadcaster.subscribe(booking_id=booking_id, train_id=train_id)

    async def event_generator():
        # Push initial connection handshake
        init_payload = json.dumps({
            "event": "CONNECTED",
            "message": "Connected to MAHSR High-Speed Rail Real-Time SSE Stream",
            "booking_id": booking_id,
            "train_id": train_id,
            "timestamp": datetime.utcnow().isoformat() + "Z"
        })
        yield f"event: CONNECTED\ndata: {init_payload}\n\n"

        try:
            while True:
                # If client disconnected, break
                if await request.is_disconnected():
                    break

                try:
                    # Wait for next event with a 15-second timeout for keep-alive heartbeat
                    message = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield message
                except asyncio.TimeoutError:
                    # Keep-alive heartbeat ping
                    yield ": keep-alive heartbeat\n\n"
        finally:
            await broadcaster.unsubscribe(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


# -----------------------------------------------------------------------------
# Root & Health Endpoints
# -----------------------------------------------------------------------------

@app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False, response_class=HTMLResponse)
async def serve_landing_page(request: Request):
    if request.method == "HEAD":
        return Response(status_code=200, headers={"Cache-Control": "no-store"})
    # If production build dist/ exists, serve it
    dist_index = os.path.join(os.path.dirname(__file__), "dist", "index.html")
    if os.path.exists(dist_index):
        return FileResponse(dist_index)

    return HTMLResponse("""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MAHSR Connect — High-Speed Rail Backend Engine</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: #121212;
      color: #F8F0E6;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background: #1C1C1C;
      border: 1px solid #333;
      border-left: 6px solid #D32F2F;
      border-radius: 16px;
      padding: 36px 32px;
      max-width: 580px;
      width: 90%;
      box-shadow: 0 20px 40px rgba(0,0,0,0.6);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 14px;
      background: rgba(46, 125, 50, 0.2);
      border: 1px solid #2e7d32;
      color: #4caf50;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.8px;
      margin-bottom: 16px;
      text-transform: uppercase;
      font-family: monospace;
    }
    .pulse {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #4caf50;
      animation: pulse-dot 1.5s infinite;
    }
    @keyframes pulse-dot {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(1.3); }
      100% { opacity: 1; transform: scale(1); }
    }
    h1 {
      margin: 0 0 10px 0;
      font-size: 24px;
      color: #FFFFFF;
      font-weight: 800;
      letter-spacing: 0.3px;
    }
    p {
      color: #AAAAAA;
      font-size: 13px;
      line-height: 1.6;
      margin: 0 0 22px 0;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 22px;
    }
    .btn {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 11px 14px;
      background: #262626;
      color: #C2A24F;
      border: 1px solid #3d3d3d;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 12px;
      font-family: monospace;
      transition: all 0.2s;
    }
    .btn:hover {
      background: #D32F2F;
      color: #FFFFFF;
      border-color: #D32F2F;
    }
    .btn-primary {
      background: #D32F2F;
      color: #FFFFFF;
      border-color: #D32F2F;
      grid-column: span 2;
      font-size: 13px;
    }
    .btn-primary:hover {
      background: #B71C1C;
    }
    .footer {
      border-top: 1px solid #2a2a2a;
      padding-top: 16px;
      font-size: 12px;
      color: #888;
      line-height: 1.5;
    }
    .footer strong {
      color: #FFF;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge"><span class="pulse"></span> Live & Operational • Render</div>
    <h1>MAHSR Connect Backend API</h1>
    <p>High-Speed Bullet Train Digital Operations Engine (Mumbai–Ahmedabad High-Speed Rail Corridor). Serving real-time telemetry, Server-Sent Events (SSE), and cryptographic HMAC-SHA256 ticketing.</p>
    
    <div class="grid">
      <a href="/docs" class="btn btn-primary">📖 Open Interactive Swagger API Docs (/docs)</a>
      <a href="/health" class="btn">🩺 Health Check (/health)</a>
      <a href="/api/stations" class="btn">🚉 Corridor Stations</a>
      <a href="/api/trains/search?origin=BKC&destination=ADI" class="btn">🚅 Search Bullet Trains</a>
      <a href="/api/stream/events" class="btn">⚡ Real-Time SSE Stream</a>
    </div>

    <div class="footer">
      💡 <strong>Architecture Note:</strong> This Render service hosts the <strong>Python FastAPI Telemetry Backend</strong>. The interactive passenger interface is deployed on <strong>Vercel</strong> pointing to this backend.
    </div>
  </div>
</body>
</html>""")


@app.api_route("/api", methods=["GET", "HEAD"])
async def api_root(request: Request):
    if request.method == "HEAD":
        return Response(status_code=200, headers={"Cache-Control": "no-store"})
    return {
        "service": "MAHSR Connect Backend Engine",
        "corridor": "Mumbai - Ahmedabad High-Speed Rail",
        "design_speed_kmh": 320,
        "operating_voltage": "25 kV AC 50 Hz",
        "documentation": "/docs",
        "endpoints": {
            "stations": "/api/stations",
            "trains_search": "/api/trains/search",
            "stream_sse": "/api/stream/events",
            "simulator_docs": "/docs#/Interactive%20Judge%20Simulator"
        }
    }


@app.api_route("/health", methods=["GET", "HEAD"])
async def health_check(request: Request):
    headers = {"Cache-Control": "no-store"}
    if request.method == "HEAD":
        return Response(status_code=200, headers=headers)
    return JSONResponse({"status": "ok"}, status_code=200, headers=headers)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
