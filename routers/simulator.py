"""
Judge Simulator Router for MAHSR Connect
Endpoints:
- POST /api/simulator/departure-reminder
- POST /api/simulator/platform-change
- POST /api/simulator/complete-boarding
- POST /api/simulator/advance-telemetry
- POST /api/simulator/destination-approaching
- POST /api/simulator/reset
"""

import uuid
from datetime import datetime
from typing import Dict, Any
from fastapi import APIRouter, HTTPException
from models import (
    SimulatorDepartureReminderRequest,
    SimulatorPlatformChangeRequest,
    SimulatorCompleteBoardingRequest,
    SimulatorAdvanceTelemetryRequest,
    SimulatorDestinationApproachingRequest,
    SimulatorResetResponse,
    NotificationModel
)
from storage import (
    get_train_by_id,
    get_trains,
    save_trains,
    get_booking_by_id,
    get_bookings,
    save_bookings,
    append_notification,
    get_simulation_state,
    update_simulation_state,
    initialize_storage,
    _adjust_time_str,
    _LOCK
)

router = APIRouter(prefix="/api/simulator", tags=["Interactive Judge Simulator"])


# -----------------------------------------------------------------------------
# 1. Simulator: Departure Reminder
# -----------------------------------------------------------------------------

@router.post("/departure-reminder")
def simulate_departure_reminder(payload: SimulatorDepartureReminderRequest):
    """
    Simulates sending Milestone 1 Departure Reminder:
    "Your train departs in 30 minutes."
    """
    booking = get_booking_by_id(payload.booking_id)
    if not booking:
        bookings = get_bookings()
        if bookings:
            booking = next(iter(bookings.values()))
            payload.booking_id = booking.get("booking_id", payload.booking_id)
        else:
            raise HTTPException(status_code=404, detail=f"Booking {payload.booking_id} not found")

    notif = {
        "notification_id": f"NOTIF-{uuid.uuid4().hex[:6].upper()}",
        "booking_id": payload.booking_id,
        "category": "DEPARTURE_REMINDER",
        "accent_color": "#D32F2F",  # Crimson Red
        "title": "Departure Reminder",
        "message": f"Your train departs in {payload.minutes_before_departure} minutes.",
        "metadata": {
            "departure_time": booking.get("departure_time", "06:00"),
            "gate": booking.get("boarding_gate", "Gate 3A"),
            "platform": booking.get("assigned_platform", "1"),
            "origin": booking.get("origin_name", "Mumbai BKC"),
            "wayfinding_url": f"/api/stations/{booking['origin']}/navigation?platform={booking['assigned_platform']}"
        },
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "read": False
    }

    append_notification(payload.booking_id, notif)

    from main import broadcast_event_sync
    broadcast_event_sync(
        event_type="NOTIFICATION",
        payload=notif,
        target_booking_id=payload.booking_id,
        target_train_id=booking["train_id"]
    )

    return {
        "status": "DISPATCHED",
        "event": "DEPARTURE_REMINDER",
        "notification": notif
    }


# -----------------------------------------------------------------------------
# 2. Simulator: Dynamic Platform Change Override
# -----------------------------------------------------------------------------

@router.post("/platform-change")
def simulate_platform_change(payload: SimulatorPlatformChangeRequest):
    """
    Simulates Milestone 3 Urgent Platform Reassignment:
    Updates assigned_platform in trains.json and bookings.json,
    dispatches "Platform changed from [old] -> [new]" alert banner + notification,
    and updates simulation state.
    """
    with _LOCK:
        trains = get_trains()
        target_train = None
        for t in trains:
            if t["train_id"] == payload.train_id:
                target_train = t
                t["assigned_platform"] = payload.new_platform
                break

        if not target_train:
            raise HTTPException(status_code=404, detail=f"Train {payload.train_id} not found")

        save_trains(trains)

        # Update all active bookings on this train
        bookings = get_bookings()
        affected_booking_ids = []
        for b_id, b in bookings.items():
            if b.get("train_id") == payload.train_id:
                b["assigned_platform"] = payload.new_platform
                affected_booking_ids.append(b_id)

                # Append Platform Reassignment alert notification in Ruby Red #B71C1C
                notif = {
                    "notification_id": f"NOTIF-{uuid.uuid4().hex[:6].upper()}",
                    "booking_id": b_id,
                    "category": "PLATFORM_REASSIGNMENT",
                    "accent_color": "#B71C1C",  # Ruby Red
                    "title": "Platform Reassignment",
                    "message": f"Platform changed from [ {payload.old_platform} ] → [ {payload.new_platform} ].",
                    "metadata": {
                        "train_id": payload.train_id,
                        "old_platform": payload.old_platform,
                        "new_platform": payload.new_platform,
                        "urgency": "HIGH",
                        "rerouted_indoor_path": "Take Glass Elevator EL-02 to re-assigned track."
                    },
                    "timestamp": datetime.utcnow().isoformat() + "Z",
                    "read": False
                }
                append_notification(b_id, notif)

        save_bookings(bookings)

        # Update simulation state
        sim_state = get_simulation_state()
        if "platform_overrides" not in sim_state:
            sim_state["platform_overrides"] = {}
        sim_state["platform_overrides"][payload.train_id] = {
            "old_platform": payload.old_platform,
            "new_platform": payload.new_platform,
            "timestamp": datetime.utcnow().isoformat() + "Z"
        }
        update_simulation_state(sim_state)

        # Broadcast SSE event
        from main import broadcast_event_sync
        broadcast_event_sync(
            event_type="PLATFORM_CHANGE",
            payload={
                "train_id": payload.train_id,
                "old_platform": payload.old_platform,
                "new_platform": payload.new_platform,
                "affected_bookings": affected_booking_ids,
                "banner_text": f"PLATFORM REASSIGNMENT: Platform changed from [ {payload.old_platform} ] → [ {payload.new_platform} ] — Station Navigation Routing Updated",
                "timestamp": datetime.utcnow().isoformat() + "Z"
            },
            target_train_id=payload.train_id
        )

        return {
            "status": "PLATFORM_OVERRIDDEN",
            "train_id": payload.train_id,
            "old_platform": payload.old_platform,
            "new_platform": payload.new_platform,
            "affected_bookings_count": len(affected_booking_ids)
        }


