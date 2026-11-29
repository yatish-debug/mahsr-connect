"""
Storage & Persistence Engine for MAHSR Connect.
Zero External DB Setup: Thread-safe structured flat-file JSON persistence
with automatic initialization and seeding on startup.
"""

import os
import json
import io
import base64
import threading
from typing import List, Dict, Optional, Any
from datetime import datetime, timedelta
import qrcode
from PIL import Image

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")

STATIONS_FILE = os.path.join(DATA_DIR, "stations.json")
TRAINS_FILE = os.path.join(DATA_DIR, "trains.json")
SEAT_MAPS_FILE = os.path.join(DATA_DIR, "seat_maps.json")
BOOKINGS_FILE = os.path.join(DATA_DIR, "bookings.json")
SIMULATION_STATE_FILE = os.path.join(DATA_DIR, "simulation_state.json")
NOTIFICATIONS_FILE = os.path.join(DATA_DIR, "notifications.json")
TARIFF_RULES_FILE = os.path.join(DATA_DIR, "tariff_rules.json")

_LOCK = threading.RLock()


# -----------------------------------------------------------------------------
# Initial Seed Data Definition (Strictly MAHSR Bullet Train Corridor)
# -----------------------------------------------------------------------------

INITIAL_STATIONS = [
    {
        "station_code": "BKC",
        "station_name": "Mumbai (Bandra Kurla Complex)",
        "city": "Mumbai",
        "state": "Maharashtra",
        "distance_from_origin_km": 0.0,
        "platforms_count": 6,
        "is_terminal": True,
        "intermodal_connections": ["Mumbai Metro Line 2B", "BKC Underground Concourse", "Chhatrapati Shivaji Maharaj Airport Express"]
    },
    {
        "station_code": "THN",
        "station_name": "Thane",
        "city": "Thane",
        "state": "Maharashtra",
        "distance_from_origin_km": 24.0,
        "platforms_count": 4,
        "is_terminal": False,
        "intermodal_connections": ["Central Railway Commuter Link", "Thane Metro"]
    },
    {
        "station_code": "VRR",
        "station_name": "Virar",
        "city": "Virar",
        "state": "Maharashtra",
        "distance_from_origin_km": 60.0,
        "platforms_count": 4,
        "is_terminal": False,
        "intermodal_connections": ["Western Railway Suburbs", "Virar Bus Terminal"]
    },
    {
        "station_code": "BSR",
        "station_name": "Boisar",
        "city": "Boisar",
        "state": "Maharashtra",
        "distance_from_origin_km": 100.0,
        "platforms_count": 2,
        "is_terminal": False,
        "intermodal_connections": ["Tarapur Industrial Transit Hub"]
    },
    {
        "station_code": "VPI",
        "station_name": "Vapi",
        "city": "Vapi",
        "state": "Gujarat",
        "distance_from_origin_km": 162.0,
        "platforms_count": 4,
        "is_terminal": False,
        "intermodal_connections": ["Vapi GIDC Transit Concourse"]
    },
    {
        "station_code": "BLM",
        "station_name": "Bilimora",
        "city": "Bilimora",
        "state": "Gujarat",
        "distance_from_origin_km": 213.0,
        "platforms_count": 2,
        "is_terminal": False,
        "intermodal_connections": ["Navsari District feeder network"]
    },
    {
        "station_code": "SRT",
        "station_name": "Surat",
        "city": "Surat",
        "state": "Gujarat",
        "distance_from_origin_km": 263.0,
        "platforms_count": 6,
        "is_terminal": False,
        "intermodal_connections": ["Surat Metro Line 1", "Diamond Bourse Direct Shuttle"]
    },
    {
        "station_code": "BRC",
        "station_name": "Bharuch",
        "city": "Bharuch",
        "state": "Gujarat",
        "distance_from_origin_km": 320.0,
        "platforms_count": 2,
        "is_terminal": False,
        "intermodal_connections": ["Narmada Link Bus Terminal"]
    },
    {
        "station_code": "BDQ",
        "station_name": "Vadodara",
        "city": "Vadodara",
        "state": "Gujarat",
        "distance_from_origin_km": 393.0,
        "platforms_count": 6,
        "is_terminal": False,
        "intermodal_connections": ["Vadodara Central Railway Interchange", "BRTS Transit Loop"]
    },
    {
        "station_code": "AND",
        "station_name": "Anand / Nadiad",
        "city": "Anand",
        "state": "Gujarat",
        "distance_from_origin_km": 441.0,
        "platforms_count": 2,
        "is_terminal": False,
        "intermodal_connections": ["Amul Dairy Highway Feeder"]
    },
    {
        "station_code": "ADI",
        "station_name": "Ahmedabad (Kalupur)",
        "city": "Ahmedabad",
        "state": "Gujarat",
        "distance_from_origin_km": 495.0,
        "platforms_count": 8,
        "is_terminal": False,
        "intermodal_connections": ["Ahmedabad Metro East-West Line", "Kalupur Railway Junction", "BRTS Hub"]
    },
    {
        "station_code": "SBT",
        "station_name": "Sabarmati",
        "city": "Ahmedabad",
        "state": "Gujarat",
        "distance_from_origin_km": 508.0,
        "platforms_count": 6,
        "is_terminal": True,
        "intermodal_connections": ["Sabarmati Multimodal Hub", "Metro North-South Line"]
    }
]

