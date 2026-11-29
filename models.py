"""
Pydantic Schemas for MAHSR Connect - High-Speed Rail Passenger Platform
Strictly aligned with Product Requirements Document (PS-01).
"""

from typing import List, Dict, Optional, Literal, Any
from pydantic import BaseModel, Field
from datetime import datetime


# -----------------------------------------------------------------------------
# Module A & Core Station Models
# -----------------------------------------------------------------------------

class StationFacilityCategory(BaseModel):
    category_id: str
    title: str
    location: str
    details: str
    icon_name: str
    accessible: bool = True


class StationFacilitiesResponse(BaseModel):
    station_code: str
    station_name: str
    facilities: List[StationFacilityCategory]
    all_accessible: bool = True


class StationModel(BaseModel):
    station_code: str
    station_name: str
    city: str
    state: str
    distance_from_origin_km: float
    platforms_count: int
    is_terminal: bool = False
    intermodal_connections: List[str] = Field(default_factory=list)


# -----------------------------------------------------------------------------
# Module A: Journey Planner Models
# -----------------------------------------------------------------------------

class IntermediateStop(BaseModel):
    station_code: str
    station_name: str
    arrival_time: str
    departure_time: str
    halt_mins: int
    distance_km: float
    platform: str = "Platform 1"


class FareTiers(BaseModel):
    EXECUTIVE: int
    STANDARD: int


class FareCalculationResponse(BaseModel):
    origin: str
    destination: str
    distance_km: float
    coach_class: str = Field(alias="class")
    service_type: str
    final_fare_inr: int

    class Config:
        populate_by_name = True


class TrainSearchResult(BaseModel):
    train_id: str
    train_name: str
    corridor: str
    origin_code: str
    origin_name: str
    destination_code: str
    destination_name: str
    departure_time: str
    arrival_time: str
    duration: str
    fares: FareTiers
    assigned_platform: str
    boarding_gate: str
    live_status: str
    delay_minutes: int = 0
    intermediate_stops: List[IntermediateStop]
    distance_km: Optional[float] = None


# -----------------------------------------------------------------------------
# Module B: Coach & Seat Map Models
# -----------------------------------------------------------------------------

class CoachSummary(BaseModel):
    coach_id: str
    coach_class: Literal["EXECUTIVE", "STANDARD"]
    car_number: str
    total_count: int
    available_count: int


class SeatModel(BaseModel):
    seat_number: str
    row: int
    col: str
    type: Literal["STANDARD", "WINDOW", "AISLE", "ACCESSIBLE"]
    status: Literal["AVAILABLE", "BOOKED"]
    booking_id: Optional[str] = None


class CoachAmenities(BaseModel):
    doors: List[int]
    luggage_racks: List[int]
    washrooms: List[int]
    attendant_station: List[int]


class CoachLayout(BaseModel):
    train_id: str
    coach_id: str
    coach_class: Literal["EXECUTIVE", "STANDARD"]
    travel_direction: str = "FORWARD"
    amenities: CoachAmenities
    seats: List[SeatModel]


# -----------------------------------------------------------------------------
# Module B: Booking Models
# -----------------------------------------------------------------------------

class PassengerDetail(BaseModel):
    name: str
    age: int
    gender: Literal["F", "M", "NB", "Other"]
    id_ref: Optional[str] = None
    accessibility_needs: Optional[str] = None


class AssistanceRequests(BaseModel):
    wheelchair: bool = False
    porter: bool = False


class BookingCreateRequest(BaseModel):
    train_id: str
    origin: str
    destination: str
    travel_date: str
    coach: str
    seats: List[str]
    passengers: List[PassengerDetail]
    step_free_route: bool = False
    assistance_requests: Optional[AssistanceRequests] = None


class QRPayloadData(BaseModel):
    booking_id: str
    train_id: str
    coach: str
    seats: List[str]
    boarding_gate: str
    origin: str
    destination: str
    timestamp: str
    signature: str


class BookingModel(BaseModel):
    booking_id: str
    train_id: str
    train_name: str
    origin: str
    origin_name: str
    destination: str
    destination_name: str
    travel_date: str
    passengers: List[PassengerDetail]
    coach: str
    seats: List[str]
    base_fare_per_pax: int
    total_fare: int
    boarding_gate: str
    assigned_platform: str
    coach_stopping_zone: str
    qr_payload: str
    qr_image_base64: str
    journey_phase: Literal["PRE_BOARDING", "IN_TRANSIT", "ARRIVING"] = "PRE_BOARDING"
    step_free_route: bool = False
    assistance_requests: AssistanceRequests = Field(default_factory=AssistanceRequests)
    departure_time: str
    arrival_time: str
    created_at: str


class AssistanceUpdateRequest(BaseModel):
    step_free_route: Optional[bool] = None
    wheelchair: Optional[bool] = None
    porter: Optional[bool] = None


# -----------------------------------------------------------------------------
# Module C: Live Train Status Models
# -----------------------------------------------------------------------------

class StationScheduleVariance(BaseModel):
    station_code: str
    station_name: str
    scheduled_arrival: str
    adjusted_arrival: str
    scheduled_departure: str
    adjusted_departure: str
    platform: str


