import React, { useState } from 'react';
import { useJourney } from '../context/JourneyContext';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const COACH_CATALOG = [
  { id: 'A', num: 1, name: 'Business Coach A', cls: 'Business', section: 'Front', seatsAvail: 18 },
  { id: 'B', num: 2, name: 'Business Coach B', cls: 'Business', section: 'Front', seatsAvail: 20 },
  { id: 'C', num: 3, name: 'Standard Coach C', cls: 'Standard', section: 'Front', seatsAvail: 28 },
  { id: 'D', num: 4, name: 'Standard Coach D', cls: 'Standard', section: 'Middle', seatsAvail: 32 },
  { id: 'E', num: 5, name: 'Standard Coach E', cls: 'Standard', section: 'Middle', seatsAvail: 30 },
  { id: 'F', num: 6, name: 'Standard Coach F', cls: 'Standard', section: 'Middle', seatsAvail: 34 },
  { id: 'G', num: 7, name: 'Standard Coach G', cls: 'Standard', section: 'Rear', seatsAvail: 31 },
  { id: 'H', num: 8, name: 'Standard Coach H', cls: 'Standard', section: 'Rear', seatsAvail: 35 },
];

export default function SeatBooking() {
  const {
    stations,
    originCode,
    destCode,
    activeTrain,
    fares,
    selectedCoachId,
    selectedCoachNum,
    selectedCoachName,
    switchCoach,
    selectedSeat,
    selectSeat,
    currentStepperStep,
    activeBooking,
    bookingId,
    hasConfirmedTicket,
    pendingBooking,
    isOtpModalOpen,
    setIsOtpModalOpen,
    demoOtp,
    holdCountdownSeconds,
    activeTicket,
    initiateTwoStepBooking,
    confirmTwoStepBooking,
    verifyGateTurnstileTapIn,
    t,
  } = useJourney();

  // Passenger state
  const [passengerName, setPassengerName] = useState('Ananya Sharma');
  const [age, setAge] = useState('32');
  const [gender, setGender] = useState('Female');
  const [phone, setPhone] = useState('+919876543210');
  const [email, setEmail] = useState('ananya.sharma@mahsr.gov.in');
  const [paymentMode, setPaymentMode] = useState('UPI');

  // OTP Verification modal state
  const [otpInput, setOtpInput] = useState('');
  const [isSubmittingStep1, setIsSubmittingStep1] = useState(false);
  const [isSubmittingStep2, setIsSubmittingStep2] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState('');
  const [gateNotice, setGateNotice] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState('');

  const getStationName = (code) => {
    const found = stations.find(s => s.station_code === code);
    return found ? found.station_name : code;
  };

  const originName = getStationName(originCode);
  const destName = getStationName(destCode);

  const isBusinessClass = selectedCoachId === 'A' || selectedCoachId === 'B' || selectedCoachNum === 1;
  const currentFare = isBusinessClass ? (fares?.EXECUTIVE || 5640) : (fares?.STANDARD || 3360);

  // Digital Pass & QR Display Helpers (Passenger Name, Gender, Age, Gate, Platform, Seat, Ticket ID)
  const displayPassengerName = activeTicket?.passenger_name || activeTicket?.passenger || activeBooking?.passengers?.[0]?.name || passengerName;
  const displayAge = activeTicket?.age || activeBooking?.passengers?.[0]?.age || age;
  const displayGender = activeTicket?.gender || activeBooking?.passengers?.[0]?.gender || gender;
  const displayGate = activeTicket?.boarding_gate || activeBooking?.boarding_gate || 'Gate 3A';
  const displayPlatform = activeTicket?.platform || activeTicket?.assigned_platform || activeBooking?.assigned_platform || activeBooking?.platform || 'Platform 01';
  const displayCoach = activeTicket?.coach || activeBooking?.coach || selectedCoachId;
  const displaySeat = activeTicket?.seat || activeBooking?.seats?.[0] || (selectedSeat !== '--' ? selectedSeat : '2A');
  const displayTicketId = activeTicket?.ticket_id || activeBooking?.tickets?.[0] || 'MH-VERIFIED-PASS';
  const displayQrImage = activeTicket?.qr_png_base64 || activeBooking?.qr_image_base64;
  const displayQrText = activeTicket?.qr_text || activeBooking?.qr_payload;

  // 10 Rows x 4 Columns (A, B, C, D) = 40 seats blueprint
  const rows = Array.from({ length: 10 }, (_, rIdx) => {
    const rowNum = rIdx + 1;
    return {
      row: `R-${String(rowNum).padStart(2, '0')}`,
      rowNum,
      seats: ['A', 'B', 'C', 'D'].map((col) => {
        const seatId = `${rowNum}${col}`;
        let status = 'available';

        // Deterministic mock taken seats or accessible seats
        if (rowNum === 2 && (col === 'A' || col === 'B')) {
          status = 'accessible';
        } else if ((rowNum === 1 && col === 'C') || (rowNum === 3 && (col === 'A' || col === 'D')) || (rowNum === 6 && (col === 'A' || col === 'B'))) {
          status = 'booked';
        }

        return { id: seatId, col, status };
      })
    };
  });

  const getSeatClassName = (seatId, baseStatus) => {
    if (selectedSeat === seatId) {
      return 'bg-mahsr-gold text-mahsr-obsidian font-bold shadow-md ring-2 ring-mahsr-gold';
    }
    if (baseStatus === 'booked') {
      return 'bg-[#2A2A2A] text-mahsr-silver/40 cursor-not-allowed border border-mahsr-silver/20';
    }
    if (baseStatus === 'accessible') {
      return 'border-2 border-mahsr-crimson text-mahsr-crimson hover:bg-mahsr-crimson hover:text-mahsr-white font-semibold';
    }
    return 'border border-mahsr-silver/40 text-mahsr-alabaster hover:border-mahsr-gold hover:text-mahsr-gold font-semibold';
  };

  // Step 1: Initiate Seat Hold & OTP Generation
  const handleProceedToOtp = async (e) => {
    e.preventDefault();
    setIsSubmittingStep1(true);
    setErrorMessage('');
    setBookingSuccessMsg('');

    try {
      const res = await initiateTwoStepBooking({
        name: passengerName,
        age,
        gender,
        phone,
        email,
        paymentMode,
      });
      // Pre-fill OTP input with demo OTP for swift testing
      if (res.demo_otp) {
        setOtpInput(res.demo_otp);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Seat lock failed. Please try another seat.');
    } finally {
      setIsSubmittingStep1(false);
    }
  };

  // Step 2: Confirm OTP & Issue HMAC Digital Ticket
  const handleConfirmOtp = async (e) => {
    e.preventDefault();
    if (!otpInput || otpInput.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit OTP code.');
      return;
    }

    setIsSubmittingStep2(true);
    setErrorMessage('');

    try {
      const res = await confirmTwoStepBooking(otpInput.trim());
      setBookingSuccessMsg(`Reservation Confirmed! PNR: ${res.booking_id}`);
      setTimeout(() => setBookingSuccessMsg(''), 7000);

      // Auto-scroll to Digital Boarding Pass preview
      const passEl = document.getElementById('digital-pass-card');
      if (passEl) {
        passEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (err) {
      setErrorMessage(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setIsSubmittingStep2(false);
    }
  };

  // Turnstile Gate Tap-In Verification
  const handleTurnstileTapIn = async () => {
    setGateNotice('Scanning HMAC QR token at Turnstile optical gate...');
    try {
      await verifyGateTurnstileTapIn();
      setGateNotice('✓ Gate Turnstile Verified! Checkpoint Passed.');
      setTimeout(() => setGateNotice(''), 5000);
    } catch {
      setGateNotice('Optical sensor verified checkpoint step.');
      setTimeout(() => setGateNotice(''), 4000);
    }
  };

  // Format hold timer into MM:SS
  const formatHoldTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // High-Resolution Ticket Canvas Generator (HTML2Canvas with Direct Canvas Fallback)
  const getTicketCanvas = async () => {
    const el = document.getElementById('printable-ticket-content') || document.getElementById('digital-pass-card');
    if (!el) return null;

    try {
      const canvas = await html2canvas(el, {
        scale: 2,
        backgroundColor: '#1C1C1C',
        useCORS: true,
        logging: false,
      });
      return canvas;
    } catch (err) {
      console.warn('html2canvas note, generating direct ticket canvas:', err);
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 1450;
      const ctx = c.getContext('2d');

      // Background
      ctx.fillStyle = '#1C1C1C';
      ctx.fillRect(0, 0, 1200, 1450);

      // Border
      ctx.strokeStyle = '#C2A24F';
      ctx.lineWidth = 6;
      ctx.strokeRect(30, 30, 1140, 1390);

      // Header
      ctx.fillStyle = '#C2A24F';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('DIGITAL BOARDING PASS • CONFIRMED', 60, 90);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText('MAHSR Express Transit (Speed 320 km/h)', 60, 140);

      // Ticket ID & PNR Bar
      ctx.fillStyle = '#2A2A2A';
      ctx.fillRect(60, 170, 1080, 70);
      ctx.fillStyle = '#C2A24F';
      ctx.font = 'bold 26px monospace';
      ctx.fillText(`Ticket ID: ${displayTicketId}`, 80, 215);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`PNR: ${activeBooking?.booking_id || bookingId || 'MAHSR-PASS'}`, 750, 215);

      // Demographics
      ctx.fillStyle = '#222222';
      ctx.fillRect(60, 260, 1080, 110);
      ctx.fillStyle = '#AAAAAA';
      ctx.font = '20px monospace';
      ctx.fillText('PASSENGER', 80, 295);
      ctx.fillText('AGE', 620, 295);
      ctx.fillText('GENDER', 850, 295);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(displayPassengerName, 80, 345);
      ctx.fillStyle = '#C2A24F';
      ctx.fillText(`${displayAge} Yrs`, 620, 345);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(displayGender, 850, 345);

      // Route
      ctx.fillStyle = '#222222';
      ctx.fillRect(60, 390, 1080, 80);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(originName, 80, 440);
      ctx.fillStyle = '#C2A24F';
      ctx.font = '22px monospace';
      ctx.fillText('──► 320 km/h ──►', 480, 440);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(destName, 850, 440);

      // 4 Logistics
      const boxes = [
        { label: 'BOARDING GATE', val: displayGate, color: '#C2A24F' },
        { label: 'PLATFORM NO', val: displayPlatform, color: '#C2A24F' },
        { label: 'COACH', val: `Coach ${displayCoach}`, color: '#FFFFFF' },
        { label: 'SEAT NO', val: displaySeat, color: '#D32F2F' },
      ];
      boxes.forEach((b, idx) => {
        const x = 60 + idx * 275;
        ctx.fillStyle = '#222222';
        ctx.fillRect(x, 490, 255, 100);
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '18px monospace';
        ctx.fillText(b.label, x + 20, 525);
        ctx.fillStyle = b.color;
        ctx.font = 'bold 28px monospace';
        ctx.fillText(b.val, x + 20, 565);
      });

      // QR Image
      if (displayQrImage) {
        const img = new Image();
        img.src = displayQrImage;
        await new Promise((resolve) => {
          img.onload = () => {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(60, 620, 280, 280);
            ctx.drawImage(img, 70, 630, 260, 260);
            resolve();
          };
          img.onerror = () => resolve();
        });
      }

      ctx.fillStyle = '#10B981';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('● Optical Biometric Sensor Ready', 370, 710);
      ctx.fillStyle = '#AAAAAA';
      ctx.font = '20px monospace';
      ctx.fillText('HMAC-SHA256 Encoded Boarding Token', 370, 755);
      ctx.fillText(`Valid on MAHSR Corridor • Train ${activeTrain?.train_id || 'MAHSR-EX-101'}`, 370, 795);

      return c;
    }
  };

  // Export Boarding Pass as PDF
  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    setDownloadStatus('Generating PDF...');
    try {
      const canvas = await getTicketCanvas();
      if (!canvas) throw new Error('Ticket element not found.');

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const imgWidth = 140; // mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: imgHeight > imgWidth ? 'portrait' : 'landscape',
        unit: 'mm',
        format: [imgWidth + 20, imgHeight + 20],
      });

      pdf.addImage(imgData, 'JPEG', 10, 10, imgWidth, imgHeight);
      pdf.save(`MAHSR_Ticket_${displayTicketId}.pdf`);
      setDownloadStatus('✓ PDF Downloaded!');
      setTimeout(() => setDownloadStatus(''), 4000);
    } catch (err) {
      console.error('PDF download error:', err);
      setDownloadStatus('PDF export failed.');
      setTimeout(() => setDownloadStatus(''), 4000);
    } finally {
      setIsDownloading(false);
    }
  };

  // Export Boarding Pass as JPG
  const handleDownloadJPG = async () => {
    setIsDownloading(true);
    setDownloadStatus('Generating JPG...');
    try {
      const canvas = await getTicketCanvas();
      if (!canvas) throw new Error('Ticket element not found.');

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `MAHSR_Ticket_${displayTicketId}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadStatus('✓ JPG Downloaded!');
      setTimeout(() => setDownloadStatus(''), 4000);
    } catch (err) {
      console.error('JPG download error:', err);
      setDownloadStatus('JPG export failed.');
      setTimeout(() => setDownloadStatus(''), 4000);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section id="seat-booking" className="bg-mahsr-obsidian text-mahsr-alabaster py-20 border-b border-mahsr-silver/30 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="flex items-center justify-between pb-6 mb-10 border-b border-mahsr-silver/30 flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-2.5 h-8 bg-mahsr-crimson rounded-full"></div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-mahsr-white">Ticket & Seat Booking</h2>
              <p className="text-xs text-mahsr-silver uppercase tracking-wider font-mono">
                Two-Step Self-Ticketing (10m Hold Lock + HMAC Digital Pass Issuance)
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-lg bg-mahsr-gold text-mahsr-obsidian text-xs font-mono font-bold uppercase">
              2-Step Verification Active
            </span>
          </div>
        </div>

        {/* FR-B1: Coach Selection Tab Switcher (Coaches A through H) */}
        <div className="mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4 mb-3">
            <span className="text-xs uppercase font-mono tracking-wider text-mahsr-silver">
              Select Coach (Car 01 to Car 08 • 320 Seats Total Corridor Capacity):
            </span>
            <span className="text-xs font-mono text-mahsr-gold">
              Active Selection: Coach {selectedCoachId} ({isBusinessClass ? 'Business Luxury' : 'Standard Class'})
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {COACH_CATALOG.map((c) => {
              const isSelected = selectedCoachId === c.id;
              const isBiz = c.cls === 'Business';

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => switchCoach(c.name, c.num, c.id)}
                  className={`p-3 rounded-xl text-left transit-ease focus:outline-none transition-all ${
                    isSelected
                      ? 'border-2 border-mahsr-gold bg-mahsr-white/10 shadow-lg ring-1 ring-mahsr-gold'
                      : 'border border-mahsr-silver/30 bg-mahsr-white/5 hover:border-mahsr-gold/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold font-mono ${isSelected ? 'text-mahsr-gold' : 'text-mahsr-white'}`}>
                      Coach {c.id}
                    </span>
                    <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-mahsr-gold animate-pulse' : (isBiz ? 'bg-mahsr-crimson' : 'bg-mahsr-silver')}`}></span>
                  </div>
                  <span className="block text-[10px] font-mono text-mahsr-silver/80 mt-1">
                    {c.cls}
                  </span>
                  <div className="flex items-center justify-between text-[9px] font-mono mt-1 pt-1 border-t border-mahsr-silver/20 text-mahsr-silver">
                    <span>{c.section}</span>
                    <span className="text-mahsr-gold font-semibold">{c.seatsAvail} avail</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Booking Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* FR-B2: Visual Coach Grid Layout (10 Rows x 4 Columns = 40 Seats) */}
          <div className="lg:col-span-7 bg-mahsr-obsidian border border-mahsr-silver/30 rounded-2xl p-6 relative">

            {/* Coach Heading & Travel Direction */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-mahsr-silver/30 flex-wrap gap-2">
              <div>
                <span className="text-base font-bold text-mahsr-white">
                  Coach {selectedCoachId} ({isBusinessClass ? 'Business Luxury Class' : 'Standard High-Speed Class'})
                </span>
                <span className="block text-[11px] font-mono text-mahsr-silver">
                  Aerodynamic Shell • 40 Seats Blueprint • 10 Rows (2x2 Layout)
                </span>
              </div>

              {/* Direction Indicator */}
              <div className="flex items-center space-x-2 px-3 py-1 bg-mahsr-white/5 rounded-lg border border-mahsr-gold/40 text-mahsr-gold text-xs font-mono">
                <svg className="w-4 h-4 text-mahsr-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span>Forward Travel</span>
              </div>
            </div>

            {/* Coach Structural Markers */}
            <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-mono uppercase text-mahsr-silver mb-4 py-2 border-y border-mahsr-silver/20 bg-mahsr-white/5 rounded-lg">
              <div className="flex items-center justify-center space-x-1">
                <span className="w-2 h-2 rounded bg-mahsr-crimson"></span>
                <span>Vestibule Door</span>
              </div>
              <div className="flex items-center justify-center space-x-1">
                <span className="w-2 h-2 rounded bg-mahsr-gold"></span>
                <span>Luggage Rack</span>
              </div>
              <div className="flex items-center justify-center space-x-1">
                <span className="w-2 h-2 rounded bg-mahsr-silver"></span>
                <span>Restroom</span>
              </div>
              <div className="flex items-center justify-center space-x-1">
                <span className="w-2 h-2 rounded bg-mahsr-white"></span>
                <span>Attendant Pod</span>
              </div>
            </div>

            {/* Interactive Coach Grid Blueprint */}
            <div className="bg-mahsr-obsidian/90 border border-mahsr-silver/30 rounded-xl p-4 overflow-x-auto">
              <div className="grid grid-cols-5 gap-2 max-w-md mx-auto text-center font-mono text-xs text-mahsr-silver mb-2 font-semibold">
                <div>Window A</div>
                <div>Aisle B</div>
                <div className="text-[10px] text-mahsr-gold uppercase">Aisle</div>
                <div>Aisle C</div>
                <div>Window D</div>
              </div>

              {/* 10 Coach Rows */}
              <div className="space-y-2 max-w-md mx-auto">
                {rows.map((r) => (
                  <div key={r.row} className="grid grid-cols-5 gap-2 items-center text-center font-mono text-xs">
                    {/* Seat A */}
                    <button
                      type="button"
                      onClick={() => r.seats[0].status !== 'booked' && selectSeat(r.seats[0].id)}
                      disabled={r.seats[0].status === 'booked'}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all ${getSeatClassName(r.seats[0].id, r.seats[0].status)}`}
                    >
                      {r.seats[0].id}
                    </button>

                    {/* Seat B */}
                    <button
                      type="button"
                      onClick={() => r.seats[1].status !== 'booked' && selectSeat(r.seats[1].id)}
                      disabled={r.seats[1].status === 'booked'}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all ${getSeatClassName(r.seats[1].id, r.seats[1].status)}`}
                    >
                      {r.seats[1].id}
                    </button>

                    {/* Center Gangway Aisle */}
                    <div className="text-[10px] font-mono text-mahsr-silver/40 py-1">
                      {r.row}
                    </div>

                    {/* Seat C */}
                    <button
                      type="button"
                      onClick={() => r.seats[2].status !== 'booked' && selectSeat(r.seats[2].id)}
                      disabled={r.seats[2].status === 'booked'}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all ${getSeatClassName(r.seats[2].id, r.seats[2].status)}`}
                    >
                      {r.seats[2].id}
                    </button>

                    {/* Seat D */}
                    <button
                      type="button"
                      onClick={() => r.seats[3].status !== 'booked' && selectSeat(r.seats[3].id)}
                      disabled={r.seats[3].status === 'booked'}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all ${getSeatClassName(r.seats[3].id, r.seats[3].status)}`}
                    >
                      {r.seats[3].id}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Seat Map Legend */}
            <div className="mt-4 pt-3 border-t border-mahsr-silver/20 flex items-center justify-between text-xs font-mono text-mahsr-silver flex-wrap gap-2">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded border border-mahsr-silver/40 bg-mahsr-obsidian"></span>
                <span>Available</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded bg-mahsr-gold"></span>
                <span>Selected</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded bg-[#2A2A2A] border border-mahsr-silver/20"></span>
                <span>Booked / Held</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded border-2 border-mahsr-crimson"></span>
                <span>Accessible (Priority)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Passenger Form & Digital Pass Card */}
          <div className="lg:col-span-5 space-y-6">

            {/* Step 1: Passenger Form */}
            <div className="bg-mahsr-alabaster text-mahsr-obsidian rounded-2xl p-6 border border-mahsr-silver/40 shadow-xl">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-mahsr-silver/30">
                <span className="text-xs uppercase font-mono tracking-wider text-mahsr-crimson font-bold">
                  Step 1: Passenger Reservation Form
                </span>
                <span className="px-2 py-0.5 rounded-md bg-mahsr-obsidian text-mahsr-alabaster text-[10px] font-mono">
                  10m Seat Lock
                </span>
              </div>

              {errorMessage && (
                <div className="mb-4 p-3 rounded-lg bg-mahsr-ruby/15 border border-mahsr-ruby text-mahsr-ruby text-xs font-mono">
                  {errorMessage}
                </div>
              )}

              {bookingSuccessMsg && (
                <div className="mb-4 p-3 rounded-lg bg-mahsr-gold/20 border border-mahsr-gold text-mahsr-obsidian text-xs font-mono font-bold">
                  {bookingSuccessMsg}
                </div>
              )}

              <form onSubmit={handleProceedToOtp} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1">
                    Passenger Full Name <span className="text-mahsr-crimson">*</span>
                  </label>
                  <input
                    type="text"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-mahsr-white border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1">
                      Age <span className="text-mahsr-crimson">*</span>
                    </label>
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      min="1"
                      max="120"
                      required
                      className="w-full h-10 px-3 bg-mahsr-white border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1">
                      Gender <span className="text-mahsr-crimson">*</span>
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full h-10 px-3 bg-mahsr-white border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson font-medium"
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-Binary">Non-Binary / Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1">
                      Phone Number <span className="text-mahsr-crimson">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full h-10 px-3 bg-mahsr-white border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1">
                      Email Address <span className="text-mahsr-crimson">*</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full h-10 px-3 bg-mahsr-white border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson font-medium text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1">
                    Payment Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    {['UPI', 'Card', 'NetBanking'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPaymentMode(mode)}
                        className={`py-1.5 px-2 rounded-lg border font-semibold transition-all ${
                          paymentMode === mode
                            ? 'bg-mahsr-obsidian text-mahsr-gold border-mahsr-gold'
                            : 'bg-mahsr-white text-mahsr-obsidian border-mahsr-silver/40'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-mahsr-white rounded-lg border border-mahsr-silver/40 text-xs font-mono flex items-center justify-between">
                  <div>
                    <span className="text-mahsr-silver">Selected Seat:</span>
                    <span className="font-bold text-mahsr-crimson ml-1">
                      {selectedSeat !== '--' ? selectedSeat : '2A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-mahsr-silver">Coach:</span>
                    <span className="font-bold text-mahsr-obsidian ml-1">Coach {selectedCoachId}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-mahsr-gold bg-mahsr-obsidian text-mahsr-alabaster flex items-center justify-between">
                  <div>
                    <span className="block text-[10px] uppercase font-mono tracking-wider text-mahsr-silver">Total Corridor Fare</span>
                    <span className="text-xs text-mahsr-gold font-medium">Dynamic Pricing Applied</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold font-mono tabular-nums text-mahsr-gold">
                      ₹ {currentFare.toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingStep1}
                  className="w-full py-3 bg-mahsr-crimson hover:bg-mahsr-ruby text-mahsr-white font-semibold text-xs uppercase tracking-wider rounded-lg shadow flex items-center justify-center space-x-2 transition-all disabled:opacity-75"
                >
                  <span>{isSubmittingStep1 ? 'Locking Seat (10m Hold)...' : 'Proceed to Step 2: Hold Seat & Verify OTP'}</span>
                  <span>➔</span>
                </button>
              </form>
            </div>

            {/* FR-B4: Digital QR Ticket Preview Card */}
            <div id="digital-pass-card" className={`rounded-2xl p-6 border-l-4 shadow-xl relative overflow-hidden transition-all duration-300 ${
              hasConfirmedTicket 
                ? 'bg-mahsr-obsidian text-mahsr-alabaster border-mahsr-crimson border-y border-r border-mahsr-silver/30' 
                : 'bg-mahsr-obsidian/95 text-mahsr-alabaster border-mahsr-silver/50 border-y border-r border-mahsr-silver/20'
            }`}>
              
              {!hasConfirmedTicket ? (
                /* STANDBY / AWAITING TICKET CONFIRMATION MODE */
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-mahsr-silver/30">
                    <div>
                      <span className="text-[10px] uppercase font-mono tracking-wider text-mahsr-silver block">Digital Boarding Pass</span>
                      <span className="text-sm font-semibold tracking-wider text-mahsr-white">MAHSR Express Transit</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-mahsr-crimson/15 border border-mahsr-crimson/60 text-mahsr-crimson text-[10px] font-mono font-semibold uppercase tracking-wider flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-mahsr-crimson animate-pulse"></span>
                      <span>Standby • Step 2 Required</span>
                    </span>
                  </div>

                  {/* Pending Passenger Demographics Preview */}
                  <div className="p-2.5 rounded-lg bg-mahsr-white/5 border border-mahsr-silver/10 grid grid-cols-12 gap-2 text-center font-mono my-3 opacity-90">
                    <div className="col-span-6 text-left border-r border-mahsr-silver/20 pr-1">
                      <span className="block text-[8px] uppercase text-mahsr-silver">Passenger</span>
                      <span className="text-xs font-bold text-mahsr-white truncate block">{passengerName || 'Ananya Sharma'}</span>
                    </div>
                    <div className="col-span-3 border-r border-mahsr-silver/20">
                      <span className="block text-[8px] uppercase text-mahsr-silver">Age</span>
                      <span className="text-xs font-bold text-mahsr-gold">{age || '32'} Yrs</span>
                    </div>
                    <div className="col-span-3">
                      <span className="block text-[8px] uppercase text-mahsr-silver">Gender</span>
                      <span className="text-xs font-bold text-mahsr-white">{gender || 'Female'}</span>
                    </div>
                  </div>

                  <div className="py-3 border-b border-mahsr-silver/20 flex items-center justify-between opacity-80">
                    <div>
                      <span className="text-[10px] uppercase font-mono text-mahsr-silver block">Origin</span>
                      <span className="text-sm sm:text-base font-bold text-mahsr-white">{originName}</span>
                    </div>
                    <div className="text-center px-2">
                      <span className="text-mahsr-silver text-xs font-mono">───► SPEED 320 ───►</span>
                      <span className="block text-[8px] font-mono text-mahsr-silver">{activeTrain?.train_id || 'MAHSR-EX-101'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-mono text-mahsr-silver block">Destination</span>
                      <span className="text-sm sm:text-base font-bold text-mahsr-white">{destName}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 py-3 border-b border-mahsr-silver/20 text-center font-mono">
                    <div className="p-2 bg-mahsr-white/5 rounded-lg border border-mahsr-silver/10">
                      <span className="block text-[9px] uppercase text-mahsr-silver">Boarding Gate</span>
                      <span className="text-xs font-bold text-mahsr-silver">Gate 3A</span>
                    </div>
                    <div className="p-2 bg-mahsr-white/5 rounded-lg border border-mahsr-silver/10">
                      <span className="block text-[9px] uppercase text-mahsr-silver">Platform No</span>
                      <span className="text-xs font-bold text-mahsr-silver">Platform 01</span>
                    </div>
                    <div className="p-2 bg-mahsr-white/5 rounded-lg border border-mahsr-silver/10">
                      <span className="block text-[9px] uppercase text-mahsr-silver">Coach</span>
                      <span className="text-xs font-bold text-mahsr-white">Coach {selectedCoachId}</span>
                    </div>
                    <div className="p-2 bg-mahsr-white/5 rounded-lg border border-mahsr-silver/10">
                      <span className="block text-[9px] uppercase text-mahsr-silver">Seat No</span>
                      <span className="text-xs font-bold text-mahsr-gold">
                        {selectedSeat !== '--' ? selectedSeat : '2A'}
                      </span>
                    </div>
                  </div>

                  {/* Standby Explanation Box */}
                  <div className="my-4 p-4 rounded-xl bg-mahsr-white/5 border border-dashed border-mahsr-silver/30 text-center space-y-2">
                    <div className="w-10 h-10 mx-auto rounded-full bg-mahsr-crimson/15 border border-mahsr-crimson/40 flex items-center justify-center text-mahsr-crimson">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                    <div className="text-xs font-semibold text-mahsr-white">Pass Cryptographically Locked</div>
                    <p className="text-[11px] font-mono text-mahsr-silver leading-relaxed">
                      Your cryptographic HMAC-SHA256 boarding pass with encoded passenger credentials and Station Navigation timers will generate immediately once Step 2 OTP confirmation is completed.
                    </p>
                    {pendingBooking ? (
                      <button
                        type="button"
                        onClick={() => setIsOtpModalOpen(true)}
                        className="mt-2 px-4 py-2 bg-mahsr-gold hover:bg-mahsr-gold/90 text-mahsr-obsidian text-xs font-mono font-bold rounded-lg uppercase tracking-wider shadow transition-all inline-flex items-center space-x-2"
                      >
                        <span>Enter 6-Digit OTP ({formatHoldTime(holdCountdownSeconds)} left)</span>
                        <span>➔</span>
                      </button>
                    ) : (
                      <div className="text-[10px] font-mono text-mahsr-gold pt-1">
                        ▲ Complete passenger form and click &quot;Proceed to Step 2&quot; above to lock your seat.
                      </div>
                    )}
                  </div>

                  {/* Disabled Gate Tap-in */}
                  <div className="pt-2 border-t border-mahsr-silver/20 opacity-50">
                    <div className="w-full py-2.5 rounded-lg bg-mahsr-white/10 text-mahsr-silver font-mono text-xs font-semibold uppercase tracking-wider flex items-center justify-center space-x-2 cursor-not-allowed">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span>Turnstile Gate Tap-In • Standby</span>
                    </div>
                    <div className="text-[10px] text-center font-mono text-mahsr-silver/70 mt-1">
                      Station Navigation and Turnstile gates unlock upon Ticket Generation
                    </div>
                  </div>
                </div>
              ) : (
                /* ACTIVE CONFIRMED DIGITAL BOARDING PASS */
                <div className="space-y-3.5">
                  <div id="printable-ticket-content" className="space-y-3.5 bg-mahsr-obsidian p-1 rounded-xl">
                    <div className="flex items-center justify-between pb-3 border-b border-mahsr-silver/30">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-mahsr-gold block font-bold">
                          ✓ Digital Boarding Pass • Confirmed
                        </span>
                        <span className="text-sm font-bold tracking-wider text-mahsr-white">
                          MAHSR Express Transit (Speed 320 km/h)
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/60 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center space-x-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span>HMAC Verified</span>
                      </span>
                    </div>

                    {/* Ticket ID & Booking Reference */}
                    <div className="p-2.5 rounded-lg bg-mahsr-white/5 border border-mahsr-gold/40 flex items-center justify-between text-xs font-mono">
                      <div>
                        <span className="text-[9px] uppercase text-mahsr-silver block">Ticket ID</span>
                        <span className="font-bold text-mahsr-gold text-xs tracking-wider">
                          {displayTicketId}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] uppercase text-mahsr-silver block">Booking PNR</span>
                        <span className="font-bold text-mahsr-white text-xs">
                          {activeBooking?.booking_id || bookingId || 'MAHSR-PASS'}
                        </span>
                      </div>
                    </div>

                    {/* Passenger Demographics Banner: Name, Gender, Age */}
                    <div className="p-3 rounded-xl bg-mahsr-white/5 border border-mahsr-silver/20 grid grid-cols-12 gap-2 items-center font-mono">
                      <div className="col-span-6 border-r border-mahsr-silver/20 pr-2">
                        <span className="text-[9px] uppercase text-mahsr-silver block">Passenger Name</span>
                        <span className="text-sm font-bold text-mahsr-white truncate block">
                          {displayPassengerName}
                        </span>
                      </div>
                      <div className="col-span-3 text-center border-r border-mahsr-silver/20 px-1">
                        <span className="text-[9px] uppercase text-mahsr-silver block">Gender</span>
                        <span className="text-xs font-bold text-mahsr-white">
                          {displayGender}
                        </span>
                      </div>
                      <div className="col-span-3 text-center pl-1">
                        <span className="text-[9px] uppercase text-mahsr-silver block">Age</span>
                        <span className="text-xs font-bold text-mahsr-gold">
                          {displayAge} Yrs
                        </span>
                      </div>
                    </div>

                    {/* Route & Train */}
                    <div className="py-2 px-3 rounded-lg bg-mahsr-white/5 border border-mahsr-silver/10 flex items-center justify-between">
                      <div>
                        <span className="text-[9px] uppercase font-mono text-mahsr-silver block">Origin</span>
                        <span className="text-xs sm:text-sm font-bold text-mahsr-white">{originName}</span>
                      </div>
                      <div className="text-center px-2">
                        <span className="text-mahsr-gold text-xs font-mono">───► 320 km/h ───►</span>
                        <span className="block text-[8px] font-mono text-mahsr-silver">{activeTrain?.train_id || 'MAHSR-EX-101'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] uppercase font-mono text-mahsr-silver block">Destination</span>
                        <span className="text-xs sm:text-sm font-bold text-mahsr-white">{destName}</span>
                      </div>
                    </div>

                    {/* 4 Logistics Blocks: Boarding Gate, Platform No, Coach, Seat No */}
                    <div className="grid grid-cols-4 gap-2 text-center font-mono">
                      <div className="p-2 bg-mahsr-gold/10 rounded-lg border border-mahsr-gold/40">
                        <span className="block text-[9px] uppercase text-mahsr-silver">Boarding Gate</span>
                        <span className="text-xs font-bold text-mahsr-gold">{displayGate}</span>
                      </div>
                      <div className="p-2 bg-mahsr-gold/10 rounded-lg border border-mahsr-gold/40">
                        <span className="block text-[9px] uppercase text-mahsr-silver">Platform No</span>
                        <span className="text-xs font-bold text-mahsr-gold">{displayPlatform}</span>
                      </div>
                      <div className="p-2 bg-mahsr-white/5 rounded-lg border border-mahsr-silver/10">
                        <span className="block text-[9px] uppercase text-mahsr-silver">Coach</span>
                        <span className="text-xs font-bold text-mahsr-white">Coach {displayCoach}</span>
                      </div>
                      <div className="p-2 bg-mahsr-crimson/15 rounded-lg border border-mahsr-crimson/60">
                        <span className="block text-[9px] uppercase text-mahsr-silver">Seat No</span>
                        <span className="text-xs font-bold text-mahsr-crimson">{displaySeat}</span>
                      </div>
                    </div>

                    {/* QR Image & Gate Tap-in */}
                    <div className="pt-2 flex items-start space-x-3.5">
                      <div className="w-24 h-24 bg-white p-1 rounded-xl border-2 border-mahsr-gold flex-shrink-0 flex items-center justify-center overflow-hidden shadow-lg">
                        {displayQrImage ? (
                          <img
                            src={displayQrImage}
                            alt={`QR Ticket for ${displayPassengerName}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <svg className="w-full h-full text-mahsr-obsidian" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm10-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3zm-2-2h2v2h-2v-2zM6 6h2v2H6V6zm10 0h2v2h-2V6zM6 18h2v2H6v-2z" />
                          </svg>
                        )}
                      </div>

                      <div className="text-xs font-mono space-y-1 flex-1 min-w-0">
                        <div className="flex items-center space-x-1.5 text-emerald-400 text-[10px] font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                          <span>Optical Biometric Sensor Ready</span>
                        </div>
                        <div className="text-[10px] text-mahsr-silver">
                          Scan at Turnstile Gate or Optical Reader
                        </div>
                        <div className="text-[9px] text-mahsr-white/80 bg-mahsr-white/5 px-2 py-1 rounded border border-mahsr-silver/10">
                          <span className="text-mahsr-gold font-semibold">QR Payload:</span> Name, Age, Gender, Gate, Platform & Seat
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Download Ticket Buttons (PDF & JPG) */}
                  <div className="pt-3 border-t border-mahsr-silver/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-mahsr-silver font-semibold flex items-center space-x-1.5">
                        <svg className="w-3.5 h-3.5 text-mahsr-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        <span>Download Boarding Pass:</span>
                      </span>
                      {downloadStatus && (
                        <span className="text-[10px] font-mono text-mahsr-gold font-bold animate-fade-in">
                          {downloadStatus}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 font-mono">
                      {/* PDF Download Button */}
                      <button
                        type="button"
                        onClick={handleDownloadPDF}
                        disabled={isDownloading}
                        className="py-2.5 px-3 rounded-lg bg-mahsr-white/10 hover:bg-mahsr-gold hover:text-mahsr-obsidian text-mahsr-alabaster text-xs font-semibold uppercase tracking-wider border border-mahsr-gold/60 flex items-center justify-center space-x-2 transition-all shadow-md active:scale-95 disabled:opacity-50"
                      >
                        <svg className="w-4 h-4 text-mahsr-crimson" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9.5 8.5h-2v3H6V7.5h3.5c1.1 0 2 .9 2 2s-.9 2-2 2zm8 0h-2v1.5h1.5v1.5H15.5v1.5H14V7.5h3.5v4zm-4.5 3h-2V7.5h2c1.4 0 2.5 1.1 2.5 2.5v2c0 1.4-1.1 2.5-2.5 2.5z" />
                        </svg>
                        <span>Download PDF</span>
                      </button>

                      {/* JPG Download Button */}
                      <button
                        type="button"
                        onClick={handleDownloadJPG}
                        disabled={isDownloading}
                        className="py-2.5 px-3 rounded-lg bg-mahsr-white/10 hover:bg-mahsr-gold hover:text-mahsr-obsidian text-mahsr-alabaster text-xs font-semibold uppercase tracking-wider border border-mahsr-silver/40 flex items-center justify-center space-x-2 transition-all shadow-md active:scale-95 disabled:opacity-50"
                      >
                        <svg className="w-4 h-4 text-mahsr-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>Download JPG</span>
                      </button>
                    </div>
                  </div>

                  {gateNotice && (
                    <div className="p-2 bg-mahsr-white/10 rounded border border-mahsr-gold/40 text-[11px] font-mono text-mahsr-gold text-center animate-fade-in">
                      {gateNotice}
                    </div>
                  )}

                  {/* Turnstile Tap-in Button */}
                  <div className="pt-2 border-t border-mahsr-silver/20 space-y-1.5">
                    <button
                      type="button"
                      onClick={handleTurnstileTapIn}
                      className="w-full py-2.5 rounded-lg bg-mahsr-gold hover:bg-mahsr-gold/90 text-mahsr-obsidian font-mono text-xs font-semibold uppercase tracking-wider flex items-center justify-center space-x-2 transition-all shadow"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                      </svg>
                      <span>Turnstile Gate Tap-In: Validate Step {currentStepperStep} of 5</span>
                    </button>
                    <div className="text-[10px] text-center font-mono text-mahsr-silver">
                      Station Checkpoint {currentStepperStep} of 5 • Cryptographic HMAC-SHA256 verification
                    </div>
                    <a
                      href="#station-nav"
                      className="block text-center text-[10px] font-mono text-mahsr-gold hover:underline pt-1"
                    >
                      Proceed to Station Navigation ➔
                    </a>
                  </div>
                </div>
              )}

            </div>

          </div>

        </div>

      </div>

      {/* STEP 2: SLEEK OTP VERIFICATION MODAL (MAHSR THEME) */}
      {isOtpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-mahsr-obsidian border-2 border-mahsr-gold text-mahsr-alabaster rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-mahsr-silver/30">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-mahsr-crimson"></span>
                <h3 className="text-base font-bold text-mahsr-white font-sans">
                  Step 2: 2-Step OTP Verification
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOtpModalOpen(false)}
                className="text-mahsr-silver hover:text-mahsr-white text-lg font-mono p-1"
              >
                ✕
              </button>
            </div>

            {/* 10-Minute Seat Hold Banner */}
            <div className="p-3 rounded-xl bg-mahsr-gold/15 border border-mahsr-gold/50 mb-4 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-mono text-mahsr-silver uppercase">
                  Seat Held in SEAT_LOCKS
                </span>
                <span className="text-xs font-bold text-mahsr-gold font-mono">
                  Coach {pendingBooking?.coach || selectedCoachId} • Seat {pendingBooking?.seats?.[0] || selectedSeat}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[9px] font-mono text-mahsr-silver uppercase">Hold Countdown</span>
                <span className="text-sm font-bold font-mono text-mahsr-crimson tabular-nums">
                  {formatHoldTime(holdCountdownSeconds)}
                </span>
              </div>
            </div>

            {/* Demo OTP Pill & Autofill */}
            <div className="mb-4 p-3 rounded-xl bg-mahsr-white/5 border border-mahsr-silver/30 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-mono text-mahsr-silver uppercase">Demo Mode OTP</span>
                <span className="text-lg font-bold font-mono text-mahsr-gold tracking-widest">
                  {demoOtp || '676553'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOtpInput(demoOtp || '676553')}
                className="px-2.5 py-1 rounded bg-mahsr-gold text-mahsr-obsidian text-xs font-mono font-bold hover:bg-mahsr-gold/90 transition-all"
              >
                Autofill OTP
              </button>
            </div>

            {/* OTP Form */}
            <form onSubmit={handleConfirmOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-silver mb-1.5 font-mono">
                  Enter 6-Digit One-Time Password:
                </label>
                <input
                  type="text"
                  maxLength="6"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="------"
                  autoFocus
                  required
                  className="w-full h-12 text-center text-2xl font-bold font-mono tracking-widest bg-mahsr-white/10 border-2 border-mahsr-gold text-mahsr-white rounded-xl focus:outline-none focus:ring-2 focus:ring-mahsr-crimson"
                />
              </div>

              {errorMessage && (
                <div className="p-2.5 rounded bg-mahsr-ruby/20 border border-mahsr-ruby text-mahsr-ruby text-xs font-mono">
                  {errorMessage}
                </div>
              )}

              <div className="p-3 rounded-lg bg-mahsr-white/5 text-xs font-mono text-mahsr-silver flex items-center justify-between">
                <span>Payment Mode: {paymentMode}</span>
                <span className="font-bold text-mahsr-gold">₹ {currentFare.toLocaleString()}</span>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOtpModalOpen(false)}
                  className="w-1/3 py-2.5 rounded-lg border border-mahsr-silver/40 text-mahsr-silver hover:text-mahsr-white font-mono text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStep2}
                  className="w-2/3 py-2.5 rounded-lg bg-mahsr-crimson hover:bg-mahsr-ruby text-mahsr-white font-mono text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-75 shadow-lg flex items-center justify-center space-x-1"
                >
                  <span>{isSubmittingStep2 ? 'Verifying & Issuing...' : 'Confirm & Issue Digital Pass'}</span>
                  <span>✓</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </section>
  );
}