INITIAL_TRAINS = [
    {
        "train_id": "MAHSR-EX-101",
        "train_name": "Crimson Shinkansen Express",
        "corridor": "Mumbai - Ahmedabad High-Speed Rail Corridor",
        "service_type": "RAPID",
        "departure_time": "06:00",
        "arrival_time": "08:07",
        "duration": "2h 07m",
        "fares": {"EXECUTIVE": 5780, "STANDARD": 3440},
        "assigned_platform": "1",
        "boarding_gate": "Gate 3A",
        "coach_stopping_zones": {
            "E1": "Zone A1",
            "C1": "Zone B2",
            "C2": "Zone C3"
        },
        "live_status": "On Time",
        "delay_minutes": 0,
        "current_station_index": 0,
        "next_station": "Thane (THN)",
        "next_station_eta": "06:10",
        "speed_kmh": 320,
        "stations": [
            {
                "station_code": "BKC",
                "station_name": "Mumbai (Bandra Kurla Complex)",
                "arrival_time": "--:--",
                "departure_time": "06:00",
                "halt_mins": 0,
                "distance_km": 0.0,
                "platform": "Platform 1"
            },
            {
                "station_code": "THN",
                "station_name": "Thane",
                "arrival_time": "06:10",
                "departure_time": "06:12",
                "halt_mins": 2,
                "distance_km": 24.0,
                "platform": "Platform 1"
            },
            {
                "station_code": "VRR",
                "station_name": "Virar",
                "arrival_time": "06:22",
                "departure_time": "06:24",
                "halt_mins": 2,
                "distance_km": 60.0,
                "platform": "Platform 2"
            },
            {
                "station_code": "BSR",
                "station_name": "Boisar",
                "arrival_time": "06:34",
                "departure_time": "06:36",
                "halt_mins": 2,
                "distance_km": 100.0,
                "platform": "Platform 1"
            },
            {
                "station_code": "VPI",
                "station_name": "Vapi",
                "arrival_time": "06:49",
                "departure_time": "06:51",
                "halt_mins": 2,
                "distance_km": 162.0,
                "platform": "Platform 3"
            },
            {
                "station_code": "BLM",
                "station_name": "Bilimora",
                "arrival_time": "07:01",
                "departure_time": "07:03",
                "halt_mins": 2,
                "distance_km": 213.0,
                "platform": "Platform 1"
            },
            {
                "station_code": "SRT",
                "station_name": "Surat",
                "arrival_time": "07:15",
                "departure_time": "07:18",
                "halt_mins": 3,
                "distance_km": 263.0,
                "platform": "Platform 2"
            },
            {
                "station_code": "BRC",
                "station_name": "Bharuch",
                "arrival_time": "07:31",
                "departure_time": "07:33",
                "halt_mins": 2,
                "distance_km": 320.0,
                "platform": "Platform 2"
            },
            {
                "station_code": "BDQ",
                "station_name": "Vadodara",
                "arrival_time": "07:47",
                "departure_time": "07:50",
                "halt_mins": 3,
                "distance_km": 393.0,
                "platform": "Platform 3"
            },
            {
                "station_code": "AND",
                "station_name": "Anand / Nadiad",
                "arrival_time": "08:00",
                "departure_time": "08:02",
                "halt_mins": 2,
                "distance_km": 441.0,
                "platform": "Platform 2"
            },
            {
                "station_code": "ADI",
                "station_name": "Ahmedabad (Kalupur)",
                "arrival_time": "08:14",
                "departure_time": "08:16",
                "halt_mins": 2,
                "distance_km": 495.0,
                "platform": "Platform 1"
            },
            {
                "station_code": "SBT",
                "station_name": "Sabarmati",
                "arrival_time": "08:20",
                "departure_time": "--:--",
                "halt_mins": 0,
                "distance_km": 508.0,
                "platform": "Platform 4"
            }
        ]
    },
    {
        "train_id": "MAHSR-EX-102",
        "train_name": "Graphite Speedstar (All-Stops)",
        "corridor": "Mumbai - Ahmedabad High-Speed Rail Corridor",
        "service_type": "ALL_STOP",
        "departure_time": "07:15",
        "arrival_time": "10:15",
        "duration": "3h 00m",
        "fares": {"EXECUTIVE": 5020, "STANDARD": 2990},
        "assigned_platform": "2",
        "boarding_gate": "Gate 1B",
        "coach_stopping_zones": {
            "E1": "Zone A2",
            "C1": "Zone B1",
            "C2": "Zone C2"
        },
        "live_status": "On Time",
        "delay_minutes": 0,
        "current_station_index": 0,
        "next_station": "Thane (THN)",
        "next_station_eta": "07:27",
        "speed_kmh": 320,
        "stations": [
            {"station_code": "BKC", "station_name": "Mumbai (Bandra Kurla Complex)", "arrival_time": "--:--", "departure_time": "07:15", "halt_mins": 0, "distance_km": 0.0, "platform": "Platform 2"},
            {"station_code": "THN", "station_name": "Thane", "arrival_time": "07:27", "departure_time": "07:29", "halt_mins": 2, "distance_km": 24.0, "platform": "Platform 1"},
            {"station_code": "VRR", "station_name": "Virar", "arrival_time": "07:41", "departure_time": "07:43", "halt_mins": 2, "distance_km": 60.0, "platform": "Platform 2"},
            {"station_code": "BSR", "station_name": "Boisar", "arrival_time": "07:56", "departure_time": "07:58", "halt_mins": 2, "distance_km": 100.0, "platform": "Platform 1"},
            {"station_code": "VPI", "station_name": "Vapi", "arrival_time": "08:18", "departure_time": "08:20", "halt_mins": 2, "distance_km": 162.0, "platform": "Platform 3"},
            {"station_code": "BLM", "station_name": "Bilimora", "arrival_time": "08:34", "departure_time": "08:36", "halt_mins": 2, "distance_km": 213.0, "platform": "Platform 1"},
            {"station_code": "SRT", "station_name": "Surat", "arrival_time": "08:54", "departure_time": "08:57", "halt_mins": 3, "distance_km": 263.0, "platform": "Platform 2"},
            {"station_code": "BRC", "station_name": "Bharuch", "arrival_time": "09:18", "departure_time": "09:20", "halt_mins": 2, "distance_km": 320.0, "platform": "Platform 2"},
            {"station_code": "BDQ", "station_name": "Vadodara", "arrival_time": "09:39", "departure_time": "09:42", "halt_mins": 3, "distance_km": 393.0, "platform": "Platform 1"},
            {"station_code": "AND", "station_name": "Anand / Nadiad", "arrival_time": "09:55", "departure_time": "09:57", "halt_mins": 2, "distance_km": 441.0, "platform": "Platform 2"},
            {"station_code": "ADI", "station_name": "Ahmedabad (Kalupur)", "arrival_time": "10:10", "departure_time": "10:13", "halt_mins": 3, "distance_km": 495.0, "platform": "Platform 4"},
            {"station_code": "SBT", "station_name": "Sabarmati", "arrival_time": "10:15", "departure_time": "--:--", "halt_mins": 0, "distance_km": 508.0, "platform": "Platform 1"}
        ]
    },
    {
        "train_id": "MAHSR-EX-201",
        "train_name": "Gujarat High-Speed Morning Shuttle",
        "corridor": "Mumbai - Ahmedabad High-Speed Rail Corridor",
        "service_type": "ALL_STOP",
        "departure_time": "08:30",
        "arrival_time": "09:45",
        "duration": "1h 15m",
        "fares": {"EXECUTIVE": 2650, "STANDARD": 1550},
        "assigned_platform": "3",
        "boarding_gate": "Gate 2C",
        "coach_stopping_zones": {
            "E1": "Zone A1",
            "C1": "Zone B1",
            "C2": "Zone C1"
        },
        "live_status": "On Time",
        "delay_minutes": 0,
        "current_station_index": 0,
        "next_station": "Bharuch (BRC)",
        "next_station_eta": "08:52",
        "speed_kmh": 320,
        "stations": [
            {"station_code": "SRT", "station_name": "Surat", "arrival_time": "--:--", "departure_time": "08:30", "halt_mins": 0, "distance_km": 263.0, "platform": "Platform 3"},
            {"station_code": "BRC", "station_name": "Bharuch", "arrival_time": "08:52", "departure_time": "08:54", "halt_mins": 2, "distance_km": 320.0, "platform": "Platform 1"},
            {"station_code": "BDQ", "station_name": "Vadodara", "arrival_time": "09:12", "departure_time": "09:14", "halt_mins": 2, "distance_km": 393.0, "platform": "Platform 2"},
            {"station_code": "AND", "station_name": "Anand / Nadiad", "arrival_time": "09:27", "departure_time": "09:29", "halt_mins": 2, "distance_km": 441.0, "platform": "Platform 1"},
            {"station_code": "ADI", "station_name": "Ahmedabad (Kalupur)", "arrival_time": "09:42", "departure_time": "09:45", "halt_mins": 3, "distance_km": 495.0, "platform": "Platform 2"},
            {"station_code": "SBT", "station_name": "Sabarmati", "arrival_time": "09:45", "departure_time": "--:--", "halt_mins": 0, "distance_km": 508.0, "platform": "Platform 1"}
        ]
    }
]


