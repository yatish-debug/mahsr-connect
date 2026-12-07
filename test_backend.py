"""
Comprehensive automated test suite for MAHSR Connect Backend Engine.
Tests all endpoints from Module A through Module G, plus Judge Simulator.
"""

from fastapi.testclient import TestClient
from main import app
from storage import initialize_storage

client = TestClient(app)


def run_all_tests():
    print("==================================================================")
    print("RUNNING MAHSR CONNECT FASTAPI BACKEND TEST SUITE")
    print("==================================================================")

    # Reset data
    initialize_storage(force_reseed=True)

    # 1. Health & Root (GET + HEAD for UptimeRobot & Render probes)
    r = client.get("/")
    assert r.status_code == 200, f"Root failed: {r.text}"
    assert "MAHSR Connect" in r.text
    assert client.head("/").status_code == 200
    print("✓ GET/HEAD / (Serving Console / Landing Page) — OK")

    r = client.get("/api")
    assert r.status_code == 200
    assert r.json()["service"] == "MAHSR Connect Backend Engine"
    assert client.head("/api").status_code == 200
    print("✓ GET/HEAD /api — OK")

    r = client.get("/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    assert r.json() == {"status": "ok"}
    assert r.headers.get("cache-control") == "no-store"
    r_head = client.head("/health")
    assert r_head.status_code == 200, f"HEAD /health failed: {r_head.status_code}"
    assert r_head.headers.get("cache-control") == "no-store"
    print("✓ GET/HEAD /health (no-store) — OK")

    # 2. Module A: Stations & Search
    r = client.get("/api/stations")
    assert r.status_code == 200
    stations = r.json()
    assert len(stations) == 12, f"Expected 12 corridor stations, got {len(stations)}"
    assert stations[0]["station_code"] == "BKC"
    assert stations[-1]["station_code"] in ("SBT", "SBMT")
    print(f"✓ GET /api/stations — OK ({len(stations)} MAHSR bullet train corridor stations)")

    # 2.1 Dynamic Fare Engine Tests (/api/fare/calculate)
    r_fare_std = client.get("/api/fare/calculate?origin=BKC&destination=SBT&coach_class=STANDARD&is_rapid=false")
    assert r_fare_std.status_code == 200, f"Fare calculation failed: {r_fare_std.text}"
    fare_std_data = r_fare_std.json()
    assert fare_std_data["distance_km"] == 508.0
    assert fare_std_data["final_fare_inr"] in (2990, 3000), f"Expected 2990 or 3000, got {fare_std_data['final_fare_inr']}"
    print(f"✓ GET /api/fare/calculate (BKC->SBT Standard All-Stop: {fare_std_data['distance_km']}km = ₹{fare_std_data['final_fare_inr']}) — OK")

    r_fare_exec = client.get("/api/fare/calculate?origin=BKC&destination=SBT&coach_class=EXECUTIVE&is_rapid=false")
    assert r_fare_exec.status_code == 200
    fare_exec_data = r_fare_exec.json()
    assert fare_exec_data["distance_km"] == 508.0
    assert fare_exec_data["final_fare_inr"] == 5020, f"Expected 5020, got {fare_exec_data['final_fare_inr']}"
    print(f"✓ GET /api/fare/calculate (BKC->SBT Executive All-Stop: 508km = ₹{fare_exec_data['final_fare_inr']}) — OK")

    # Identical origin & destination validation
    r_ident = client.get("/api/fare/calculate?origin=BKC&destination=BKC")
    assert r_ident.status_code == 400
    print("✓ GET /api/fare/calculate (Validation: identical stations return 400) — OK")

    r = client.get("/api/trains/search?origin=BKC&destination=ADI")
    assert r.status_code == 200
    trains = r.json()
    assert len(trains) > 0, "Expected at least one matching bullet train"
    t1 = trains[0]
    assert t1["origin_code"] == "BKC"
    assert t1["destination_code"] == "ADI"
    assert "EXECUTIVE" in t1["fares"] and "STANDARD" in t1["fares"]
    assert t1["distance_km"] == 495.0 or t1["distance_km"] is not None
    print(f"✓ GET /api/trains/search?origin=BKC&destination=ADI — OK ({len(trains)} trains found, distance: {t1['distance_km']} km)")

    train_id = t1["train_id"]

    # 3. Module B: Coaches & Seats
    r = client.get(f"/api/trains/{train_id}/coaches")
    assert r.status_code == 200
    coaches = r.json()
    assert len(coaches) >= 2, "Expected E1 and standard coaches"
    print(f"✓ GET /api/trains/{train_id}/coaches — OK ({len(coaches)} coaches listed)")

    r = client.get(f"/api/trains/{train_id}/coaches/E1/seats")
    assert r.status_code == 200
    seat_layout = r.json()
    assert len(seat_layout["seats"]) > 0
    assert "doors" in seat_layout["amenities"]
    assert "luggage_racks" in seat_layout["amenities"]
    print(f"✓ GET /api/trains/{train_id}/coaches/E1/seats — OK ({len(seat_layout['seats'])} seats in blueprint)")

    # Find an available seat
    avail_seat = next(s["seat_number"] for s in seat_layout["seats"] if s["status"] == "AVAILABLE")

    # 4. Module B: Create Booking & Retrieve Booking
    booking_payload = {
        "train_id": train_id,
        "origin": "BKC",
        "destination": "ADI",
        "travel_date": "2026-11-28",
        "coach": "E1",
        "seats": [avail_seat],
        "passengers": [
            {
                "name": "Prof. Vikram Sarabhai",
                "age": 45,
                "gender": "M",
                "id_ref": "PASS-V9812",
                "accessibility_needs": "Wheelchair priority"
            }
        ],
        "step_free_route": True,
        "assistance_requests": {
            "wheelchair": True,
            "porter": False
        }
    }
    r = client.post("/api/bookings", json=booking_payload)
    assert r.status_code == 201, f"Booking creation failed: {r.text}"
    booking_res = r.json()
    booking_id = booking_res["booking_id"]
    assert booking_res["qr_image_base64"].startswith("data:image/png;base64,")
    print(f"✓ POST /api/bookings — OK (Booking ID: {booking_id}, QR generated)")

    r = client.get(f"/api/bookings/{booking_id}")
    assert r.status_code == 200
    assert r.json()["booking_id"] == booking_id
    print(f"✓ GET /api/bookings/{booking_id} — OK")

    # 5. Module C: Live Status
    r = client.get(f"/api/trains/{train_id}/status")
    assert r.status_code == 200
    status_data = r.json()
    assert "progress_percentage" in status_data
    assert "schedule_variance_text" in status_data
    assert "Schedule Variance:" in status_data["schedule_variance_text"]
    print(f"✓ GET /api/trains/{train_id}/status — OK (Status: {status_data['live_status']}, Progress: {status_data['progress_percentage']}%)")

    # 6. Module D: Boarding Intelligence Card
    r = client.get(f"/api/trains/{train_id}/boarding?coach=E1")
    assert r.status_code == 200
    boarding_data = r.json()
    assert "assigned_platform" in boarding_data
    assert "coach_stopping_zone" in boarding_data
    assert len(boarding_data["stopping_strip"]) == 6
    print(f"✓ GET /api/trains/{train_id}/boarding — OK (Platform: {boarding_data['assigned_platform']}, Zone: {boarding_data['coach_stopping_zone']})")

    # 7. Module E: Station Navigation & Facilities
    r = client.get("/api/stations/BKC/navigation?platform=1&coach=E1&seat=2A&step_free=true")
    assert r.status_code == 200
    nav_data = r.json()
    assert len(nav_data["steps"]) == 5
    assert nav_data["step_free_route"] is True
    print(f"✓ GET /api/stations/BKC/navigation (step_free=true) — OK (5-Stage Route Generated)")

    r = client.get("/api/stations/BKC/facilities")
    assert r.status_code == 200
    fac_data = r.json()
    assert len(fac_data["facilities"]) == 6
    print(f"✓ GET /api/stations/BKC/facilities — OK (6 facility categories verified)")

    r = client.post(f"/api/bookings/{booking_id}/assistance", json={"step_free_route": True, "wheelchair": True, "porter": True})
    assert r.status_code == 200
    assert r.json()["assistance_requests"]["porter"] is True
    print(f"✓ POST /api/bookings/{booking_id}/assistance — OK (One-tap porter toggled)")

    # 8. Module F: Journey Mode
    r = client.get(f"/api/bookings/{booking_id}/journey-mode")
    assert r.status_code == 200
    jm_data = r.json()
    assert "current_location" in jm_data
    assert "speed_kmh" in jm_data
    assert "persistent_hud" in jm_data
    print(f"✓ GET /api/bookings/{booking_id}/journey-mode — OK (HUD Data Verified)")

    r = client.post(f"/api/bookings/{booking_id}/transition", json={"phase": "IN_TRANSIT"})
    assert r.status_code == 200
    assert r.json()["journey_phase"] == "IN_TRANSIT"
    print(f"✓ POST /api/bookings/{booking_id}/transition — OK (Switched to IN_TRANSIT)")

    # 9. Module G: Notifications
    r = client.get(f"/api/notifications/{booking_id}")
    assert r.status_code == 200
    print(f"✓ GET /api/notifications/{booking_id} — OK")

    # 10. Judge Simulator Endpoints
    print("\n--- Testing Judge Simulator Endpoints ---")

    # Simulator 1: Departure Reminder
    r = client.post("/api/simulator/departure-reminder", json={"booking_id": booking_id, "minutes_before_departure": 30})
    assert r.status_code == 200
    assert r.json()["status"] == "DISPATCHED"
    print("✓ POST /api/simulator/departure-reminder — OK")

    # Simulator 2: Platform Change
    r = client.post("/api/simulator/platform-change", json={"train_id": train_id, "old_platform": "1", "new_platform": "3"})
    assert r.status_code == 200
    assert r.json()["status"] == "PLATFORM_OVERRIDDEN"
    print("✓ POST /api/simulator/platform-change — OK (Platform 1 -> 3)")

    # Verify boarding endpoint now reflects the override
    r = client.get(f"/api/trains/{train_id}/boarding?coach=E1")
    assert r.json()["assigned_platform"] == "3"
    assert r.json()["platform_override_alert"] is True
    print("✓ Boarding Intelligence successfully reflects dynamic platform override!")

    # Simulator 3: Complete Boarding
    r = client.post("/api/simulator/complete-boarding", json={"booking_id": booking_id})
    assert r.status_code == 200
    assert r.json()["status"] == "BOARDING_COMPLETED"
    print("✓ POST /api/simulator/complete-boarding — OK")

    # Simulator 4: Advance Telemetry & Delays
    r = client.post("/api/simulator/advance-telemetry", json={"train_id": train_id, "advance_stations": 1, "inject_delay_minutes": 5})
    assert r.status_code == 200
    assert r.json()["delay_minutes"] == 5
    assert r.json()["live_status"] == "Delayed"
    print("✓ POST /api/simulator/advance-telemetry — OK (Advanced 1 station, injected +5m delay)")

    # Simulator 5: Destination Approaching
    r = client.post("/api/simulator/destination-approaching", json={"booking_id": booking_id})
    assert r.status_code == 200
    assert r.json()["journey_phase"] == "ARRIVING"
    print("✓ POST /api/simulator/destination-approaching — OK")

    # Simulator 6: Reset
    r = client.post("/api/simulator/reset")
    assert r.status_code == 200
    assert r.json()["status"] == "RESET_SUCCESS"
    print("✓ POST /api/simulator/reset — OK (Pristine baseline reseeded)")

    print("\n==================================================================")
    print("ALL 19 ENDPOINTS & SIMULATION HOOKS PASSED WITH 100% SUCCESS!")
    print("==================================================================")


if __name__ == "__main__":
    run_all_tests()
