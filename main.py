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
from fastapi.responses import StreamingResponse, FileResponse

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

@app.get("/", include_in_schema=False)
def serve_landing_page():
    index_path = os.path.join(os.path.dirname(__file__), "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "MAHSR Connect Landing Page"}


@app.get("/api")
def api_root():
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


@app.get("/health")
def health_check():
    return {
        "status": "HEALTHY",
        "active_sse_subscribers": broadcaster.active_connections_count,
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