def generate_initial_seat_maps() -> Dict[str, Any]:
    """Generates standard and executive coach layouts for all initial trains."""
    seat_maps = {}

    for train in INITIAL_TRAINS:
        train_id = train["train_id"]
        seat_maps[train_id] = {}

        # Executive Coach E1: 6 rows, 2x2 layout (Cols A, B, C, D)
        e1_seats = []
        for r in range(1, 7):
            for c in ["A", "B", "C", "D"]:
                s_type = "STANDARD"
                if c in ["A", "D"]:
                    s_type = "WINDOW"
                elif c in ["B", "C"]:
                    s_type = "AISLE"

                # Mark Row 2 as Accessible
                if r == 2 and c in ["A", "B"]:
                    s_type = "ACCESSIBLE"

                status = "AVAILABLE"
                # Seed a couple of booked seats for realism
                if (r == 1 and c == "C") or (r == 3 and c in ["A", "D"]) or (r == 5 and c == "B") or (r == 6 and c in ["A", "B"]):
                    status = "BOOKED"

                e1_seats.append({
                    "seat_number": f"{r}{c}",
                    "row": r,
                    "col": c,
                    "type": s_type,
                    "status": status,
                    "booking_id": "MAHSR-SYSTEM-SEEDED" if status == "BOOKED" else None
                })

        seat_maps[train_id]["E1"] = {
            "train_id": train_id,
            "coach_id": "E1",
            "coach_class": "EXECUTIVE",
            "travel_direction": "FORWARD",
            "amenities": {
                "doors": [1, 6],
                "luggage_racks": [1, 6],
                "washrooms": [1],
                "attendant_station": [1]
            },
            "seats": e1_seats
        }

        # Standard Coach C1 & C2: 8 rows, 2x2 layout
        for cid in ["C1", "C2"]:
            c_seats = []
            for r in range(1, 9):
                for c in ["A", "B", "C", "D"]:
                    s_type = "WINDOW" if c in ["A", "D"] else "AISLE"
                    status = "AVAILABLE"
                    if (r == 2 and c == "C") or (r == 4 and c == "A") or (r == 6 and c in ["B", "C"]):
                        status = "BOOKED"

                    c_seats.append({
                        "seat_number": f"{r}{c}",
                        "row": r,
                        "col": c,
                        "type": s_type,
                        "status": status,
                        "booking_id": "MAHSR-SYSTEM-SEEDED" if status == "BOOKED" else None
                    })

            seat_maps[train_id][cid] = {
                "train_id": train_id,
                "coach_id": cid,
                "coach_class": "STANDARD",
                "travel_direction": "FORWARD",
                "amenities": {
                    "doors": [1, 8],
                    "luggage_racks": [1, 8],
                    "washrooms": [1],
                    "attendant_station": [8]
                },
                "seats": c_seats
            }

    return seat_maps


