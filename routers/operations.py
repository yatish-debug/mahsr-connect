"""
Modules C, D, E, F, G Operations Router for MAHSR Connect
Endpoints:
- GET  /api/trains/{train_id}/status (FR-C1, FR-C2, FR-C3)
- GET  /api/trains/{train_id}/boarding (FR-D1, FR-D2)
- GET  /api/stations/{station_code}/navigation (FR-E1, FR-E3)
- GET  /api/stations/{station_code}/facilities (FR-E2)
- POST /api/bookings/{booking_id}/assistance (FR-E3)
- GET  /api/bookings/{booking_id}/journey-mode (FR-F2)
- POST /api/bookings/{booking_id}/transition (FR-F1)
- GET  /api/notifications/{booking_id} (FR-G1)
"""

from typing import List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException, Query
from models import (
    LiveTrainStatusResponse,
    StationScheduleVariance,
    BoardingIntelligenceResponse,
    StoppingZoneMap,
    StationNavigationResponse,
    NavigationStep,
    StationFacilitiesResponse,
    StationFacilityCategory,
    JourneyModeResponse,
    JourneyTransitionRequest,
    AssistanceUpdateRequest,
    BookingModel,
    NotificationModel,
    LocationIn,
    DelayFeatures,
    KalmanIn
)
from storage import (
    get_train_by_id,
    get_trains,
    save_trains,
    get_station_by_code,
    get_booking_by_id,
    get_bookings,
    save_bookings,
    get_notifications,
    append_notification,
    get_simulation_state,
    _adjust_time_str,
    _LOCK
)

router = APIRouter(prefix="/api", tags=["Modules C-G: Operations & Transit Engine"])



# -----------------------------------------------------------------------------
# Module C: Live Train Status
# -----------------------------------------------------------------------------

@router.get("/trains/{train_id}/status", response_model=LiveTrainStatusResponse)
def get_train_status(train_id: str):
    """
    FR-C1, FR-C2, FR-C3: Returns live corridor telemetry, current station segment,
    schedule variance strip, dynamic ETA, and auto-adjusted downstream ETAs.
    """
    train = get_train_by_id(train_id)
    if not train:
        raise HTTPException(status_code=404, detail=f"Train {train_id} not found")

    stations = train.get("stations", [])
    total_stations = len(stations)
    curr_idx = min(train.get("current_station_index", 0), total_stations - 1)
    delay_mins = train.get("delay_minutes", 0)

    # Calculate progress percentage
    if total_stations > 1:
        progress_pct = round((curr_idx / (total_stations - 1)) * 100, 1)
    else:
        progress_pct = 0.0

    current_stn_name = stations[curr_idx]["station_name"] if stations else "En Route"

    # Next station computation
    if curr_idx < total_stations - 1:
        next_stn_info = stations[curr_idx + 1]
        next_stn_name = next_stn_info["station_name"]
        sched_arr = next_stn_info["arrival_time"]
        next_eta = _adjust_time_str(sched_arr, delay_mins)
        dist_remaining = round(stations[-1]["distance_km"] - stations[curr_idx]["distance_km"], 1)
    else:
        next_stn_name = "Final Terminal Destination"
        next_eta = stations[-1]["arrival_time"]
        dist_remaining = 0.0

    # Downstream station adjustments
    downstream_list: List[StationScheduleVariance] = []
    for s in stations[curr_idx + 1:]:
        downstream_list.append(
            StationScheduleVariance(
                station_code=s["station_code"],
                station_name=s["station_name"],
                scheduled_arrival=s["arrival_time"],
                adjusted_arrival=_adjust_time_str(s["arrival_time"], delay_mins),
                scheduled_departure=s["departure_time"],
                adjusted_departure=_adjust_time_str(s["departure_time"], delay_mins),
                platform=s.get("platform", "Platform 1")
            )
        )

    # Schedule Variance strip text
    if delay_mins > 0:
        variance_text = f"Schedule Variance: +{delay_mins:02d} mins | Downstream Station ETAs Auto-Adjusted"
        live_status = "Delayed"
    else:
        variance_text = "Schedule Variance: +00 mins | Downstream Station ETAs Auto-Adjusted"
        live_status = train.get("live_status", "On Time")

    return LiveTrainStatusResponse(
        train_id=train["train_id"],
        train_name=train["train_name"],
        corridor=train["corridor"],
        progress_percentage=progress_pct,
        current_station_index=curr_idx,
        current_station_name=current_stn_name,
        live_status=live_status,
        delay_minutes=delay_mins,
        schedule_variance_text=variance_text,
        next_station=next_stn_name,
        next_station_eta=next_eta,
        distance_remaining_km=dist_remaining,
        speed_kmh=train.get("speed_kmh", 320),
        downstream_stops=downstream_list
    )


