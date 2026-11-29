/**
 * Centralized API Client for MAHSR Connect.
 * Connects React frontend directly to the FastAPI backend (default: http://localhost:8000).
 */

export const API_BASE_URL = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '') || (import.meta.env.DEV ? 'http://localhost:8000' : '');

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(url, config);
  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson.detail) {
        errorDetail = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
      }
    } catch {
      // Keep default errorDetail
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  // Module A: Journey Planner
  getStations: () => request('/api/stations'),

  calculateFare: (origin, destination, coachClass = 'STANDARD', isRapid = false) => {
    const params = new URLSearchParams({
      origin,
      destination,
      coach_class: coachClass,
      is_rapid: String(isRapid),
    });
    return request(`/api/fare/calculate?${params.toString()}`);
  },

  searchTrains: (origin, destination, date) => {
    const params = new URLSearchParams();
    if (origin) params.append('origin', origin);
    if (destination) params.append('destination', destination);
    if (date) params.append('date', date);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/trains/search${query}`);
  },

  // Module B: Ticket & Seat Booking
  getCoaches: (trainId) => request(`/api/trains/${encodeURIComponent(trainId)}/coaches`),

  getCoachesByDeparture: (departureId) => request(`/api/coaches/${encodeURIComponent(departureId)}`),

  getCoachSeats: (trainId, coachId) =>
    request(`/api/trains/${encodeURIComponent(trainId)}/coaches/${encodeURIComponent(coachId)}/seats`),

  createBooking: (payload) =>
    request('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmBookingOTP: (bookingId, otp) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ otp }),
    }),

  getBooking: (bookingId) => request(`/api/bookings/${encodeURIComponent(bookingId)}`),

  getTicket: (ticketId) => request(`/api/tickets/${encodeURIComponent(ticketId)}`),

  gateCheckIn: (qrText) =>
    request('/api/gate/check-in', {
      method: 'POST',
      body: JSON.stringify({ qr_text: qrText }),
    }),

  gateCheckOut: (qrText) =>
    request('/api/gate/check-out', {
      method: 'POST',
      body: JSON.stringify({ qr_text: qrText }),
    }),

  checkGeofence: (lat, lng, bookingId = null) =>
    request('/api/geofence/check', {
      method: 'POST',
      body: JSON.stringify({ lat, lng, booking_id: bookingId }),
    }),

  // Module C: Live Train Status
  getTrainStatus: (trainId) => request(`/api/trains/${encodeURIComponent(trainId)}/status`),

  // Module D: Platform & Boarding
  getBoardingIntelligence: (trainId, coachId = 'E1') =>
    request(`/api/trains/${encodeURIComponent(trainId)}/boarding?coach=${encodeURIComponent(coachId)}`),

  // Module E: Station Wayfinding & Accessibility
  getStationNavigation: (stationCode, platform = '1', coach = 'E1', seat = '2A', stepFree = false) => {
    const params = new URLSearchParams({
      platform,
      coach,
      seat,
      step_free: String(stepFree),
    });
    return request(`/api/stations/${encodeURIComponent(stationCode)}/navigation?${params.toString()}`);
  },

  getStationFacilities: (stationCode) =>
    request(`/api/stations/${encodeURIComponent(stationCode)}/facilities`),

  updateAssistance: (bookingId, payload) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/assistance`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Module F: Active Journey Mode
  getJourneyMode: (bookingId) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/journey-mode`),

  transitionJourneyPhase: (bookingId, phase) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/transition`, {
      method: 'POST',
      body: JSON.stringify({ phase }),
    }),

  // Module G: Notifications
  getNotifications: (bookingId) =>
    request(`/api/notifications/${encodeURIComponent(bookingId)}`),

  // Judge Simulator Endpoints (Aliased for 100% interoperability)
  simulatorDepartureReminder: (bookingId, minutesBeforeDeparture = 30) =>
    request('/api/simulator/departure-reminder', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
        minutes_before_departure: minutesBeforeDeparture,
      }),
    }),
  triggerDepartureReminder: (bookingId, minutesBeforeDeparture = 30) =>
    request('/api/simulator/departure-reminder', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
        minutes_before_departure: minutesBeforeDeparture,
      }),
    }),

  simulatorPlatformChange: (trainId, newPlatform = '04', oldPlatform = '01') =>
    request('/api/simulator/platform-change', {
      method: 'POST',
      body: JSON.stringify({
        train_id: trainId,
        old_platform: oldPlatform || '01',
        new_platform: newPlatform || '04',
      }),
    }),
  triggerPlatformChange: (trainId, newPlatform = '04', oldPlatform = '01') =>
    request('/api/simulator/platform-change', {
      method: 'POST',
      body: JSON.stringify({
        train_id: trainId,
        old_platform: oldPlatform || '01',
        new_platform: newPlatform || '04',
      }),
    }),

  simulatorCompleteBoarding: (bookingId, qrToken = null) =>
    request('/api/simulator/complete-boarding', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
        qr_token: qrToken,
      }),
    }),
  triggerCompleteBoarding: (bookingId, qrToken = null) =>
    request('/api/simulator/complete-boarding', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
        qr_token: qrToken,
      }),
    }),

  simulatorAdvanceTelemetry: (trainId, advanceStations = 1, injectDelayMinutes = 5) =>
    request('/api/simulator/advance-telemetry', {
      method: 'POST',
      body: JSON.stringify({
        train_id: trainId,
        advance_stations: typeof advanceStations === 'number' && advanceStations <= 10 ? advanceStations : 1,
        inject_delay_minutes: typeof injectDelayMinutes === 'number' ? injectDelayMinutes : 5,
      }),
    }),
  triggerAdvanceTelemetry: (trainId, advanceStations = 1, injectDelayMinutes = 5) =>
    request('/api/simulator/advance-telemetry', {
      method: 'POST',
      body: JSON.stringify({
        train_id: trainId,
        advance_stations: typeof advanceStations === 'number' && advanceStations <= 10 ? advanceStations : 1,
        inject_delay_minutes: typeof injectDelayMinutes === 'number' ? injectDelayMinutes : 5,
      }),
    }),

  simulatorDestinationApproaching: (bookingId) =>
    request('/api/simulator/destination-approaching', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
      }),
    }),
  triggerDestinationApproaching: (bookingId) =>
    request('/api/simulator/destination-approaching', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
      }),
    }),

  simulatorReset: () =>
    request('/api/simulator/reset', {
      method: 'POST',
    }),
  triggerSimulatorReset: () =>
    request('/api/simulator/reset', {
      method: 'POST',
    }),

  // Server-Sent Events (SSE) Stream
  getEventSourceUrl: (bookingId, trainId) => {
    const params = new URLSearchParams();
    if (bookingId) params.append('booking_id', bookingId);
    if (trainId) params.append('train_id', trainId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return `${API_BASE_URL}/api/stream/events${query}`;
  },
};