# -----------------------------------------------------------------------------
# Time Utility
# -----------------------------------------------------------------------------

def _adjust_time_str(time_str: str, add_minutes: int) -> str:
    """Adjusts an HH:MM time string by add_minutes."""
    if time_str == "--:--" or not time_str:
        return time_str
    try:
        t = datetime.strptime(time_str, "%H:%M")
        t_adj = t + timedelta(minutes=add_minutes)
        return t_adj.strftime("%H:%M")
    except Exception:
        return time_str


# -----------------------------------------------------------------------------
# QR Code Generator Utility
# -----------------------------------------------------------------------------

def generate_qr_base64(payload_str: str) -> str:
    """Generates a high-contrast black/white QR code PNG encoded in Base64."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=2,
    )
    qr.add_data(payload_str)
    qr.make(fit=True)

    img = qr.make_image(fill_color="#1C1C1C", back_color="#FFFFFF")
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{img_str}"


# -----------------------------------------------------------------------------
# Initial State & Seed Bootstrapper
# -----------------------------------------------------------------------------

def initialize_storage(force_reseed: bool = False):
    """Initializes flat-file JSON storage directory and files if absent or forced."""
    with _LOCK:
        os.makedirs(DATA_DIR, exist_ok=True)

        if force_reseed or not os.path.exists(STATIONS_FILE):
            with open(STATIONS_FILE, "w", encoding="utf-8") as f:
                json.dump(INITIAL_STATIONS, f, indent=2)

        if force_reseed or not os.path.exists(TARIFF_RULES_FILE):
            from fare_engine import STATIONS_KM, TARIFF
            tariff_data = {
                "corridor": "Mumbai - Ahmedabad High-Speed Rail Corridor",
                "stations_km": STATIONS_KM,
                "tariff": TARIFF,
                "service_multipliers": {"ALL_STOP": 1.00, "RAPID": 1.15}
            }
            with open(TARIFF_RULES_FILE, "w", encoding="utf-8") as f:
                json.dump(tariff_data, f, indent=2)

        if force_reseed or not os.path.exists(TRAINS_FILE):
            with open(TRAINS_FILE, "w", encoding="utf-8") as f:
                json.dump(INITIAL_TRAINS, f, indent=2)

        if force_reseed or not os.path.exists(SEAT_MAPS_FILE):
            seat_maps = generate_initial_seat_maps()
            with open(SEAT_MAPS_FILE, "w", encoding="utf-8") as f:
                json.dump(seat_maps, f, indent=2)

        if force_reseed or not os.path.exists(BOOKINGS_FILE):
            # Seed a default active booking for quick testing
            demo_booking_id = "MAHSR-984210"
            demo_qr_data = {
                "booking_id": demo_booking_id,
                "train_id": "MAHSR-EX-101",
                "coach": "E1",
                "seats": ["2A"],
                "boarding_gate": "Gate 3A",
                "origin": "BKC",
                "destination": "ADI",
                "timestamp": datetime.utcnow().isoformat() + "Z",
                "signature": "SHA256-MAHSR-DIGITAL-TOKEN-VERIFIED"
            }
            payload_str = json.dumps(demo_qr_data)
            qr_base64 = generate_qr_base64(payload_str)

            initial_bookings = {
                demo_booking_id: {
                    "booking_id": demo_booking_id,
                    "train_id": "MAHSR-EX-101",
                    "train_name": "Crimson Shinkansen Express",
                    "origin": "BKC",
                    "origin_name": "Mumbai (Bandra Kurla Complex)",
                    "destination": "ADI",
                    "destination_name": "Ahmedabad (Kalupur)",
                    "travel_date": "2026-11-26",
                    "passengers": [
                        {
                            "name": "Dr. Aarav Mehta",
                            "age": 34,
                            "gender": "M",
                            "id_ref": "PASS-90812-IN",
                            "accessibility_needs": "Wheelchair requested"
                        }
                    ],
                    "coach": "E1",
                    "seats": ["2A"],
                    "base_fare_per_pax": 3500,
                    "total_fare": 3675,  # 3500 + 5% GST
                    "boarding_gate": "Gate 3A",
                    "assigned_platform": "1",
                    "coach_stopping_zone": "Zone A1",
                    "qr_payload": payload_str,
                    "qr_image_base64": qr_base64,
                    "journey_phase": "PRE_BOARDING",
                    "step_free_route": True,
                    "assistance_requests": {
                        "wheelchair": True,
                        "porter": False
                    },
                    "departure_time": "06:00",
                    "arrival_time": "08:00",
                    "created_at": datetime.utcnow().isoformat() + "Z"
                }
            }
            with open(BOOKINGS_FILE, "w", encoding="utf-8") as f:
                json.dump(initial_bookings, f, indent=2)

        if force_reseed or not os.path.exists(NOTIFICATIONS_FILE):
            initial_notifications = {
                "MAHSR-984210": [
                    {
                        "notification_id": "NOTIF-01",
                        "booking_id": "MAHSR-984210",
                        "category": "DEPARTURE_REMINDER",
                        "accent_color": "#D32F2F",
                        "title": "Departure Reminder",
                        "message": "Your train departs in 30 minutes.",
                        "metadata": {"gate": "Gate 3A", "platform": "1", "station": "BKC"},
                        "timestamp": datetime.utcnow().isoformat() + "Z",
                        "read": False
                    },
                    {
                        "notification_id": "NOTIF-02",
                        "booking_id": "MAHSR-984210",
                        "category": "BOARDING_CALL",
                        "accent_color": "#C2A24F",
                        "title": "Boarding Call",
                        "message": "Proceed to Platform [ 1 ].",
                        "metadata": {"zone": "Zone A1", "gate": "Gate 3A"},
                        "timestamp": datetime.utcnow().isoformat() + "Z",
                        "read": False
                    }
                ]
            }
            with open(NOTIFICATIONS_FILE, "w", encoding="utf-8") as f:
                json.dump(initial_notifications, f, indent=2)

        if force_reseed or not os.path.exists(SIMULATION_STATE_FILE):
            initial_sim_state = {
                "platform_overrides": {},
                "active_delays": {},
                "last_event": "SYSTEM_INITIALIZED",
                "updated_at": datetime.utcnow().isoformat() + "Z"
            }
            with open(SIMULATION_STATE_FILE, "w", encoding="utf-8") as f:
                json.dump(initial_sim_state, f, indent=2)


# -----------------------------------------------------------------------------
# Thread-safe Accessors & Mutators
# -----------------------------------------------------------------------------

def get_stations() -> List[Dict[str, Any]]:
    with _LOCK:
        if not os.path.exists(STATIONS_FILE):
            initialize_storage()
        with open(STATIONS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)


STATION_CODE_ALIASES = {
    "TNA": "THN",
    "ST": "SRT",
    "BH": "BRC",
    "SBMT": "SBT",
}


def get_station_by_code(code: str) -> Optional[Dict[str, Any]]:
    if not code:
        return None
    code_clean = code.strip().upper()
    code_clean = STATION_CODE_ALIASES.get(code_clean, code_clean)
    stations = get_stations()
    for s in stations:
        if s["station_code"].upper() == code_clean:
            return s
    return None


def get_tariff_rules() -> Dict[str, Any]:
    with _LOCK:
        if not os.path.exists(TARIFF_RULES_FILE):
            initialize_storage()
        with open(TARIFF_RULES_FILE, "r", encoding="utf-8") as f:
            return json.load(f)


def get_trains() -> List[Dict[str, Any]]:
    with _LOCK:
        if not os.path.exists(TRAINS_FILE):
            initialize_storage()
        with open(TRAINS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)


def save_trains(trains: List[Dict[str, Any]]) -> None:
    with _LOCK:
        with open(TRAINS_FILE, "w", encoding="utf-8") as f:
            json.dump(trains, f, indent=2)


def get_train_by_id(train_id: str) -> Optional[Dict[str, Any]]:
    trains = get_trains()
    for t in trains:
        if t["train_id"] == train_id:
            return t
    return None


def get_seat_maps() -> Dict[str, Any]:
    with _LOCK:
        if not os.path.exists(SEAT_MAPS_FILE):
            initialize_storage()
        with open(SEAT_MAPS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)


def save_seat_maps(seat_maps: Dict[str, Any]) -> None:
    with _LOCK:
        with open(SEAT_MAPS_FILE, "w", encoding="utf-8") as f:
            json.dump(seat_maps, f, indent=2)


def get_coach_seat_map(train_id: str, coach_id: str) -> Optional[Dict[str, Any]]:
    seat_maps = get_seat_maps()
    return seat_maps.get(train_id, {}).get(coach_id)


def get_bookings() -> Dict[str, Any]:
    with _LOCK:
        if not os.path.exists(BOOKINGS_FILE):
            initialize_storage()
        with open(BOOKINGS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)


def save_bookings(bookings: Dict[str, Any]) -> None:
    with _LOCK:
        with open(BOOKINGS_FILE, "w", encoding="utf-8") as f:
            json.dump(bookings, f, indent=2)


def get_booking_by_id(booking_id: str) -> Optional[Dict[str, Any]]:
    bookings = get_bookings()
    return bookings.get(booking_id)


def get_notifications(booking_id: str) -> List[Dict[str, Any]]:
    with _LOCK:
        if not os.path.exists(NOTIFICATIONS_FILE):
            initialize_storage()
        with open(NOTIFICATIONS_FILE, "r", encoding="utf-8") as f:
            all_notifs = json.load(f)
            return all_notifs.get(booking_id, [])


def append_notification(booking_id: str, notification: Dict[str, Any]) -> None:
    with _LOCK:
        if not os.path.exists(NOTIFICATIONS_FILE):
            initialize_storage()
        with open(NOTIFICATIONS_FILE, "r", encoding="utf-8") as f:
            all_notifs = json.load(f)
        if booking_id not in all_notifs:
            all_notifs[booking_id] = []
        all_notifs[booking_id].insert(0, notification)
        with open(NOTIFICATIONS_FILE, "w", encoding="utf-8") as f:
            json.dump(all_notifs, f, indent=2)


def get_simulation_state() -> Dict[str, Any]:
    with _LOCK:
        if not os.path.exists(SIMULATION_STATE_FILE):
            initialize_storage()
        with open(SIMULATION_STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)


def update_simulation_state(updates: Dict[str, Any]) -> Dict[str, Any]:
    with _LOCK:
        state = get_simulation_state()
        state.update(updates)
        state["updated_at"] = datetime.utcnow().isoformat() + "Z"
        with open(SIMULATION_STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)
        return state