# -----------------------------------------------------------------------------
# Module D: Platform & Boarding
# -----------------------------------------------------------------------------

@router.get("/trains/{train_id}/boarding", response_model=BoardingIntelligenceResponse)
def get_boarding_intelligence(
    train_id: str,
    coach: Optional[str] = Query("E1", description="Passenger's assigned coach ID")
):
    """
    FR-D1 & FR-D2: Returns Boarding Intelligence Card details: assigned platform,
    boarding gate, stopping zone, and dynamic platform override alert if reassigned.
    """
    train = get_train_by_id(train_id)
    if not train:
        raise HTTPException(status_code=404, detail=f"Train {train_id} not found")

    sim_state = get_simulation_state()
    platform_override = sim_state.get("platform_overrides", {}).get(train_id)

    assigned_platform = train.get("assigned_platform", "1")
    override_active = False
    override_msg = None

    if platform_override:
        override_active = True
        assigned_platform = platform_override["new_platform"]
        override_msg = (
            f"PLATFORM REASSIGNMENT: Platform changed from [ {platform_override['old_platform']} ] → "
            f"[ {platform_override['new_platform']} ] — Station Navigation Routing Updated"
        )

    stopping_zones = train.get("coach_stopping_zones", {})
    user_zone = stopping_zones.get(coach, "Zone A1")

    # 400m Platform Stopping Strip representation (Zones 01 to 06)
    stopping_strip = [
        StoppingZoneMap(zone_id="Zone 01", car_number="Locomotive Cab", is_user_coach=False),
        StoppingZoneMap(zone_id="Zone 02", car_number="Car 01 (E1)", is_user_coach=(coach == "E1")),
        StoppingZoneMap(zone_id="Zone 03", car_number="Car 02 (C1)", is_user_coach=(coach == "C1")),
        StoppingZoneMap(zone_id="Zone 04", car_number="Car 03 (C2)", is_user_coach=(coach == "C2")),
        StoppingZoneMap(zone_id="Zone 05", car_number="Car 04 (C3)", is_user_coach=False),
        StoppingZoneMap(zone_id="Zone 06", car_number="Rear Power Cab", is_user_coach=False)
    ]

    return BoardingIntelligenceResponse(
        train_id=train["train_id"],
        coach_id=coach or "E1",
        assigned_platform=assigned_platform,
        boarding_gate=train.get("boarding_gate", "Gate 3A"),
        boarding_time=_adjust_time_str(train.get("departure_time", "06:00"), -15),
        boarding_status="OPEN",
        coach_stopping_zone=user_zone,
        platform_override_alert=override_active,
        platform_override_message=override_msg,
        stopping_strip=stopping_strip
    )


# -----------------------------------------------------------------------------
# Module E: Station Navigation & Accessibility
# -----------------------------------------------------------------------------