# -----------------------------------------------------------------------------
# 3. Simulator: Complete Boarding (Biometric / Turnstile Optical Scanner)
# -----------------------------------------------------------------------------

@router.post("/complete-boarding")
def simulate_complete_boarding(payload: SimulatorCompleteBoardingRequest):
    """
    Simulates passenger passing optical turnstile with digital QR token.
    Transitions journey_phase to 'IN_TRANSIT', activating Journey Mode automatically.
    """
    with _LOCK:
        bookings = get_bookings()
        if payload.booking_id not in bookings:
            if bookings:
                payload.booking_id = next(iter(bookings.keys()))
            else:
                raise HTTPException(status_code=404, detail=f"Booking {payload.booking_id} not found")

        booking = bookings[payload.booking_id]
        booking["journey_phase"] = "IN_TRANSIT"
        save_bookings(bookings)

        # Create Boarding Call / Confirmed Notification
        notif = {
            "notification_id": f"NOTIF-{uuid.uuid4().hex[:6].upper()}",
            "booking_id": payload.booking_id,
            "category": "BOARDING_CALL",
            "accent_color": "#C2A24F",  # Gold Accent
            "title": "Turnstile Cleared • Journey Mode Activated",
            "message": f"Proceed to Platform [ {booking['assigned_platform']} ] — Coach Stopping Zone [ {booking['coach_stopping_zone']} ].",
            "metadata": {
                "gate": booking["boarding_gate"],
                "coach": booking["coach"],
                "seat": booking["seats"][0] if booking["seats"] else "--"
            },
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "read": False
        }
        append_notification(payload.booking_id, notif)

        from main import broadcast_event_sync
        broadcast_event_sync(
            event_type="PHASE_CHANGE",
            payload={
                "booking_id": payload.booking_id,
                "journey_phase": "IN_TRANSIT",
                "auto_activated_hud": True,
                "timestamp": datetime.utcnow().isoformat() + "Z"
            },
            target_booking_id=payload.booking_id,
            target_train_id=booking["train_id"]
        )

        return {
            "status": "BOARDING_COMPLETED",
            "booking_id": payload.booking_id,
            "journey_phase": "IN_TRANSIT",
            "journey_mode_activated": True
        }


# -----------------------------------------------------------------------------
# 4. Simulator: Advance Corridor Telemetry & Delays
# -----------------------------------------------------------------------------

