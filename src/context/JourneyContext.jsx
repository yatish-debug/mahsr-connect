import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';
import { translations } from '../utils/translations';
import { speakAnnouncement, playStationChime } from '../utils/audioAnnouncer';

const JourneyContext = createContext(null);

const LOCAL_STORAGE_BOOKING_KEY = 'mahsr_cached_booking';
const LOCAL_STORAGE_NAV_KEY = 'mahsr_cached_navigation';
const LOCAL_STORAGE_LANG_KEY = 'mahsr_lang_pref';

export const JourneyProvider = ({ children }) => {
  // Multilingual State (en, hi, gu)
  const [language, setLanguageState] = useState(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_LANG_KEY) || 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (lang) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LOCAL_STORAGE_LANG_KEY, lang);
    } catch { }
  };

  const t = useCallback((key) => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  }, [language]);

  // Station & Corridor Search State
  const [stations, setStations] = useState([]);
  const [originCode, setOriginCode] = useState('BKC');
  const [destCode, setDestCode] = useState('ADI');
  const [travelDate, setTravelDate] = useState('2026-11-26');
  const [isSearching, setIsSearching] = useState(false);

  // Active Train & Fare State
  const [activeTrain, setActiveTrain] = useState(null);
  const [trainsList, setTrainsList] = useState([]);
  const [fares, setFares] = useState({ EXECUTIVE: 5640, STANDARD: 3360 });
  const [distanceKm, setDistanceKm] = useState(495.0);

  // Coach & Seat Map State
  const [coaches, setCoaches] = useState([]);
  const [selectedCoachId, setSelectedCoachId] = useState('E1');
  const [selectedCoachNum, setSelectedCoachNum] = useState(1);
  const [selectedCoachName, setSelectedCoachName] = useState('Executive Coach');
  const [selectedSeat, setSelectedSeat] = useState('--');
  const [seatMap, setSeatMap] = useState(null);
  const [isLoadingSeatMap, setIsLoadingSeatMap] = useState(false);

  // Booking & Digital Boarding Pass State (Starts clean on refresh)
  const [activeBooking, setActiveBooking] = useState(null);
  const [bookingId, setBookingId] = useState(null);

  // Two-Step Self-Ticketing & 10-Minute Seat Hold State
  const [pendingBooking, setPendingBooking] = useState(null);
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [demoOtp, setDemoOtp] = useState('676553');
  const [holdCountdownSeconds, setHoldCountdownSeconds] = useState(600);
  const [activeTicket, setActiveTicket] = useState(null);
  const [gateCheckInStatus, setGateCheckInStatus] = useState('IDLE');

  // Confirmed Ticket Boolean - Gated so Navigation and Timers ONLY start after ticket is confirmed!
  const hasConfirmedTicket = Boolean(
    activeBooking &&
    activeBooking.status === 'CONFIRMED' &&
    (activeTicket || (Array.isArray(activeBooking.tickets) && activeBooking.tickets.length > 0) || activeBooking.qr_image_base64)
  );

  // Clean local storage cache on initial system refresh
  useEffect(() => {
    try {
      localStorage.removeItem(LOCAL_STORAGE_BOOKING_KEY);
      localStorage.removeItem(LOCAL_STORAGE_NAV_KEY);
      localStorage.removeItem('mahsr_cached_notifications');
    } catch { }
  }, []);

  // 10-Minute Hold Countdown Timer
  useEffect(() => {
    if (!isOtpModalOpen || holdCountdownSeconds <= 0) return;
    const timer = setInterval(() => {
      setHoldCountdownSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOtpModalOpen, holdCountdownSeconds]);

  // Journey Mode & Navigation State (5-Stage Stepper: 1. Entry, 2. Security, 3. Platform, 4. Coach, 5. Seat)
  const [journeyPhase, setJourneyPhase] = useState('PRE_BOARDING'); // PRE_BOARDING, IN_TRANSIT, ARRIVING
  const [journeyModeActive, setJourneyModeActive] = useState(false);
  const [stepFreeRoute, setStepFreeRoute] = useState(false);
  const [currentStepperStep, setCurrentStepperStep] = useState(1); // Default to Step 1 (Entry)
  const [lastScannedCheckpoint, setLastScannedCheckpoint] = useState(null);

  // Station Navigation Reverse Countdown Timer (Seconds per Step)
  // Step 1: 15s (Concourse Entry), Step 2: 15s (Optical Screening), Step 3: 20s (Platform Transit), Step 4: 10s (Coach Align), Step 5: 10s (Seat Settlement)
  const STEP_DURATIONS = { 1: 15, 2: 15, 3: 20, 4: 10, 5: 10 };
  const [stepSecondsRemaining, setStepSecondsRemaining] = useState(15);
  // Timers ONLY start after ticket generation!
  const [isStepTimerActive, setIsStepTimerActive] = useState(false);

  // Corridor Sequential Progression Simulation State (BKC -> THN -> VRR -> BSR -> VPI -> BLM -> SRT -> BRC -> BDQ -> AND -> ADI -> SBT)
  const CORRIDOR_12_STATIONS = [
    { station_code: 'BKC', station_name: 'Mumbai (Bandra Kurla Complex)', distance_from_origin_km: 0.0 },
    { station_code: 'THN', station_name: 'Thane', distance_from_origin_km: 24.0 },
    { station_code: 'VRR', station_name: 'Virar', distance_from_origin_km: 60.0 },
    { station_code: 'BSR', station_name: 'Boisar', distance_from_origin_km: 100.0 },
    { station_code: 'VPI', station_name: 'Vapi', distance_from_origin_km: 162.0 },
    { station_code: 'BLM', station_name: 'Bilimora', distance_from_origin_km: 213.0 },
    { station_code: 'SRT', station_name: 'Surat', distance_from_origin_km: 263.0 },
    { station_code: 'BRC', station_name: 'Bharuch', distance_from_origin_km: 320.0 },
    { station_code: 'BDQ', station_name: 'Vadodara', distance_from_origin_km: 393.0 },
    { station_code: 'AND', station_name: 'Anand / Nadiad', distance_from_origin_km: 441.0 },
    { station_code: 'ADI', station_name: 'Ahmedabad (Kalupur)', distance_from_origin_km: 495.0 },
    { station_code: 'SBT', station_name: 'Sabarmati', distance_from_origin_km: 508.0 },
  ];

  const [transitStationIndex, setTransitStationIndex] = useState(0); // Index along corridorRoute
  const [transitMotion, setTransitMotion] = useState('CRUISING'); // 'CRUISING' | 'HALTED' | 'COMPLETED'
  const [nextStationSeconds, setNextStationSeconds] = useState(20); // 20s cruising countdown to next station
  const [haltSeconds, setHaltSeconds] = useState(5); // 5s scheduled interchange halt
  const [isTransitTimerActive, setIsTransitTimerActive] = useState(true);
  const [cleanupSeconds, setCleanupSeconds] = useState(null); // 60s auto-deletion timer once arrived

  const [navigationData, setNavigationData] = useState(() => {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_NAV_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [facilitiesData, setFacilitiesData] = useState([]);

  // Live Operations & Telemetry
  const [liveStatus, setLiveStatus] = useState(null);
  const [boardingInfo, setBoardingInfo] = useState(null);
  const [platformOverrideAlert, setPlatformOverrideAlert] = useState(null);

  // Predictive Congestion State
  const [predictiveDelay, setPredictiveDelay] = useState({
    status: 'NOMINAL',
    varianceMins: 0,
    crowdSecurity: 'NOMINAL', // NOMINAL (2 mins) or ELEVATED (+5 mins)
  });

  // Notifications, Voice Assistant & Drawers
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsDrawerOpen, setIsNotificationsDrawerOpen] = useState(false);
  const [isJudgeSimulatorOpen, setIsJudgeSimulatorOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [isSSEConnected, setIsSSEConnected] = useState(false);

  const eventSourceRef = useRef(null);

  // 1. Initial Stations Loader
  useEffect(() => {
    let mounted = true;
    async function initStations() {
      try {
        const data = await api.getStations();
        if (mounted && Array.isArray(data) && data.length > 0) {
          setStations(data);
        }
      } catch (err) {
        console.warn('Initial stations fetch note:', err.message);
      }
    }
    initStations();
    return () => { mounted = false; };
  }, []);

  // 2. Dynamic Search & Fare Calculator
  const searchCorridorTrains = useCallback(async (orig = originCode, dest = destCode, date = travelDate) => {
    setIsSearching(true);
    try {
      const results = await api.searchTrains(orig, dest, date);
      if (Array.isArray(results) && results.length > 0) {
        const primary = results[0];
        setActiveTrain(primary);
        setTrainsList(results);
        setFares(primary.fares || { EXECUTIVE: 5640, STANDARD: 3360 });
        setDistanceKm(primary.distance_km || 495.0);

        loadCoachSeats(primary.train_id, selectedCoachId);
        loadLiveStatus(primary.train_id);
        loadBoardingInfo(primary.train_id, selectedCoachId);
      } else {
        const [stdRes, execRes] = await Promise.all([
          api.calculateFare(orig, dest, 'STANDARD'),
          api.calculateFare(orig, dest, 'EXECUTIVE'),
        ]);
        setFares({
          STANDARD: stdRes.final_fare_inr,
          EXECUTIVE: execRes.final_fare_inr,
        });
        setDistanceKm(stdRes.distance_km || 495.0);
      }
    } catch (err) {
      console.warn('Search fallback to calculateFare:', err.message);
      try {
        const [stdRes, execRes] = await Promise.all([
          api.calculateFare(orig, dest, 'STANDARD'),
          api.calculateFare(orig, dest, 'EXECUTIVE'),
        ]);
        setFares({
          STANDARD: stdRes.final_fare_inr,
          EXECUTIVE: execRes.final_fare_inr,
        });
        setDistanceKm(stdRes.distance_km || 495.0);
      } catch (fallbackErr) {
        console.error('All train search attempts failed:', fallbackErr);
      }
    } finally {
      setIsSearching(false);
    }
  }, [originCode, destCode, travelDate, selectedCoachId]);

  useEffect(() => {
    searchCorridorTrains('BKC', 'ADI', travelDate);
  }, []);

  // 3. Coach & Seat Map Loader
  const loadCoachSeats = useCallback(async (trainId = activeTrain?.train_id || 'MAHSR-EX-101', coachId = selectedCoachId) => {
    setIsLoadingSeatMap(true);
    try {
      const data = await api.getCoachSeats(trainId, coachId);
      setSeatMap(data);
    } catch (err) {
      console.warn('Coach seat map fetch note:', err.message);
    } finally {
      setIsLoadingSeatMap(false);
    }
  }, [activeTrain, selectedCoachId]);

  // 4. Live Telemetry & Boarding Intelligence
  const loadLiveStatus = useCallback(async (trainId = activeTrain?.train_id || 'MAHSR-EX-101') => {
    try {
      const data = await api.getTrainStatus(trainId);
      setLiveStatus(data);
    } catch (err) {
      console.warn('Live status fetch note:', err.message);
    }
  }, [activeTrain]);

  const loadBoardingInfo = useCallback(async (trainId = activeTrain?.train_id || 'MAHSR-EX-101', coachId = selectedCoachId) => {
    try {
      const data = await api.getBoardingIntelligence(trainId, coachId);
      setBoardingInfo(data);
    } catch (err) {
      console.warn('Boarding info fetch note:', err.message);
    }
  }, [activeTrain, selectedCoachId]);

  const switchCoach = useCallback((coachName, coachNum, coachIdParam) => {
    let cId = coachIdParam;
    if (!cId) {
      if (coachNum === 1) cId = 'A';
      else if (coachNum === 2) cId = 'B';
      else if (coachNum === 3) cId = 'C';
      else if (coachNum === 4) cId = 'D';
      else if (coachNum === 5) cId = 'E';
      else if (coachNum === 6) cId = 'F';
      else if (coachNum === 7) cId = 'G';
      else if (coachNum === 8) cId = 'H';
      else cId = 'A';
    }
    setSelectedCoachName(coachName || `Coach ${cId}`);
    setSelectedCoachNum(coachNum);
    setSelectedCoachId(cId);

    const tId = activeTrain?.train_id || 'MAHSR-EX-101';
    loadCoachSeats(tId, cId);
    loadBoardingInfo(tId, cId);
  }, [activeTrain, loadCoachSeats, loadBoardingInfo]);

  const selectSeat = useCallback((seatNum) => {
    setSelectedSeat(prev => (prev === seatNum ? '--' : seatNum));
  }, []);

  // 5. Station Navigation & Facilities
  const loadNavigation = useCallback(async (code = originCode, platform = boardingInfo?.assigned_platform || '1', isStepFree = stepFreeRoute) => {
    try {
      const data = await api.getStationNavigation(code, platform, selectedCoachId, selectedSeat !== '--' ? selectedSeat : '2A', isStepFree);
      setNavigationData(data);
      try {
        localStorage.setItem(LOCAL_STORAGE_NAV_KEY, JSON.stringify(data));
      } catch { }
    } catch (err) {
      console.warn('Station navigation fetch note:', err.message);
    }
  }, [originCode, boardingInfo, selectedCoachId, selectedSeat, stepFreeRoute]);

  const loadFacilities = useCallback(async (code = originCode) => {
    try {
      const data = await api.getStationFacilities(code);
      if (data?.facilities) {
        setFacilitiesData(data.facilities);
      }
    } catch (err) {
      console.warn('Station facilities fetch note:', err.message);
    }
  }, [originCode]);

  useEffect(() => {
    loadNavigation();
    loadFacilities();
  }, [originCode, stepFreeRoute]);

  // 6. Booking Confirmation Handler
  const confirmReservation = useCallback(async (passengerName = 'Passenger One') => {
    const seat = selectedSeat !== '--' ? selectedSeat : '2A';
    const trainId = activeTrain?.train_id || 'MAHSR-EX-101';

    const payload = {
      train_id: trainId,
      origin: originCode,
      destination: destCode,
      travel_date: travelDate,
      coach: selectedCoachId,
      seats: [seat],
      passengers: [
        {
          name: passengerName,
          age: 34,
          gender: 'M',
          id_ref: 'DOC-MAHSR-VERIFIED',
          accessibility_needs: stepFreeRoute ? 'Step-Free Route Required' : null,
        },
      ],
      step_free_route: stepFreeRoute,
      assistance_requests: {
        wheelchair: stepFreeRoute,
        porter: false,
      },
    };

    try {
      const booking = await api.createBooking(payload);
      setActiveBooking(booking);
      setBookingId(booking.booking_id);
      if (booking.ticket_details && booking.ticket_details.length > 0) {
        setActiveTicket(booking.ticket_details[0]);
      } else if (booking.tickets && typeof booking.tickets[0] === 'object') {
        setActiveTicket(booking.tickets[0]);
      } else {
        const p0 = booking.passengers?.[0] || {};
        setActiveTicket({
          ticket_id: booking.tickets?.[0] || 'MH-VERIFIED-PASS',
          passenger_name: p0.name || 'Ananya Sharma',
          passenger: p0.name || 'Ananya Sharma',
          age: p0.age || 32,
          gender: p0.gender || 'Female',
          boarding_gate: booking.boarding_gate || 'Gate 3A',
          platform: booking.assigned_platform || 'Platform 01',
          coach: booking.coach || selectedCoachId,
          seat: booking.seats?.[0] || selectedSeat,
          booking_id: booking.booking_id,
          qr_png_base64: booking.qr_image_base64,
          qr_text: booking.qr_payload || booking.booking_id,
        });
      }
      loadCoachSeats(trainId, selectedCoachId);

      // ACTIVATE STATION ENTRY & NAVIGATION TIMERS!
      setCurrentStepperStep(1);
      setStepSecondsRemaining(15);
      setIsStepTimerActive(true);

      // Push real-time notification
      const notif = {
        notification_id: `NOTIF-TICKET-${Date.now()}`,
        booking_id: booking.booking_id,
        category: 'DEPARTURE_REMINDER',
        accent_color: '#C2A24F',
        title: 'Digital Boarding Pass Generated • Concourse Entry Open',
        message: `PNR: ${booking.booking_id} • Coach ${selectedCoachId} • Seat ${seat}. Concourse wayfinding active. Proceed to Checkpoint 1.`,
        description: 'Station gates, biometric screening lanes, and stopping zones synchronized.',
        metadata: { deep_link: '#station-nav', step: 1 },
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications(prev => [notif, ...prev]);

      // Play audio confirmation chime
      playStationChime();
      speakAnnouncement(`Ticket confirmed. Digital boarding pass generated for Coach ${selectedCoachId}, Seat ${seat}. Concourse Entry Gate active. Proceed to Checkpoint 1.`, language);

      return booking;
    } catch (err) {
      console.error('Booking failed:', err.message);
      throw err;
    }
  }, [activeTrain, originCode, destCode, travelDate, selectedCoachId, selectedSeat, stepFreeRoute, loadCoachSeats]);

  // Two-Step Ticketing: Step 1 (Seat Hold & OTP Dispatch)
  const initiateTwoStepBooking = useCallback(async (formData = {}) => {
    const seat = selectedSeat !== '--' ? selectedSeat : '2A';
    const depId = `${originCode}-${destCode}-0600`;
    const isBiz = selectedCoachId === 'A' || selectedCoachId === 'B';

    const payload = {
      departure_id: depId,
      date: travelDate,
      travel_class: isBiz ? 'Business' : 'Standard',
      email: formData.email || 'passenger@mahsr.gov.in',
      payment_mode: formData.paymentMode || 'UPI',
      passengers: [
        {
          name: formData.name || 'Ananya Sharma',
          age: parseInt(formData.age, 10) || 32,
          gender: formData.gender || 'F',
          phone: formData.phone || '+919876543210',
          coach: selectedCoachId,
          seat: seat,
        }
      ]
    };

    try {
      const res = await api.createBooking(payload);
      setPendingBooking(res);
      setDemoOtp(res.demo_otp || '676553');
      setHoldCountdownSeconds(600);
      setIsOtpModalOpen(true);
      return res;
    } catch (err) {
      console.error('Two-step booking initiation failed:', err);
      throw err;
    }
  }, [originCode, destCode, travelDate, selectedCoachId, selectedSeat]);

  // Two-Step Ticketing: Step 2 (OTP Verification & HMAC QR Digital Pass Issue)
  const confirmTwoStepBooking = useCallback(async (otp) => {
    if (!pendingBooking?.booking_id) {
      throw new Error('No pending reservation found to confirm.');
    }

    try {
      const res = await api.confirmBookingOTP(pendingBooking.booking_id, otp);
      setActiveBooking(res);
      setBookingId(res.booking_id);
      if (res.ticket_details && res.ticket_details.length > 0) {
        setActiveTicket(res.ticket_details[0]);
      } else if (res.tickets && res.tickets.length > 0 && typeof res.tickets[0] === 'object') {
        setActiveTicket(res.tickets[0]);
      } else {
        const tid = (res.tickets && res.tickets.length > 0 && typeof res.tickets[0] === 'string')
          ? res.tickets[0]
          : (res.booking_id ? `MH-${res.booking_id}` : 'MH-VERIFIED-PASS');
        const p0 = res.passengers?.[0] || pendingBooking?.passengers?.[0] || {};
        setActiveTicket({
          ticket_id: tid,
          passenger_name: p0.name || 'Ananya Sharma',
          passenger: p0.name || 'Ananya Sharma',
          age: p0.age || 32,
          gender: p0.gender || 'Female',
          boarding_gate: res.boarding_gate || pendingBooking?.boarding_gate || 'Gate 3A',
          platform: res.assigned_platform || res.platform || pendingBooking?.assigned_platform || 'Platform 01',
          coach: res.coach || pendingBooking?.coach || selectedCoachId,
          seat: res.seats?.[0] || pendingBooking?.seats?.[0] || selectedSeat,
          booking_id: res.booking_id,
          qr_png_base64: res.qr_image_base64,
          qr_text: res.qr_payload || res.booking_id,
        });
      }
      setIsOtpModalOpen(false);

      // ACTIVATE STATION ENTRY & NAVIGATION TIMERS!
      setCurrentStepperStep(1);
      setStepSecondsRemaining(15);
      setIsStepTimerActive(true);

      playStationChime();

      // Push real-time notification
      const notif = {
        notification_id: `NOTIF-TICKET-${Date.now()}`,
        booking_id: res.booking_id,
        category: 'DEPARTURE_REMINDER',
        accent_color: '#C2A24F',
        title: 'Digital Boarding Pass Generated • Concourse Entry Open',
        message: `PNR: ${res.booking_id} • Coach ${res.coach || selectedCoachId} • Seat ${res.seats?.[0] || selectedSeat}. Concourse wayfinding active. Proceed to Checkpoint 1.`,
        description: 'Station entry turnstile gates, biometric screening lanes, and stopping zones synchronized.',
        metadata: { deep_link: '#station-nav', step: 1 },
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications(prev => [notif, ...prev]);

      speakAnnouncement(`Ticket confirmed. Digital boarding pass generated for Coach ${res.coach || selectedCoachId}, Seat ${res.seats?.[0] || selectedSeat}. Concourse Entry Gate active. Proceed to Checkpoint 1.`, language);

      return res;
    } catch (err) {
      console.error('Two-step confirmation failed:', err);
      throw err;
    }
  }, [pendingBooking, selectedCoachId, selectedSeat]);

  // 7. CORRIDOR ROUTE & SEQUENTIAL STATIONS
  const corridorRoute = React.useMemo(() => {
    const list = stations && stations.length >= 12 ? stations : CORRIDOR_12_STATIONS;
    const origIdx = list.findIndex(s => s.station_code === originCode);
    const destIdx = list.findIndex(s => s.station_code === destCode);
    if (origIdx !== -1 && destIdx !== -1 && destIdx > origIdx) {
      return list.slice(origIdx, destIdx + 1);
    }
    return list;
  }, [stations, originCode, destCode]);

  const currentTransitStation = corridorRoute[transitStationIndex] || corridorRoute[0];
  const nextTransitStation = corridorRoute[transitStationIndex + 1] || corridorRoute[corridorRoute.length - 1];

  // Manual step switch with countdown reset
  const changeStepperStep = useCallback((step) => {
    if (step >= 1 && step <= 5) {
      setCurrentStepperStep(step);
      setStepSecondsRemaining(STEP_DURATIONS[step] || 15);
    }
  }, []);

  // 8. INTERCONNECTED STATION QR SCANNER PIPELINE
  // When a passenger scans their QR code at any station checkpoint or timer elapses,
  // StationNavigation automatically updates and advances!
  const scanCheckpoint = useCallback(async (stepToComplete) => {
    playStationChime();
    setLastScannedCheckpoint(stepToComplete);

    if (stepToComplete < 5) {
      const nextStep = stepToComplete + 1;
      setCurrentStepperStep(nextStep);
      setStepSecondsRemaining(STEP_DURATIONS[nextStep] || 15);

      const msgs = {
        1: {
          en: "Rotunda Concourse Entry QR verified. Station navigation updated to Step 2: Optical Security & Screening at Portal B.",
          hi: "रोटुंडा प्रवेश QR स्वीकृत। स्टेशन नेविगेशन अपडेट: चरण 2 पोर्टल B पर बायोमेट्रिक सुरक्षा जांच के लिए आगे बढ़ें।",
          gu: "રોટુંડા પ્રવેશ QR માન્ય. સ્ટેશન નેવિગેશન અપડેટ: તબક્કો 2 પોર્ટલ B પર સુરક્ષા તપાસ માટે આગળ વધો."
        },
        2: {
          en: `Biometric security turnstile cleared. Station navigation updated to Step 3: Platform ${boardingInfo?.assigned_platform || '02'} via ${stepFreeRoute ? 'Elevator E-1' : 'Escalator 2A'}.`,
          hi: `सुरक्षा टर्नस्टाइल स्वीकृत। स्टेशन नेविगेशन अपडेट: चरण 3 प्लेटफ़ॉर्म ${boardingInfo?.assigned_platform || '02'} की ओर बढ़ें।`,
          gu: `સુરક્ષા ટર્નસ્ટાઇલ માન્ય. સ્ટેશન નેવિગેશન અપડેટ: તબક્કો 3 પ્લેટફોર્મ ${boardingInfo?.assigned_platform || '02'} તરફ આગળ વધો.`
        },
        3: {
          en: `Platform ${boardingInfo?.assigned_platform || '02'} optical gate verified. Station navigation updated to Step 4: Coach Door Alignment at Stopping Zone ${boardingInfo?.coach_stopping_zone || 'Zone A1'}.`,
          hi: `प्लेटफ़ॉर्म गेट सत्यापित। स्टेशन नेविगेशन अपडेट: चरण 4 कोच स्टॉपिंग ज़ोन ${boardingInfo?.coach_stopping_zone || 'Zone A1'} पर कार ${selectedCoachId} के द्वार पर पहुंचें।`,
          gu: `પ્લેટફોર્મ ગેટ માન્ય. સ્ટેશન નેવિગેશન અપડેટ: તબક્કો 4 કોચ સ્ટોપિંગ ઝોન ${boardingInfo?.coach_stopping_zone || 'Zone A1'} પર પહોંચો.`
        },
        4: {
          en: `Coach ${selectedCoachId} vestibule door verified. Proceed inside to Step 5: Reserved Seat ${selectedSeat !== '--' ? selectedSeat : '2A'}.`,
          hi: `कोच द्वार स्कैनर सत्यापित। चरण 5: अपनी आरक्षित सीट ${selectedSeat !== '--' ? selectedSeat : '2A'} पर स्थान ग्रहण करें।`,
          gu: `કોચ દરવાજો સ્વીકાર્ય. તબક્કો 5: તમારી સીટ ${selectedSeat !== '--' ? selectedSeat : '2A'} પર સ્થાન લો.`
        }
      };

      const msg = msgs[stepToComplete]?.[language] || msgs[stepToComplete]?.['en'] || "Checkpoint verified. Station navigation updated.";
      speakAnnouncement(msg, language);

      // Push synchronized notification into feed
      const stepNotifs = {
        1: {
          title: 'Checkpoint Cleared: Concourse Entry Portal',
          message: 'Concourse QR pass scanned. Proceed to Security Screening Portal B.',
          desc: 'Screening lines nominal. Biometric optical turnstiles open.'
        },
        2: {
          title: 'Checkpoint Cleared: Biometric Security Screening',
          message: `Screening turnstile cleared. Proceed to Platform ${boardingInfo?.assigned_platform || '02'}.`,
          desc: stepFreeRoute ? 'Step-Free elevator E-1 route active.' : 'Escalator 2A and elevator routes clear.'
        },
        3: {
          title: 'Checkpoint Cleared: High-Speed Platform Level',
          message: `Platform gate verified. Position at Coach Stopping Zone ${boardingInfo?.coach_stopping_zone || 'Zone A1'}.`,
          desc: `Automatic platform screen doors align with Car ${selectedCoachId}.`
        },
        4: {
          title: `Checkpoint Cleared: Car ${selectedCoachId} Vestibule Entrance`,
          message: `Vestibule cleared. Take reserved seat ${selectedSeat !== '--' ? selectedSeat : '2A'}.`,
          desc: 'Stow luggage in overhead racks. Settle before high-speed departure.'
        }
      };

      if (stepNotifs[stepToComplete]) {
        setNotifications(prev => [
          {
            notification_id: `NOTIF-STEP-${stepToComplete}-${Date.now()}`,
            category: 'BOARDING_CALL',
            accent_color: '#C2A24F',
            title: stepNotifs[stepToComplete].title,
            message: stepNotifs[stepToComplete].message,
            description: stepNotifs[stepToComplete].desc,
            metadata: { deep_link: '#station-nav', step: nextStep },
            timestamp: new Date().toISOString(),
            read: false,
          },
          ...prev,
        ]);
      }

      // Smooth scroll to StationNavigation so passenger sees their path dynamically updating!
      const navSection = document.getElementById('station-nav');
      if (navSection) {
        navSection.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      // Step 5 completed: Full Boarding Settlement -> Morphs into Journey Mode!
      setCurrentStepperStep(5);
      setStepSecondsRemaining(0);
      setJourneyPhase('IN_TRANSIT');
      setJourneyModeActive(true);
      setTransitMotion('CRUISING');
      setTransitStationIndex(0);
      setNextStationSeconds(20);

      try {
        await api.transitionPhase(bookingId, 'IN_TRANSIT');
      } catch (e) {
        console.warn('Transition notice:', e);
      }

      const completeMsg = language === 'hi'
        ? `सीट ${selectedSeat !== '--' ? selectedSeat : '2A'} पर बोर्डिंग पूर्ण। सभी 5 चेकपॉइंट स्वीकृत। बुलेट एक्सप्रेस में आपका स्वागत है। जर्नी मोड सक्रिय।`
        : language === 'gu'
          ? `સીટ ${selectedSeat !== '--' ? selectedSeat : '2A'} પર બોર્ડિંગ પૂર્ણ. બધા 5 ચેકપોઇન્ટ સ્વીકાર્ય. બુલેટ એક્સપ્રેસમાં સ્વાગત છે. જર્ની મોડ સક્રિય.`
          : `Boarding complete at Seat ${selectedSeat !== '--' ? selectedSeat : '2A'}. All 5 checkpoints cleared. Welcome aboard MAHSR Express 101. Journey Mode active.`;

      speakAnnouncement(completeMsg, language);

      setNotifications(prev => [
        {
          notification_id: `NOTIF-SEATED-${Date.now()}`,
          category: 'IN_TRANSIT',
          accent_color: '#D32F2F',
          title: `Boarding Complete • Welcome Aboard`,
          message: `Seated at ${selectedSeat !== '--' ? selectedSeat : '2A'}. Journey Mode Active.`,
          description: `All 5 station wayfinding checkpoints cleared. Cruising speed: 320 km/h towards ${corridorRoute[1]?.station_name || 'Thane'}.`,
          metadata: { deep_link: '#journey-mode' },
          timestamp: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);

      const journeySection = document.getElementById('journey-mode');
      if (journeySection) {
        journeySection.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [language, boardingInfo, stepFreeRoute, selectedCoachId, selectedSeat, bookingId, corridorRoute]);

  // Turnstile scanner shortcut (advances the current active checkpoint)
  const simulateTurnstileScan = useCallback(() => {
    scanCheckpoint(currentStepperStep);
  }, [scanCheckpoint, currentStepperStep]);

  // Gate Turnstile Tap-In with Cryptographic HMAC Signature Verification
  const verifyGateTurnstileTapIn = useCallback(async () => {
    const qr = activeTicket?.qr_text || activeBooking?.qr_payload || (activeBooking?.tickets?.[0]?.qr_text ?? '');
    if (qr && qr.includes('|')) {
      try {
        const res = await api.gateCheckIn(qr);
        setGateCheckInStatus('CHECKED_IN');
      } catch (err) {
        console.warn('Gate check-in API note:', err.message);
      }
    }
    // Advance wayfinding checkpoint
    scanCheckpoint(currentStepperStep);
  }, [activeTicket, activeBooking, scanCheckpoint, currentStepperStep]);

  // 9. AUTOMATIC REVERSE COUNTDOWN TIMER FOR STATION NAVIGATION (ENTRY TO SEAT)
  useEffect(() => {
    if (!isStepTimerActive || journeyPhase !== 'PRE_BOARDING' || currentStepperStep > 5) {
      return;
    }

    const timer = setInterval(() => {
      setStepSecondsRemaining(prev => {
        if (prev > 1) {
          return prev - 1;
        }

        // Countdown reached 0 -> Auto-advance to next checkpoint!
        if (currentStepperStep < 5) {
          scanCheckpoint(currentStepperStep);
          return STEP_DURATIONS[currentStepperStep + 1] || 15;
        } else if (currentStepperStep === 5) {
          scanCheckpoint(5);
          return 0;
        }
        return 0;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isStepTimerActive, journeyPhase, currentStepperStep, scanCheckpoint]);

  // 10. CORRIDOR SEQUENTIAL PROGRESSION SIMULATION (5s HALT & CRUISE AT 320 KM/H)
  useEffect(() => {
    if (!isTransitTimerActive || (journeyPhase !== 'IN_TRANSIT' && !journeyModeActive)) {
      return;
    }

    if (transitMotion === 'COMPLETED') {
      return;
    }

    const timer = setInterval(() => {
      if (transitMotion === 'CRUISING') {
        setNextStationSeconds(prev => {
          // Train Update: Top speed cruising milestone at 18s
          if (prev === 18) {
            const curr = corridorRoute[transitStationIndex]?.station_name || 'Station';
            const nxt = corridorRoute[transitStationIndex + 1]?.station_name || 'Next Station';
            setNotifications(nPrev => [
              {
                notification_id: `NOTIF-SPEED-${Date.now()}`,
                category: 'IN_TRANSIT',
                accent_color: '#C2A24F',
                title: 'Train Update: Cruising Speed 320 km/h',
                message: `Bullet Express cruising at 320 km/h nominal. ATC cab signaling clear from ${curr} to ${nxt}.`,
                description: `Traction motor efficiency nominal. Scheduled arrival in 18s.`,
                metadata: { deep_link: '#journey-mode', speed_kmh: 320 },
                timestamp: new Date().toISOString(),
                read: false,
              },
              ...nPrev,
            ]);
          }

          // Train Update: Approaching next station at 10s
          if (prev === 10) {
            const nxt = corridorRoute[transitStationIndex + 1]?.station_name || 'Next Station';
            setNotifications(nPrev => [
              {
                notification_id: `NOTIF-APPROACH-${Date.now()}`,
                category: 'SCHEDULE_VARIANCE',
                accent_color: '#C2A24F',
                title: `Train Update: Approaching ${nxt}`,
                message: `Train decelerating from 320 km/h for scheduled halt in 10s. Platform screen doors open on left.`,
                description: `Prepare for 5-second passenger interchange halt at ${nxt}.`,
                metadata: { deep_link: '#journey-mode' },
                timestamp: new Date().toISOString(),
                read: false,
              },
              ...nPrev,
            ]);
            speakAnnouncement(`Attention passengers: Approaching ${nxt} in 10 seconds.`, language);
          }

          if (prev > 1) {
            return prev - 1;
          }

          // Cruising leg completed! We arrived at next station
          const reachedIdx = transitStationIndex + 1;
          const isFinal = reachedIdx >= corridorRoute.length - 1;
          const reachedStation = corridorRoute[reachedIdx] || corridorRoute[corridorRoute.length - 1];
          const stnName = reachedStation.station_name || reachedStation.name || 'Station';

          if (isFinal) {
            // Reached final destination!
            setTransitStationIndex(reachedIdx);
            setTransitMotion('COMPLETED');
            setJourneyPhase('ARRIVING');
            setCleanupSeconds(60); // START 60-SECOND NOTIFICATION AUTO-DELETION TIMER!

            const msg = language === 'hi'
              ? `अंतिम गंतव्य ${stnName} पर आगमन। आपकी यात्रा सफल रही। सभी यात्रा सूचनाएं 60 सेकंड में स्वतः समाप्त हो जाएंगी।`
              : language === 'gu'
                ? `અંતિમ ગંતવ્ય ${stnName} પર આગમન. યાત્રા સફળ રહી. બધી સૂચનાઓ 60 સેકન્ડમાં આપોઆપ દૂર થશે.`
                : `Arrived at final destination ${stnName}. Bullet train trip completed on schedule. All journey notifications will auto-delete in 60 seconds.`;

            playStationChime();
            speakAnnouncement(msg, language);

            setNotifications(nPrev => [
              {
                notification_id: `NOTIF-DEST-${Date.now()}`,
                category: 'ARRIVAL_ALERT',
                accent_color: '#C2A24F',
                title: `Destination Arrived: ${stnName}`,
                message: `Terminal station reached on schedule. Platform doors opening on the left side.`,
                description: `Step 09 arrival exit guidance active. All trip notifications will auto-delete in 60 seconds.`,
                metadata: { deep_link: '#journey-mode' },
                timestamp: new Date().toISOString(),
                read: false,
              },
              ...nPrev,
            ]);

            return 0;
          } else {
            // Intermediate station: strictly 5-second halt!
            setTransitStationIndex(reachedIdx);
            setTransitMotion('HALTED');
            setHaltSeconds(5);

            const nextNextStn = corridorRoute[reachedIdx + 1];
            const nextNextName = nextNextStn ? (nextNextStn.station_name || nextNextStn.name) : 'Next Station';

            const msg = language === 'hi'
              ? `स्टेशन ${stnName} पर आगमन। 5 सेकंड का स्टॉप। प्लेटफ़ॉर्म स्क्रीन दरवाजे खुल रहे हैं।`
              : language === 'gu'
                ? `સ્ટેશન ${stnName} પર આગમન. 5 સેકન્ડનો સ્ટોપ. પ્લેટફોર્મ સ્ક્રીન દરવાજા ખુલી રહ્યા છે.`
                : `Arrived at ${stnName}. 5-second passenger interchange halt. Platform screen doors open.`;

            playStationChime();
            speakAnnouncement(msg, language);

            setNotifications(nPrev => [
              {
                notification_id: `NOTIF-HALT-${Date.now()}`,
                category: 'SCHEDULE_VARIANCE',
                accent_color: '#C2A24F',
                title: `Scheduled Halt: ${stnName}`,
                message: `Platform Screen Doors Open. 5-second passenger interchange halt.`,
                description: `Next leg departing in 5s towards ${nextNextName}. Cruising speed: 320 km/h.`,
                metadata: { deep_link: '#journey-mode' },
                timestamp: new Date().toISOString(),
                read: false,
              },
              ...nPrev,
            ]);

            return 0;
          }
        });
      } else if (transitMotion === 'HALTED') {
        setHaltSeconds(prev => {
          if (prev > 1) {
            return prev - 1;
          }

          // 5-second halt is finished! Doors close, resume cruising towards next station!
          setTransitMotion('CRUISING');
          setNextStationSeconds(20);

          const currentStn = corridorRoute[transitStationIndex];
          const currName = currentStn?.station_name || currentStn?.name || 'Station';
          const nextStn = corridorRoute[transitStationIndex + 1];
          const nextName = nextStn ? (nextStn.station_name || nextStn.name) : 'Next Station';

          const msg = language === 'hi'
            ? `स्टेशन ${currName} से प्रस्थान। 320 किमी/घंटा की गति से अगला स्टेशन ${nextName}।`
            : language === 'gu'
              ? `સ્ટેશન ${currName} થી પ્રસ્થાન. 320 કિમી/કલાકની ગતિથી આગલું સ્ટેશન ${nextName}.`
              : `Departed ${currName}. Cruising at 320 km/h towards ${nextName}.`;

          playStationChime();
          speakAnnouncement(msg, language);

          setNotifications(nPrev => [
            {
              notification_id: `NOTIF-DEP-${Date.now()}`,
              category: 'IN_TRANSIT',
              accent_color: '#D32F2F',
              title: `Departed ${currName}`,
              message: `Next Station: ${nextName} in 20s. Cruising at 320 km/h.`,
              description: `Platform screen doors locked. Interlocking signaling clear.`,
              metadata: { deep_link: '#journey-mode' },
              timestamp: new Date().toISOString(),
              read: false,
            },
            ...nPrev,
          ]);

          return 0;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isTransitTimerActive, journeyPhase, journeyModeActive, transitMotion, transitStationIndex, corridorRoute, language]);

  // 11. 60-SECOND NOTIFICATION AUTO-CLEANUP TIMER AFTER JOURNEY COMPLETE
  useEffect(() => {
    if (cleanupSeconds === null || cleanupSeconds <= 0) return;

    const timer = setInterval(() => {
      setCleanupSeconds(prev => {
        if (prev === null) return null;
        if (prev > 1) {
          return prev - 1;
        }

        // 60 seconds finished! Auto-clear all journey notifications!
        setNotifications([
          {
            notification_id: `NOTIF-CLEARED-${Date.now()}`,
            category: 'DEPARTURE_REMINDER',
            accent_color: '#AAAAAA',
            title: 'Trip Notifications Archived',
            message: 'All notifications for the completed journey have been auto-cleared.',
            description: 'Corridor buffer reset. Ready for your next high-speed journey along MAHSR.',
            metadata: { deep_link: '#planner' },
            timestamp: new Date().toISOString(),
            read: true,
          }
        ]);
        playStationChime();
        return null;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [cleanupSeconds]);

  // Dynamic live status derived from live telemetry + corridor progression
  const dynamicLiveStatus = React.useMemo(() => {
    const currName = currentTransitStation?.station_name || 'Mumbai (Bandra Kurla Complex)';
    const nextName = nextTransitStation?.station_name || 'Thane';
    const isHalted = transitMotion === 'HALTED';
    const isCompleted = transitMotion === 'COMPLETED';
    const speed = isHalted || isCompleted ? 0 : (journeyPhase === 'ARRIVING' ? 40 : 320);

    return {
      ...(liveStatus || {}),
      current_station_name: currName,
      next_station: isCompleted ? 'Terminal Destination' : nextName,
      next_station_seconds: nextStationSeconds,
      next_station_eta: isCompleted ? 'Arrived' : (isHalted ? `Halted (${haltSeconds}s)` : `${nextStationSeconds}s`),
      speed_kmh: speed,
      delay_minutes: liveStatus?.delay_minutes ?? 0,
      live_status: isCompleted ? 'Arrived' : (isHalted ? 'Halted (5s Door Open)' : 'On Time'),
      distance_to_next_km: isCompleted ? 0 : (isHalted ? 0 : Math.max(1, Math.round(nextStationSeconds * 1.6))),
      transit_motion: transitMotion,
      halt_seconds: haltSeconds,
      cleanup_seconds: cleanupSeconds,
    };
  }, [liveStatus, currentTransitStation, nextTransitStation, transitMotion, journeyPhase, nextStationSeconds, haltSeconds, cleanupSeconds]);

  // 12. Real-Time SSE Stream Integration with Auto-Speech PA
  useEffect(() => {
    const streamUrl = api.getEventSourceUrl(bookingId, activeTrain?.train_id);
    const es = new EventSource(streamUrl);
    eventSourceRef.current = es;

    es.addEventListener('CONNECTED', (e) => {
      setIsSSEConnected(true);
      console.log('✓ SSE Connected:', e.data);
    });

    es.addEventListener('PLATFORM_CHANGE', (e) => {
      try {
        const payload = JSON.parse(e.data).data;
        setPlatformOverrideAlert(payload);
        if (activeTrain) {
          loadBoardingInfo(activeTrain.train_id, selectedCoachId);
          loadNavigation(originCode, payload.new_platform);
        }

        // Synchronize notification feed with the platform change event!
        const platformNotif = {
          notification_id: `NOTIF-PLAT-${Date.now()}`,
          booking_id: bookingId,
          category: 'PLATFORM_REASSIGNMENT',
          accent_color: '#B71C1C',
          title: 'Platform Reassignment',
          message: `Platform changed from [ ${payload.old_platform} ] → [ ${payload.new_platform} ].`,
          description: 'Operational track dispatch has reassigned your service. Turnstile routing and accessible elevators have been updated.',
          metadata: {
            old_platform: payload.old_platform,
            new_platform: payload.new_platform,
            deep_link: '#platform-boarding',
            urgency: 'HIGH',
          },
          timestamp: new Date().toISOString(),
          read: false,
        };
        setNotifications(prev => [platformNotif, ...prev]);

        const announcementText = `Attention passengers: Platform has been changed to Platform ${payload.new_platform}. Station navigation updated.`;
        speakAnnouncement(announcementText, language);
      } catch (err) {
        console.error('Error handling SSE platform change:', err);
      }
    });

    es.addEventListener('TELEMETRY_UPDATE', (e) => {
      try {
        const payload = JSON.parse(e.data).data;
        if (typeof payload.current_station_index === 'number') {
          setTransitStationIndex(payload.current_station_index);
          setNextStationSeconds(20);
        }
        setLiveStatus(prev => ({
          ...prev,
          current_station_name: payload.current_station,
          current_station_index: payload.current_station_index ?? prev?.current_station_index ?? 0,
          speed_kmh: payload.speed_kmh,
          delay_minutes: payload.delay_minutes,
          live_status: payload.live_status,
          progress_percentage: payload.progress_percentage || prev?.progress_percentage || 0,
        }));

        if (payload.delay_minutes > 0) {
          setPredictiveDelay({
            status: 'PREDICTED_DRIFT',
            varianceMins: payload.delay_minutes,
            crowdSecurity: 'ELEVATED',
          });

          // Push synchronized variance notification
          const delayNotif = {
            notification_id: `NOTIF-TEL-${Date.now()}`,
            category: 'SCHEDULE_VARIANCE',
            accent_color: '#B71C1C',
            title: 'Schedule Variance Advisory',
            message: `Corridor variance: +${payload.delay_minutes} min delay detected.`,
            description: `Downstream station ETAs auto-adjusted. Speed: 320 km/h. Position: ${payload.current_station}.`,
            metadata: {
              deep_link: '#live-status',
              delay_minutes: payload.delay_minutes,
            },
            timestamp: new Date().toISOString(),
            read: false,
          };
          setNotifications(prev => {
            if (prev.some(n => n.category === 'SCHEDULE_VARIANCE' && n.metadata?.delay_minutes === payload.delay_minutes)) {
              return prev;
            }
            return [delayNotif, ...prev];
          });
        }
      } catch (err) {
        console.error('Error handling SSE telemetry update:', err);
      }
    });

    es.addEventListener('PHASE_CHANGE', (e) => {
      try {
        const payload = JSON.parse(e.data).data;
        setJourneyPhase(payload.journey_phase);
        if (payload.journey_phase === 'IN_TRANSIT') {
          setJourneyModeActive(true);
          const transitNotif = {
            notification_id: `NOTIF-TRANS-${Date.now()}`,
            booking_id: bookingId,
            category: 'IN_TRANSIT',
            accent_color: '#C2A24F',
            title: 'Boarding Complete & Departure',
            message: 'Train departed. Cruising at 320 km/h.',
            description: `Service ${activeTrain?.train_id || 'EX-101'} has departed on schedule. Minimalist Journey Mode active.`,
            metadata: {
              deep_link: '#journey-mode',
            },
            timestamp: new Date().toISOString(),
            read: false,
          };
          setNotifications(prev => [transitNotif, ...prev]);

          const msg = "Train is in transit at 320 kilometers per hour.";
          speakAnnouncement(msg, language);
        } else if (payload.journey_phase === 'ARRIVING') {
          const arrivalNotif = {
            notification_id: `NOTIF-ARR-${Date.now()}`,
            booking_id: bookingId,
            category: 'ARRIVAL_ALERT',
            accent_color: '#C2A24F',
            title: 'Destination Arrival Alert',
            message: 'Your destination is approaching.',
            description: 'Bullet train decelerating to 40 km/h. Platform doors will open on the left. Taxi bay Pillar 14 Lane 02.',
            metadata: {
              deep_link: '#journey-mode',
              exit_doors: 'Left',
            },
            timestamp: new Date().toISOString(),
            read: false,
          };
          setNotifications(prev => [arrivalNotif, ...prev]);

          const msg = "Your destination is approaching. Prepare for left-side platform doors.";
          speakAnnouncement(msg, language);
        }
      } catch (err) {
        console.error('Error handling SSE phase change:', err);
      }
    });

    es.addEventListener('NOTIFICATION', (e) => {
      try {
        const payload = JSON.parse(e.data).data;
        setNotifications(prev => [payload, ...prev]);

        if (payload.title?.includes('destination') || payload.message?.includes('destination') || payload.description?.includes('destination')) {
          setJourneyPhase('ARRIVING');
          const msg = "Your destination is approaching. Exit gate and taxi guidance active.";
          speakAnnouncement(msg, language);
        }
      } catch (err) {
        console.error('Error handling SSE notification:', err);
      }
    });

    es.onerror = () => {
      setIsSSEConnected(false);
    };

    return () => {
      es.close();
    };
  }, [bookingId, activeTrain, selectedCoachId, originCode, language, loadBoardingInfo, loadNavigation]);

  // Dynamic Notification Management (Mark as Read / Clear)
  const markNotificationAsRead = useCallback((notificationId) => {
    setNotifications(prev =>
      prev.map(n => n.notification_id === notificationId ? { ...n, read: true } : n)
    );
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  // On fresh system startup or refresh, notifications tray starts 100% clean
  useEffect(() => {
    setNotifications([]);
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const value = {
    // Multilingual
    language,
    setLanguage,
    t,

    // Corridor Search
    stations,
    originCode,
    setOriginCode,
    destCode,
    setDestCode,
    travelDate,
    setTravelDate,
    isSearching,
    searchCorridorTrains,
    swapStations: () => {
      const tmp = originCode;
      setOriginCode(destCode);
      setDestCode(tmp);
      searchCorridorTrains(destCode, tmp, travelDate);
    },

    // Train & Fares
    activeTrain,
    trainsList,
    fares,
    distanceKm,

    // Coaches & Seats
    coaches,
    selectedCoachId,
    selectedCoachNum,
    selectedCoachName,
    selectedSeat,
    selectSeat,
    switchCoach,
    seatMap,
    isLoadingSeatMap,
    loadCoachSeats,

    // Booking & Ticket (Two-Step Ticketing Supported)
    activeBooking,
    bookingId,
    hasConfirmedTicket,
    confirmReservation,
    pendingBooking,
    isOtpModalOpen,
    setIsOtpModalOpen,
    demoOtp,
    holdCountdownSeconds,
    activeTicket,
    gateCheckInStatus,
    initiateTwoStepBooking,
    confirmTwoStepBooking,
    verifyGateTurnstileTapIn,

    // Interconnected Station QR Checkpoints & Scanning
    currentStepperStep,
    setCurrentStepperStep,
    changeStepperStep,
    scanCheckpoint,
    simulateTurnstileScan,
    lastScannedCheckpoint,

    // Reverse Countdown Timers (Station Navigation: Entry to Seat)
    stepSecondsRemaining,
    setStepSecondsRemaining,
    isStepTimerActive,
    setIsStepTimerActive,
    toggleStepTimer: () => setIsStepTimerActive(prev => !prev),
    STEP_DURATIONS,

    // Corridor Sequential Progression Simulation (BKC -> THN -> VRR -> ... -> SBT)
    corridorRoute,
    currentTransitStation,
    nextTransitStation,
    transitStationIndex,
    transitMotion,
    nextStationSeconds,
    haltSeconds,
    cleanupSeconds,
    setCleanupSeconds,
    skipToNextStation: () => setNextStationSeconds(1),
    restartJourneySimulation: () => {
      setTransitStationIndex(0);
      setTransitMotion('CRUISING');
      setNextStationSeconds(20);
      setCleanupSeconds(null);
    },

    // Operations & Navigation
    liveStatus: dynamicLiveStatus,
    rawLiveStatus: liveStatus,
    boardingInfo,
    platformOverrideAlert,
    navigationData,
    facilitiesData,
    stepFreeRoute,
    setStepFreeRoute,
    toggleStepFreeRoute: () => setStepFreeRoute(prev => !prev),
    journeyPhase,
    setJourneyPhase,
    journeyModeActive,
    setJourneyModeActive,
    toggleJourneyMode: () => setJourneyModeActive(prev => !prev),

    // Predictive & Crowd
    predictiveDelay,
    setPredictiveDelay,

    // Notifications & Voice Assistant & Simulator
    notifications,
    setNotifications,
    clearNotifications: () => setNotifications([]),
    unreadNotificationsCount: notifications.filter(n => !n.read).length,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    isNotificationsDrawerOpen,
    setIsNotificationsDrawerOpen,
    toggleNotificationsDrawer: () => setIsNotificationsDrawerOpen(prev => !prev),
    isJudgeSimulatorOpen,
    setIsJudgeSimulatorOpen,
    toggleJudgeSimulator: () => setIsJudgeSimulatorOpen(prev => !prev),
    isVoiceAssistantOpen,
    setIsVoiceAssistantOpen,
    toggleVoiceAssistant: () => setIsVoiceAssistantOpen(prev => !prev),
    isSSEConnected,
    speakAnnouncement: (text) => speakAnnouncement(text, language),
    playStationChime,
  };

  return (
    <JourneyContext.Provider value={value}>
      {children}
    </JourneyContext.Provider>
  );
};

export const useJourney = () => {
  const context = useContext(JourneyContext);
  if (!context) {
    throw new Error('useJourney must be used within a JourneyProvider');
  }
  return context;
};