@router.get("/stations/{station_code}/navigation", response_model=StationNavigationResponse)
def get_station_navigation(
    station_code: str,
    platform: Optional[str] = Query("1", description="Assigned platform number"),
    coach: Optional[str] = Query("E1", description="Coach ID"),
    seat: Optional[str] = Query("2A", description="Seat Number"),
    step_free: bool = Query(False, description="Enforce step-free accessible route")
):
    """
    FR-E1 & FR-E3: Generates the 5-Stage Guided Indoor Route:
    1. Entry -> 2. Security -> 3. Platform -> 4. Coach -> 5. Seat.
    Dynamically switches to barrier-free elevators/ramps when step_free=True.
    """
    station = get_station_by_code(station_code)
    station_name = station["station_name"] if station else station_code.upper()

    # Dynamic instructions based on step_free flag
    if step_free:
        step1_inst = f"Enter via {station_name} West Concourse Barrier-Free Ramp to Outer Portal A."
        step2_inst = "Proceed through Wide-Lane Biometric Scanner & Priority Wheelchair Inspection Area."
        step3_inst = f"Take Central Glass Elevator EL-02 directly to High-Speed Platform Level [{platform}]."
        step4_inst = f"Follow tactile yellow guidance line on platform floor to Coach Stopping Zone [{coach}]."
        step5_inst = f"Board via level-access automated ramp into vestibule to Reserved Seat [{seat}]."
        total_walk = 7
    else:
        step1_inst = f"Enter via {station_name} Concourse Main RFID Turnstiles."
        step2_inst = "Pass through standard Express Baggage Scanner & Face-ID Recognition Pods."
        step3_inst = f"Take High-Speed Escalator 3A down/up to Platform Level [{platform}]."
        step4_inst = f"Locate platform LED overhead display and walk to Coach Stopping Zone [{coach}]."
        step5_inst = f"Board vestibule and stow cabin baggage in overhead rack at Seat [{seat}]."
        total_walk = 4

    steps = [
        NavigationStep(
            step_number=1,
            title="1. Entry",
            checkpoint_name="Terminal Concourse Entry",
            instruction=step1_inst,
            location_tag="Concourse Level 0",
            accessible_alternative="West Concourse Elevator Ramp",
            estimated_walk_mins=1,
            status="COMPLETED"
        ),
        NavigationStep(
            step_number=2,
            title="2. Security",
            checkpoint_name="Biometric Screening & Baggage X-Ray",
            instruction=step2_inst,
            location_tag="Concourse Portal Security",
            accessible_alternative="Priority Accessibility Gate 1",
            estimated_walk_mins=2,
            status="COMPLETED"
        ),
        NavigationStep(
            step_number=3,
            title="3. Platform",
            checkpoint_name=f"Platform Level [{platform}] Access",
            instruction=step3_inst,
            location_tag=f"Platform Level Track {platform}",
            accessible_alternative="Elevator EL-02 / Ramp R-1",
            estimated_walk_mins=2,
            status="ACTIVE"
        ),
        NavigationStep(
            step_number=4,
            title="4. Coach",
            checkpoint_name=f"Coach Vestibule Door [{coach}]",
            instruction=step4_inst,
            location_tag=f"Platform Stopping Zone for {coach}",
            accessible_alternative="Wheelchair Bridge Plate Position",
            estimated_walk_mins=1,
            status="UPCOMING"
        ),
        NavigationStep(
            step_number=5,
            title="5. Seat",
            checkpoint_name=f"Seat Allocation [{seat}]",
            instruction=step5_inst,
            location_tag=f"Coach {coach} Interior",
            accessible_alternative="Accessible Wide Seat Space",
            estimated_walk_mins=1,
            status="UPCOMING"
        )
    ]

    return StationNavigationResponse(
        station_code=station_code.upper(),
        station_name=station_name,
        platform=platform,
        coach=coach,
        seat=seat,
        step_free_route=step_free,
        platform_reassigned=False,
        total_estimated_walk_mins=total_walk,
        steps=steps
    )


@router.get("/stations/{station_code}/facilities", response_model=StationFacilitiesResponse)
def get_station_facilities(station_code: str):
    """
    FR-E2: Returns clean facilities grid: Terminal Parking, Taxi Bays,
    Lounges, Restrooms, Waiting Areas, and Information Helpdesks.
    """
    stn = get_station_by_code(station_code)
    stn_name = stn["station_name"] if stn else station_code.upper()

    facilities = [
        StationFacilityCategory(
            category_id="parking",
            title="Terminal Parking Zones",
            location="Basement Level B1 & B2",
            details="500 Dedicated EV Charging Bays & Short/Long-Stay Automated Parking.",
            icon_name="parking",
            accessible=True
        ),
        StationFacilityCategory(
            category_id="taxi",
            title="Taxi & Ride-Hailing Pickup Bays",
            location="Ground Plaza Pillar 04-12",
            details="Designated App-Cab Priority Lanes & Prepaid Electric Taxi Ranks.",
            icon_name="car",
            accessible=True
        ),
        StationFacilityCategory(
            category_id="lounges",
            title="Executive Lounges",
            location="Mezzanine Level Gate 3",
            details="Complimentary refreshments, high-speed Wi-Fi, and private business workstations.",
            icon_name="coffee",
            accessible=True
        ),
        StationFacilityCategory(
            category_id="restrooms",
            title="Restrooms & Baby Care",
            location="Concourse Central & Platforms 1-6",
            details="Touchless hygiene pods, braille signage, and assisted adult care rooms.",
            icon_name="restroom",
            accessible=True
        ),
        StationFacilityCategory(
            category_id="waiting",
            title="Waiting Areas & Work Pods",
            location="Air-Conditioned Waiting Zone B",
            details="Ergonomic acoustic chairs with individual 65W USB-C PD fast chargers.",
            icon_name="armchair",
            accessible=True
        ),
        StationFacilityCategory(
            category_id="helpdesk",
            title="Information & Helpdesks",
            location="Rotunda Central Kiosk",
            details="Multi-lingual passenger assistance, biometric turnstile overrides, and lost & found.",
            icon_name="info",
            accessible=True
        )
    ]

    return StationFacilitiesResponse(
        station_code=station_code.upper(),
        station_name=stn_name,
        facilities=facilities,
        all_accessible=True
    )