@router.post("/advance-telemetry")
def simulate_advance_telemetry(payload: SimulatorAdvanceTelemetryRequest):
    """
    Advances train's current station index along corridor, adjusts delays,
    recalculates next station ETAs and downstream arrivals, and broadcasts TELEMETRY_UPDATE.
    """
    with _LOCK:
        trains = get_trains()
        target_train = None
        for t in trains:
            if t["train_id"] == payload.train_id:
                target_train = t
                break

        if not target_train:
            raise HTTPException(status_code=404, detail=f"Train {payload.train_id} not found")

        stations = target_train.get("stations", [])
        total_stns = len(stations)
        new_idx = min(target_train.get("current_station_index", 0) + payload.advance_stations, total_stns - 1)
        target_train["current_station_index"] = new_idx

        if payload.inject_delay_minutes > 0:
            target_train["delay_minutes"] = payload.inject_delay_minutes
            target_train["live_status"] = "Delayed"
        elif target_train.get("delay_minutes", 0) == 0:
            target_train["live_status"] = "On Time"

        # Next station calculations
        if new_idx < total_stns - 1:
            next_stn = stations[new_idx + 1]
            target_train["next_station"] = next_stn["station_name"]
            target_train["next_station_eta"] = _adjust_time_str(next_stn["arrival_time"], target_train["delay_minutes"])
        else:
            target_train["next_station"] = stations[-1]["station_name"]
            target_train["next_station_eta"] = stations[-1]["arrival_time"]

        save_trains(trains)

        from main import broadcast_event_sync
        broadcast_event_sync(
            event_type="TELEMETRY_UPDATE",
            payload={
                "train_id": payload.train_id,
                "current_station_index": new_idx,
                "current_station": stations[new_idx]["station_name"],
                "next_station": target_train["next_station"],
                "next_station_eta": target_train["next_station_eta"],
                "delay_minutes": target_train["delay_minutes"],
                "live_status": target_train["live_status"],
                "schedule_variance": f"Schedule Variance: +{target_train['delay_minutes']:02d} mins | Downstream Station ETAs Auto-Adjusted",
                "timestamp": datetime.utcnow().isoformat() + "Z"
            },
            target_train_id=payload.train_id
        )

        return {
            "status": "TELEMETRY_ADVANCED",
            "train_id": payload.train_id,
            "current_station_index": new_idx,
            "current_station": stations[new_idx]["station_name"],
            "next_station": target_train["next_station"],
            "next_station_eta": target_train["next_station_eta"],
            "delay_minutes": target_train["delay_minutes"],
            "live_status": target_train["live_status"]
        }


# -----------------------------------------------------------------------------
# 5. Simulator: Destination Approaching
# -----------------------------------------------------------------------------

@router.post("/destination-approaching")
def simulate_destination_approaching(payload: SimulatorDestinationApproachingRequest):
    """
    Simulates Milestone 4: "Your destination is approaching."
    Switches phase to ARRIVING, dispatches notification, and attaches destination exit info.
    """
    with _LOCK:
        bookings = get_bookings()
        if payload.booking_id not in bookings:
            if bookings:
                payload.booking_id = next(iter(bookings.keys()))
            else:
                raise HTTPException(status_code=404, detail=f"Booking {payload.booking_id} not found")

        booking = bookings[payload.booking_id]
        booking["journey_phase"] = "ARRIVING"
        save_bookings(bookings)

        notif = {
            "notification_id": f"NOTIF-{uuid.uuid4().hex[:6].upper()}",
            "booking_id": payload.booking_id,
            "category": "ARRIVAL_ALERT",
            "accent_color": "#C2A24F",  # Gold Accent
            "title": "Destination Arrival Alert",
            "message": "Your destination is approaching.",
            "metadata": {
                "destination": booking["destination_name"],
                "platform_doors_side": "Left",
                "recommended_exit": "Concourse North Escalator",
                "taxi_bay": "Pillar 08 (Zone A Priority Lanes)",
                "parking_zone": "Level B1 Electric Vehicle Area"
            },
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "read": False
        }
        append_notification(payload.booking_id, notif)

        from main import broadcast_event_sync
        broadcast_event_sync(
            event_type="NOTIFICATION",
            payload=notif,
            target_booking_id=payload.booking_id,
            target_train_id=booking["train_id"]
        )
        broadcast_event_sync(
            event_type="PHASE_CHANGE",
            payload={
                "booking_id": payload.booking_id,
                "journey_phase": "ARRIVING",
                "timestamp": datetime.utcnow().isoformat() + "Z"
            },
            target_booking_id=payload.booking_id,
            target_train_id=booking["train_id"]
        )

        return {
            "status": "DESTINATION_APPROACHING_DISPATCHED",
            "booking_id": payload.booking_id,
            "journey_phase": "ARRIVING",
            "notification": notif
        }


# -----------------------------------------------------------------------------
# 6. Simulator: Reset Environment to Clean Initial Corridor State
# -----------------------------------------------------------------------------

@router.post("/reset", response_model=SimulatorResetResponse)
def simulate_reset():
    """
    Resets all flat-file JSON stores back to fresh initial corridor data.
    """
    initialize_storage(force_reseed=True)

    from main import broadcast_event_sync
    broadcast_event_sync(
        event_type="NOTIFICATION",
        payload={
            "title": "Simulator Reset",
            "message": "All MAHSR simulation state has been reset to baseline.",
            "timestamp": datetime.utcnow().isoformat() + "Z"
        }
    )

    return SimulatorResetResponse(
        status="RESET_SUCCESS",
        message="All MAHSR bullet train corridor stores successfully reseeded to pristine baseline.",
        files_reseeded=[
            "stations.json",
            "trains.json",
            "seat_maps.json",
            "bookings.json",
            "notifications.json",
            "simulation_state.json"
        ]
    )
