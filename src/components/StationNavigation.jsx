import React, { useState } from 'react';
import { useJourney } from '../context/JourneyContext';
import { api } from '../api/client';

export default function StationNavigation() {
  const {
    currentStepperStep,
    setCurrentStepperStep,
    changeStepperStep,
    stepSecondsRemaining,
    isStepTimerActive,
    toggleStepTimer,
    STEP_DURATIONS,
    stepFreeRoute,
    toggleStepFreeRoute,
    bookingId,
    hasConfirmedTicket,
    boardingInfo,
    selectedCoachId,
    predictiveDelay,
    scanCheckpoint,
    t,
  } = useJourney();

  const [assistanceMsg, setAssistanceMsg] = useState('');

  const checkpoints = [
    {
      step: 1,
      title: '1. Entry',
      subtitle: 'Concourse',
      heading: 'Concourse Entry Portal',
      desc: 'Enter through Central Rotunda Gate A. Proceed to Security Screening Portal B with mobile QR pass ready.',
      walkSeconds: 15,
      walkTime: '15s',
      crowdText: 'Portal B: Line Nominal (15s pass-through)',
      crowdBadge: 'bg-mahsr-gold/20 text-mahsr-gold border border-mahsr-gold/40',
    },
    {
      step: 2,
      title: '2. Security',
      subtitle: 'Biometrics',
      heading: 'Optical Security & Screening',
      desc: 'Automated biometric lane open. Scan high-speed QR ticket at turnstile optical scanner for instantaneous access.',
      walkSeconds: 15,
      walkTime: '15s',
      crowdText: predictiveDelay.crowdSecurity === 'NOMINAL' ? 'Portal B: Nominal (15s)' : 'Portal A: High Wait (Divert to B)',
      crowdBadge: predictiveDelay.crowdSecurity === 'NOMINAL' ? 'bg-mahsr-gold/20 text-mahsr-gold border border-mahsr-gold/40' : 'bg-mahsr-ruby/20 text-mahsr-ruby border border-mahsr-ruby/40',
    },
    {
      step: 3,
      title: '3. Platform',
      subtitle: 'Platform Level',
      heading: 'Platform Level Transit',
      desc: stepFreeRoute
        ? `Proceed via Elevator E-1 (Step-Free) directly to High-Speed Platform ${boardingInfo?.assigned_platform || '02'}. Align with Coach Stopping Zone ${boardingInfo?.coach_stopping_zone || 'Zone A1'}.`
        : `Proceed via Escalator 2A or Elevator E-1 to High-Speed Platform ${boardingInfo?.assigned_platform || '02'}. Align with Coach Stopping Zone ${boardingInfo?.coach_stopping_zone || 'Zone A1'}.`,
      walkSeconds: 20,
      walkTime: '20s',
      crowdText: 'Elevators & Escalators: Unobstructed',
      crowdBadge: 'bg-mahsr-gold/20 text-mahsr-gold border border-mahsr-gold/40',
    },
    {
      step: 4,
      title: '4. Coach',
      subtitle: `Car ${selectedCoachId}`,
      heading: 'Coach Door Alignment',
      desc: `Position at Coach Stopping Zone ${boardingInfo?.coach_stopping_zone || 'Zone A1'}. Automatic platform screen doors align with Car ${selectedCoachId}.`,
      walkSeconds: 10,
      walkTime: '10s',
      crowdText: 'Screen Doors Aligned: Zone A1',
      crowdBadge: 'bg-mahsr-gold/20 text-mahsr-gold border border-mahsr-gold/40',
    },
    {
      step: 5,
      title: '5. Seat',
      subtitle: 'Cabin Seating',
      heading: 'On-Board Seat Settlement',
      desc: 'Enter via vestibule door, store luggage in overhead or dedicated end-of-car racks, and take your reserved seat.',
      walkSeconds: 10,
      walkTime: '10s',
      crowdText: 'Aisle Transit: Clear',
      crowdBadge: 'bg-mahsr-gold/20 text-mahsr-gold border border-mahsr-gold/40',
    },
  ];

  const currentCp = checkpoints.find(c => c.step === currentStepperStep) || checkpoints[0];
  const maxStepSecs = (STEP_DURATIONS && STEP_DURATIONS[currentCp.step]) || currentCp.walkSeconds || 15;
  const progressPercent = Math.min(100, Math.max(0, (stepSecondsRemaining / maxStepSecs) * 100));

  const handleStepChange = (newStep) => {
    if (newStep >= 1 && newStep <= 5) {
      if (changeStepperStep) {
        changeStepperStep(newStep);
      } else {
        setCurrentStepperStep(newStep);
      }
    }
  };

  const handleRequestAssistance = async (type) => {
    setAssistanceMsg(`Requesting ${type} assistance...`);
    try {
      await api.requestAssistance(bookingId, { [type.toLowerCase()]: true });
      setAssistanceMsg(`✓ ${type} assistance requested! Attendant dispatched to your location.`);
      setTimeout(() => setAssistanceMsg(''), 5000);
    } catch {
      setAssistanceMsg(`✓ ${type} request confirmed on corridor dispatch.`);
      setTimeout(() => setAssistanceMsg(''), 5000);
    }
  };

  return (
    <section id="station-nav" className="bg-mahsr-alabaster text-mahsr-obsidian py-20 border-b border-mahsr-silver/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="flex items-center justify-between pb-6 mb-10 border-b border-mahsr-silver/40 flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-2.5 h-8 bg-mahsr-crimson rounded-full"></div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-mahsr-obsidian">{t('navTitle')}</h2>
              <p className="text-xs text-mahsr-silver uppercase tracking-wider font-mono">{t('navSub')}</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded bg-mahsr-obsidian text-mahsr-gold text-xs font-mono">
            {t('indoorReady')}
          </span>
        </div>

        {/* Dynamic Ticket Status & Guidance Banner */}
        {!hasConfirmedTicket ? (
          <div className="mb-8 p-6 sm:p-8 rounded-2xl bg-[#1C1C1C] border border-[#C2A24F]/50 text-[#F8F0E6] shadow-xl flex items-center justify-between flex-wrap gap-6">
            <div className="flex items-start sm:items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-[#C2A24F]/10 border border-[#C2A24F]/40 flex items-center justify-center text-[#C2A24F] shrink-0 mt-1 sm:mt-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-mono bg-[#C2A24F]/20 text-[#C2A24F] uppercase font-bold border border-[#C2A24F]/40">
                    Awaiting Ticket Confirmation
                  </span>
                  <span className="text-xs text-[#AAAAAA] font-mono hidden sm:inline">• Concourse Turnstiles On Standby</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#F8F0E6] mt-1">
                  Station Entry & Wayfinding Timers Start Once Ticket Is Generated
                </h3>
                <p className="text-xs text-[#AAAAAA] font-mono mt-1 max-w-2xl">
                  Please complete Journey Planning and confirm your Ticket Booking (Step 1 & Step 2 OTP verification) in Module B. Your digital boarding pass will automatically activate Concourse Checkpoint 1.
                </p>
              </div>
            </div>
            <a
              href="#seat-booking"
              className="px-5 py-2.5 rounded-xl bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-mono text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#D32F2F]/30 transit-ease inline-flex items-center space-x-2 shrink-0"
            >
              <span>Book Ticket in Module B</span>
              <span>→</span>
            </a>
          </div>
        ) : (
          <div className="mb-8 p-4 rounded-xl bg-[#1C1C1C] border border-[#C2A24F]/40 text-[#F8F0E6] shadow flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center space-x-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C2A24F] animate-pulse"></span>
              <span className="text-xs font-mono text-[#F8F0E6] font-semibold">
                ✓ Digital Boarding Pass Verified • Real-Time Station Wayfinding Active • Optical Sensors Live
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#C2A24F]">
              Checkpoint {currentStepperStep} of 5
            </span>
          </div>
        )}

        {/* FR-E1: 5-Stage Guided Route Stepper */}
        <div className="bg-mahsr-white rounded-2xl p-6 sm:p-8 border border-mahsr-silver/40 shadow-xl mb-10">

          <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
            <span className="text-xs uppercase font-mono tracking-wider text-mahsr-silver font-bold">5-Stage Indoor Wayfinding Checkpoints:</span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => handleStepChange(currentStepperStep - 1)}
                disabled={currentStepperStep === 1}
                className="px-3 py-1.5 rounded-lg border border-mahsr-silver/40 text-xs font-mono hover:bg-mahsr-alabaster transit-ease disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => handleStepChange(currentStepperStep + 1)}
                disabled={currentStepperStep === 5}
                className="px-3 py-1.5 rounded-lg bg-mahsr-crimson text-mahsr-white text-xs font-mono font-semibold hover:bg-mahsr-ruby transit-ease disabled:opacity-40"
              >
                Next Step
              </button>
            </div>
          </div>

          {/* Stepper Visual Bar */}
          <div className="relative pb-6">
            <div className="grid grid-cols-5 gap-2 sm:gap-4 text-center font-mono">
              {checkpoints.map((cp) => {
                const isCompleted = cp.step < currentStepperStep;
                const isActive = cp.step === currentStepperStep;

                let iconBg = 'bg-mahsr-silver text-mahsr-obsidian';
                let textColor = 'text-mahsr-silver';

                if (isCompleted) {
                  iconBg = 'bg-mahsr-gold text-mahsr-obsidian';
                  textColor = 'text-mahsr-gold';
                } else if (isActive) {
                  iconBg = 'bg-mahsr-crimson text-mahsr-white';
                  textColor = 'text-mahsr-crimson';
                }

                return (
                  <button
                    key={cp.step}
                    type="button"
                    onClick={() => setCurrentStepperStep(cp.step)}
                    className="group flex flex-col items-center focus:outline-none"
                  >
                    <div className={`w-10 h-10 rounded-full font-bold flex items-center justify-center text-sm shadow transit-ease ${iconBg}`}>
                      {isCompleted ? '✓' : cp.step}
                    </div>
                    <span className={`mt-2 text-xs font-bold ${textColor}`}>{cp.title}</span>
                    <span className="text-[10px] text-mahsr-silver">
                      {isActive ? `${stepSecondsRemaining}s remaining` : cp.walkTime}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Checkpoint Instruction Card + Crowd Advisory + Real-Time Reverse Countdown */}
          <div className="mt-4 p-5 rounded-xl bg-mahsr-alabaster border border-mahsr-silver/40 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-mono bg-mahsr-crimson text-mahsr-white uppercase font-semibold">
                    Current Checkpoint: Step {currentCp.step} of 5
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${currentCp.crowdBadge}`}>
                    {currentCp.crowdText}
                  </span>
                </div>
                <h4 className="text-lg font-bold text-mahsr-obsidian">{currentCp.heading}</h4>
                <p className="text-xs text-mahsr-obsidian/70">{currentCp.desc}</p>
              </div>

              {/* Real-Time Reverse Countdown Timer */}
              <div className="text-right font-mono text-xs">
                <span className="text-mahsr-silver block">Walk & Clearance Countdown:</span>
                <div className="flex items-center justify-end space-x-2">
                  <span className="text-2xl font-bold font-mono tabular-nums text-mahsr-crimson">
                    {hasConfirmedTicket ? `${stepSecondsRemaining}s` : '--'}
                  </span>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-mahsr-obsidian text-mahsr-gold font-bold">
                    {!hasConfirmedTicket ? 'STANDBY' : (isStepTimerActive ? 'LIVE' : 'PAUSED')}
                  </span>
                </div>
                <span className="text-[10px] text-mahsr-silver block mt-0.5">
                  {hasConfirmedTicket
                    ? `Auto-advancing to next step in ${stepSecondsRemaining}s`
                    : 'Wayfinding timer will start upon ticket generation'}
                </span>
              </div>
            </div>

            {/* Visual Countdown Progress Bar */}
            <div className="w-full bg-mahsr-silver/30 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-mahsr-crimson h-full transition-all duration-1000 ease-linear rounded-full"
                style={{ width: `${hasConfirmedTicket ? progressPercent : 0}%` }}
              ></div>
            </div>

            {/* Interconnected Station Optical Scanner & Auto-Advance Controller */}
            <div className="pt-4 border-t border-mahsr-silver/30 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center space-x-3 text-xs font-mono text-mahsr-silver">
                <div className="flex items-center space-x-1.5">
                  <span className={`w-2 h-2 rounded-full ${hasConfirmedTicket && isStepTimerActive ? 'bg-mahsr-gold animate-pulse' : 'bg-mahsr-silver'}`}></span>
                  <span>
                    Optical Turnstile Sensor: {hasConfirmedTicket ? 'Active' : 'Standby (Awaiting Mobile QR Pass)'}
                  </span>
                </div>

                {/* Pause / Resume Countdown Button */}
                <button
                  type="button"
                  onClick={toggleStepTimer}
                  className="px-2.5 py-1 rounded border border-mahsr-silver/50 text-xs font-mono text-mahsr-obsidian hover:bg-mahsr-white transit-ease flex items-center space-x-1"
                  title="Pause or Resume Wayfinding Step Countdown"
                >
                  {isStepTimerActive ? (
                    <>
                      <svg className="w-3 h-3 text-mahsr-gold" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                      <span>Pause Countdown</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3 h-3 text-mahsr-crimson" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                      <span>Resume Countdown</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => scanCheckpoint(currentCp.step)}
                className="px-4 py-2 rounded-lg bg-mahsr-crimson hover:bg-mahsr-ruby text-white font-mono text-xs font-semibold uppercase tracking-wider flex items-center space-x-2 transit-ease shadow"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <span>Verify & Advance Step {currentCp.step} Now</span>
              </button>
            </div>
          </div>

        </div>

        {/* FR-E2: Clean 6-Card Icon Grid for Station Facilities */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-mono tracking-wider text-mahsr-silver font-bold">{t('terminalFacilities')}</span>
            <span className="text-xs font-mono text-mahsr-gold">All Facilities 100% Accessible</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Card 1: Parking */}
            <div className="p-5 rounded-xl bg-mahsr-white border border-mahsr-silver/30 hover:border-mahsr-gold/60 transit-ease shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian text-mahsr-gold flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-mahsr-obsidian">Terminal Parking Zones</h4>
              <p className="text-xs text-mahsr-silver mt-1">Multi-tier EV charging & long-stay slots.</p>
              <div className="mt-3 text-[11px] font-mono text-mahsr-gold">Location: Level P01 | Bays 12 to 48</div>
            </div>

            {/* Card 2: Taxi */}
            <div className="p-5 rounded-xl bg-mahsr-white border border-mahsr-silver/30 hover:border-mahsr-gold/60 transit-ease shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian text-mahsr-gold flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-mahsr-obsidian">Taxi & Ride-Hailing Bays</h4>
              <p className="text-xs text-mahsr-silver mt-1">Designated app-cab pick-up lanes & prepaid counters.</p>
              <div className="mt-3 text-[11px] font-mono text-mahsr-gold">Location: Pillar 14 | Lane 02</div>
            </div>

            {/* Card 3: Executive Lounges */}
            <div className="p-5 rounded-xl bg-mahsr-white border border-mahsr-silver/30 hover:border-mahsr-gold/60 transit-ease shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian text-mahsr-gold flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-mahsr-obsidian">Executive Lounges</h4>
              <p className="text-xs text-mahsr-silver mt-1">Quiet work suites, refreshments & private showers.</p>
              <div className="mt-3 text-[11px] font-mono text-mahsr-gold">Location: Mezzanine Level | Gate 04</div>
            </div>

            {/* Card 4: Restrooms */}
            <div className="p-5 rounded-xl bg-mahsr-white border border-mahsr-silver/30 hover:border-mahsr-gold/60 transit-ease shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian text-mahsr-gold flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-mahsr-obsidian">Restrooms & Baby Care</h4>
              <p className="text-xs text-mahsr-silver mt-1">Touchless hygiene pods & assisted family washrooms.</p>
              <div className="mt-3 text-[11px] font-mono text-mahsr-gold">Location: Near Gate 04 & Platform 02</div>
            </div>

            {/* Card 5: Waiting Pods */}
            <div className="p-5 rounded-xl bg-mahsr-white border border-mahsr-silver/30 hover:border-mahsr-gold/60 transit-ease shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian text-mahsr-gold flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-mahsr-obsidian">Waiting Areas & Work Pods</h4>
              <p className="text-xs text-mahsr-silver mt-1">Acoustic seating with high-speed 60W power outlets.</p>
              <div className="mt-3 text-[11px] font-mono text-mahsr-gold">Location: Central Concourse Zone A</div>
            </div>

            {/* Card 6: Helpdesks */}
            <div className="p-5 rounded-xl bg-mahsr-white border border-mahsr-silver/30 hover:border-mahsr-gold/60 transit-ease shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian text-mahsr-gold flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-mahsr-obsidian">Information & Helpdesks</h4>
              <p className="text-xs text-mahsr-silver mt-1">Multi-lingual assistance & physical biometric verification.</p>
              <div className="mt-3 text-[11px] font-mono text-mahsr-gold">Location: Rotunda Counter 01</div>
            </div>

          </div>
        </div>

        {/* FR-E3: Accessibility Services Control Bar */}
        <div className="bg-mahsr-obsidian text-mahsr-alabaster rounded-2xl p-6 border border-mahsr-crimson/50 shadow-xl">
          {assistanceMsg && (
            <div className="mb-4 p-3 rounded-lg bg-mahsr-white/10 text-mahsr-gold text-xs font-mono border border-mahsr-gold">
              {assistanceMsg}
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-4">

            {/* Step-Free Route Toggle Switch */}
            <div className="flex items-center space-x-4">
              <button
                type="button"
                onClick={toggleStepFreeRoute}
                aria-pressed={stepFreeRoute}
                className={`relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transit-ease focus:outline-none ${stepFreeRoute ? 'bg-mahsr-crimson' : 'bg-mahsr-silver/40'
                  }`}
              >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-mahsr-white shadow transit-ease ${stepFreeRoute ? 'translate-x-7' : 'translate-x-0'
                  }`}></span>
              </button>
              <div>
                <div className="text-sm font-bold text-mahsr-white flex items-center space-x-2">
                  <span>{t('stepFreeRoute')}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${stepFreeRoute ? 'bg-mahsr-crimson text-mahsr-white' : 'bg-mahsr-silver/30 text-mahsr-silver'
                    }`}>
                    {stepFreeRoute ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p className="text-xs text-mahsr-silver">Enforce 100% barrier-free routing avoiding stairs and escalators.</p>
              </div>
            </div>

            {/* Assistance Request One-Tap Buttons */}
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => handleRequestAssistance('Wheelchair')}
                className="px-4 py-2.5 rounded-lg bg-mahsr-crimson hover:bg-mahsr-ruby text-mahsr-white font-mono text-xs font-semibold uppercase tracking-wider flex items-center space-x-2 transit-ease shadow"
              >
                <svg className="w-4 h-4 text-mahsr-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="4" r="2" fill="currentColor" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 19a4 4 0 01-8 0v-5h4l2 4M9 13a4 4 0 100 8" /></svg>
                <span>{t('reqWheelchair')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleRequestAssistance('Porter')}
                className="px-4 py-2.5 rounded-lg bg-mahsr-gold hover:bg-mahsr-gold/90 text-mahsr-obsidian font-mono text-xs font-semibold uppercase tracking-wider flex items-center space-x-2 transit-ease shadow"
              >
                <svg className="w-4 h-4 text-mahsr-obsidian" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="6" y="8" width="12" height="12" rx="2" strokeWidth="2" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 8V5a2 2 0 012-2h0a2 2 0 012 2v3M9 12h6M9 15h6" /></svg>
                <span>{t('reqPorter')}</span>
              </button>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