@router.post("/bookings/{booking_id}/assistance", response_model=BookingModel)
def update_booking_assistance(booking_id: str, payload: AssistanceUpdateRequest):
    """
    FR-E3: Toggles step-free routing or logs one-tap Wheelchair or Porter Assistance requests.
    """
    with _LOCK:
        bookings = get_bookings()
        if booking_id not in bookings:
            raise HTTPException(status_code=404, detail=f"Booking {booking_id} not found")

        booking = bookings[booking_id]

        if payload.step_free_route is not None:
            booking["step_free_route"] = payload.step_free_route

        if payload.wheelchair is not None:
            booking["assistance_requests"]["wheelchair"] = payload.wheelchair

        if payload.porter is not None:
            booking["assistance_requests"]["porter"] = payload.porter

        save_bookings(bookings)
        return BookingModel(**booking)


# -----------------------------------------------------------------------------
# Module F: Journey Mode
# -----------------------------------------------------------------------------

@router.get("/bookings/{booking_id}/journey-mode", response_model=JourneyModeResponse)
def get_journey_mode_hud(booking_id: str):
    """
    FR-F2: Returns the focused In-Transit HUD payload:
    journey_phase, current_location, next_station, next_station_eta, destination,
    coach, seat, and persistent bottom summary bar telemetry.
    """
    booking = get_booking_by_id(booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail=f"Booking {booking_id} not found")

    train = get_train_by_id(booking["train_id"])
    stations = train.get("stations", []) if train else []
    curr_idx = train.get("current_station_index", 0) if train else 0
    delay_mins = train.get("delay_minutes", 0) if train else 0

    curr_loc = stations[curr_idx]["station_name"] if stations else booking["origin_name"]
    if curr_idx < len(stations) - 1:
        next_stn = stations[curr_idx + 1]["station_name"]
        next_eta = _adjust_time_str(stations[curr_idx + 1]["arrival_time"], delay_mins)
        dist_rem = round(stations[-1]["distance_km"] - stations[curr_idx]["distance_km"], 1)
    else:
        next_stn = booking["destination_name"]
        next_eta = booking["arrival_time"]
        dist_rem = 0.0

    hud_summary = {
        "destination": booking["destination_name"],
        "coach": booking["coach"],
        "seat": booking["seats"][0] if booking["seats"] else "--",
        "eta": next_eta,
        "speed": "320 km/h"
    }

    return JourneyModeResponse(
        booking_id=booking_id,
        train_id=booking["train_id"],
        journey_phase=booking.get("journey_phase", "PRE_BOARDING"),
        current_location=curr_loc,
        next_station=next_stn,
        next_station_eta=next_eta,
        destination=booking["destination_name"],
        coach=booking["coach"],
        seat=booking["seats"][0] if booking["seats"] else "--",
        speed_kmh=train.get("speed_kmh", 320) if train else 320,
        distance_remaining_km=dist_rem,
        cabin_temperature_c=22.0,
        cabin_pressure_status="Nominal (Sealed)",
        wifi_status="Wi-Fi 6 Connected",
        persistent_hud=hud_summary
    )


@router.post("/bookings/{booking_id}/transition", response_model=BookingModel)
def transition_journey_phase(booking_id: str, payload: JourneyTransitionRequest):
    """
    FR-F1: Transitions journey_phase between PRE_BOARDING, IN_TRANSIT, and ARRIVING.
    """
    with _LOCK:
        bookings = get_bookings()
        if booking_id not in bookings:
            raise HTTPException(status_code=404, detail=f"Booking {booking_id} not found")

        booking = bookings[booking_id]
        booking["journey_phase"] = payload.phase
        save_bookings(bookings)

        # Broadcast SSE phase change if broadcaster is available
        from main import broadcast_event_sync
        broadcast_event_sync(
            event_type="PHASE_CHANGE",
            payload={
                "booking_id": booking_id,
                "journey_phase": payload.phase,
                "timestamp": datetime.utcnow().isoformat() + "Z"
            },
            target_booking_id=booking_id,
            target_train_id=booking["train_id"]
        )

        return BookingModel(**booking)


# -----------------------------------------------------------------------------
# Module G: Smart Notifications
# -----------------------------------------------------------------------------

@router.get("/notifications/{booking_id}", response_model=List[NotificationModel])
def list_notifications(booking_id: str):
    """
    FR-G1: Returns contextual lifecycle milestone alerts for the passenger's booking.
    """
    notifs = get_notifications(booking_id)
    return notifs