class LiveTrainStatusResponse(BaseModel):
    train_id: str
    train_name: str
    corridor: str
    progress_percentage: float
    current_station_index: int
    current_station_name: str
    live_status: Literal["On Time", "Delayed", "Arriving", "Departed"]
    delay_minutes: int
    schedule_variance_text: str
    next_station: str
    next_station_eta: str
    distance_remaining_km: float
    speed_kmh: int
    downstream_stops: List[StationScheduleVariance]


# -----------------------------------------------------------------------------
# Module D: Platform & Boarding Models
# -----------------------------------------------------------------------------

class StoppingZoneMap(BaseModel):
    zone_id: str
    car_number: str
    is_user_coach: bool = False


class BoardingIntelligenceResponse(BaseModel):
    train_id: str
    coach_id: str
    assigned_platform: str
    boarding_gate: str
    boarding_time: str
    boarding_status: Literal["SCHEDULED", "OPEN", "CLOSING_SOON", "DEPARTED"]
    coach_stopping_zone: str
    platform_override_alert: bool = False
    platform_override_message: Optional[str] = None
    stopping_strip: List[StoppingZoneMap]


# -----------------------------------------------------------------------------
# Module E: Station Navigation Models
# -----------------------------------------------------------------------------

class NavigationStep(BaseModel):
    step_number: int
    title: str
    checkpoint_name: str
    instruction: str
    location_tag: str
    accessible_alternative: Optional[str] = None
    estimated_walk_mins: int
    status: Literal["COMPLETED", "ACTIVE", "UPCOMING"]


class StationNavigationResponse(BaseModel):
    station_code: str
    station_name: str
    platform: str
    coach: str
    seat: str
    step_free_route: bool
    platform_reassigned: bool = False
    total_estimated_walk_mins: int
    steps: List[NavigationStep]


# -----------------------------------------------------------------------------
# Module F: Journey Mode Models
# -----------------------------------------------------------------------------

class JourneyModeResponse(BaseModel):
    booking_id: str
    train_id: str
    journey_phase: Literal["PRE_BOARDING", "IN_TRANSIT", "ARRIVING"]
    current_location: str
    next_station: str
    next_station_eta: str
    destination: str
    coach: str
    seat: str
    speed_kmh: int
    distance_remaining_km: float
    cabin_temperature_c: float
    cabin_pressure_status: str
    wifi_status: str
    persistent_hud: Dict[str, Any]


class JourneyTransitionRequest(BaseModel):
    phase: Literal["PRE_BOARDING", "IN_TRANSIT", "ARRIVING"]


# -----------------------------------------------------------------------------
# Module G: Smart Notifications Models
# -----------------------------------------------------------------------------

class NotificationModel(BaseModel):
    notification_id: str
    booking_id: str
    category: Literal["DEPARTURE_REMINDER", "BOARDING_CALL", "PLATFORM_REASSIGNMENT", "ARRIVAL_ALERT"]
    accent_color: str  # Hex strictly from the palette
    title: str
    message: str
    metadata: Dict[str, Any] = Field(default_factory=dict)
    timestamp: str
    read: bool = False


# -----------------------------------------------------------------------------
# Section 4: Judge Simulator Request Models
# -----------------------------------------------------------------------------

class SimulatorDepartureReminderRequest(BaseModel):
    booking_id: str
    minutes_before_departure: int = 30


class SimulatorPlatformChangeRequest(BaseModel):
    train_id: str
    old_platform: str
    new_platform: str


class SimulatorCompleteBoardingRequest(BaseModel):
    booking_id: str
    qr_token: Optional[str] = None


class SimulatorAdvanceTelemetryRequest(BaseModel):
    train_id: str
    advance_stations: int = 1
    inject_delay_minutes: int = 0


class SimulatorDestinationApproachingRequest(BaseModel):
    booking_id: str


class SimulatorResetResponse(BaseModel):
    status: str
    message: str
    files_reseeded: List[str]


# -----------------------------------------------------------------------------
# Module B & Operations: Two-Step Self-Ticketing & Gate Cryptographic Verification
# -----------------------------------------------------------------------------

class Passenger(BaseModel):
    name: str = Field(min_length=2)
    age: int = Field(ge=0, le=120)
    gender: str = "Female"
    phone: str = Field(default="+919876543210")
    coach: str
    seat: str


class BookingIn(BaseModel):
    departure_id: str
    date: str
    travel_class: str = "Standard"
    email: str = "passenger@mahsr.gov.in"
    payment_mode: str = "UPI"
    passengers: List[Passenger] = Field(min_length=1, max_length=6)


class ConfirmIn(BaseModel):
    otp: str


class TicketModel(BaseModel):
    ticket_id: str
    booking_id: str
    passenger: str
    coach: str
    seat: str
    departure_id: str
    fare_inr: int
    status: str = "CONFIRMED"
    qr_text: str
    qr_png_base64: Optional[str] = None


class GateIn(BaseModel):
    qr_text: str


class LocationIn(BaseModel):
    lat: float
    lng: float
    booking_id: Optional[str] = None


class DelayFeatures(BaseModel):
    hour: int = Field(default=8, ge=0, le=23)
    headway_min: float = 30
    dwell_s: float = 120
    crowd_density: float = Field(0.5, ge=0, le=1)
    rain_mm: float = 0
    segment_speed_kmh: float = 280


class KalmanIn(BaseModel):
    remaining_km: float
    speed_measurements_kmh: List[float]