# -----------------------------------------------------------------------------
# Geofencing & Real-Time Indoor Route Guidance
# -----------------------------------------------------------------------------

import math

ZONE_RADIUS_M = 400


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r, p1, p2 = 6371000, math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


@router.post("/geofence/check")
def check_geofence(loc: LocationIn):
    """
    Checks if passenger GPS coordinates are within the station geofence radius (400m).
    Provides automatic prompt and 5-stage indoor navigation route steps.
    """
    from storage import get_stations
    stations = get_stations()

    near = min(stations, key=lambda s: haversine_m(loc.lat, loc.lng, s.get("lat", 19.0662), s.get("lng", 72.8656)))
    dist = haversine_m(loc.lat, loc.lng, near.get("lat", 19.0662), near.get("lng", 72.8656))

    station_name = near.get("station_name", "Mumbai BKC")

    if dist > ZONE_RADIUS_M:
        return dict(inside=False, nearest=station_name, distance_m=round(dist))

    steps = ["Entry gate", "Security check", "Platform", "Coach", "Seat"]
    return dict(
        inside=True,
        station=station_name,
        distance_m=round(dist),
        route=steps,
        message=f"Welcome to {station_name}. Follow: " + " > ".join(steps)
    )


# -----------------------------------------------------------------------------
# Machine Learning Feature Specifications & Baseline Predictors
# -----------------------------------------------------------------------------

FEATURE_SPEC = [
    dict(module="Travel time", target="Segment delay (actual - scheduled, min)",
         features=["time of day", "headway", "dwell time", "crowd density", "AFC tap-in rate", "weather", "historical segment speed"],
         models=["XGBoost / LightGBM", "LSTM", "GNN"]),
    dict(module="Frequency", target="Passenger arrival rate (lambda)",
         features=["historical tap-ins", "day type", "local events", "weather"],
         models=["Prophet", "Temporal Fusion Transformer"]),
    dict(module="Distance / ETA", target="Remaining distance and arrival time at next station",
         features=["remaining distance", "speed v(t)", "preceding train dwell", "signal blocks / LRS chainage"],
         models=["Kalman filter", "GNN"]),
    dict(module="Payment / fare", target="Fare multiplier and revenue",
         features=["OD matrix", "load factor", "payment mode", "delay status"],
         models=["Contextual bandit / RL", "LightGBM (revenue, fraud)"]),
]


@router.get("/ml/features")
def ml_features():
    """Returns Machine Learning feature specifications across all 4 operational modules."""
    return FEATURE_SPEC


@router.post("/ml/predict-delay")
def predict_delay(f: DelayFeatures):
    """Predicts segment delay in minutes based on real-time operational parameters."""
    is_peak = (7 <= f.hour < 10) or (17 <= f.hour < 20)
    delay = (
        max(0.0, f.dwell_s - 120) / 60 * 0.8
        + f.crowd_density * 2.0
        + f.rain_mm * 0.3
        + max(0.0, 30 - f.headway_min) * 0.1
        + max(0.0, 280 - f.segment_speed_kmh) * 0.05
        + (1.0 if is_peak else 0.0)
    )
    return dict(predicted_delay_min=round(delay, 1), model="rule-baseline-v1")


@router.get("/ml/forecast-inflow")
def forecast_inflow(hour: int = Query(ge=0, le=23), day_type: str = "weekday", event: bool = False):
    """Predicts hourly passenger tap-in inflow rate (lambda) using peak-hour curve shape."""
    base = {"weekday": 900, "weekend": 700, "holiday": 1100}.get(day_type, 900)
    is_peak = (7 <= hour < 10) or (17 <= hour < 20)
    shape = 1.6 if is_peak else (0.7 if hour < 6 or hour > 21 else 1.0)
    return dict(hour=hour, day_type=day_type, predicted_passengers=round(base * shape * (1.35 if event else 1)))


@router.post("/ml/eta")
def calculate_eta(k: KalmanIn):
    """1-D Kalman filter smooths noisy speed readings, then calculates filtered ETA = distance / speed."""
    if not k.speed_measurements_kmh:
        return dict(filtered_speed_kmh=280.0, eta_minutes=round(k.remaining_km / 280.0 * 60, 1))

    x, p, q, r = k.speed_measurements_kmh[0], 25.0, 1.0, 16.0
    for z in k.speed_measurements_kmh[1:]:
        p += q
        gain = p / (p + r)
        x += gain * (z - x)
        p *= 1 - gain

    return dict(filtered_speed_kmh=round(x, 1), eta_minutes=round(k.remaining_km / max(x, 1) * 60, 1))

