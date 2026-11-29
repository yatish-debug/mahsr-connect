import React, { useState } from 'react';
import { useJourney } from '../context/JourneyContext';

export default function JourneyMode() {
  const {
    stations,
    destCode,
    activeTrain,
    selectedCoachId,
    selectedSeat,
    journeyModeActive,
    toggleJourneyMode,
    journeyPhase,
    setJourneyPhase,
    liveStatus,
    corridorRoute,
    currentTransitStation,
    nextTransitStation,
    transitStationIndex,
    transitMotion,
    nextStationSeconds,
    haltSeconds,
    cleanupSeconds,
    skipToNextStation,
    restartJourneySimulation,
    t,
  } = useJourney();

  const [bottomBarDismissed, setBottomBarDismissed] = useState(false);
  const [showArrivalCard, setShowArrivalCard] = useState(false);

  const getStationName = (code) => {
    const found = stations.find(s => s.station_code === code);
    return found ? found.station_name : code;
  };

  const destName = getStationName(destCode);
  const currentSpeed = liveStatus?.speed_kmh ?? 320;
  const currentStationName = currentTransitStation?.station_name || liveStatus?.current_station_name || 'Mumbai (Bandra Kurla Complex)';
  const nextStationName = nextTransitStation?.station_name || liveStatus?.next_station || 'Thane (THN)';
  const distanceAhead = liveStatus?.distance_to_next_km || 24;

  const isArriving = journeyPhase === 'ARRIVING' || showArrivalCard || transitMotion === 'COMPLETED';

  return (
    <>
      <section id="journey-mode" className="bg-mahsr-obsidian text-mahsr-alabaster py-20 border-b-2 border-mahsr-gold relative overflow-hidden">
        
        {/* Background Hairline Grid */}
        <div className="absolute inset-0 hero-track-lines opacity-30 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          
          {/* Section Header with State Transition Toggle */}
          <div className="flex items-center justify-between pb-6 mb-10 border-b border-mahsr-silver/30 flex-wrap gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-2.5 h-8 bg-mahsr-crimson rounded-full"></div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-mahsr-white">{t('journeyTitle')}</h2>
                <p className="text-xs text-mahsr-silver uppercase tracking-wider font-mono">{t('journeySub')}</p>
              </div>
            </div>

            {/* FR-F1: State Transition Toggle Switch */}
            <div className="flex items-center space-x-3 bg-mahsr-white/5 p-2 rounded-xl border border-mahsr-silver/30">
              <span className="text-xs font-mono text-mahsr-silver uppercase">View State:</span>
              <button 
                type="button"
                onClick={toggleJourneyMode}
                className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider flex items-center space-x-2 transit-ease shadow ${
                  journeyModeActive 
                    ? 'bg-mahsr-crimson hover:bg-mahsr-ruby text-mahsr-white' 
                    : 'bg-mahsr-silver/30 hover:bg-mahsr-silver/50 text-mahsr-alabaster'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${journeyModeActive ? 'bg-mahsr-white animate-pulse' : 'bg-mahsr-silver'}`}></span>
                <span>{journeyModeActive ? 'Journey Mode Active' : 'Switch to Journey Mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowArrivalCard(prev => !prev)}
                className={`px-3 py-2 rounded-lg border font-mono text-xs uppercase tracking-wider transit-ease ${
                  isArriving 
                    ? 'bg-mahsr-gold text-mahsr-obsidian font-bold border-mahsr-gold' 
                    : 'border-mahsr-silver/30 text-mahsr-silver hover:text-mahsr-white'
                }`}
                title="Toggle Step 09 Arrival Exit Guidance"
              >
                Step 09 Arrival
              </button>
            </div>
          </div>

          {/* STEP 09: ARRIVAL STATION GUIDANCE & EXIT VECTOR CARD */}
          {isArriving && (
            <div className="mb-10 p-6 rounded-2xl bg-mahsr-white/5 border-2 border-mahsr-gold shadow-2xl relative overflow-hidden animate-fade-in">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-mahsr-gold/40 flex-wrap gap-2">
                <div className="flex items-center space-x-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-mahsr-gold"></span>
                  <div>
                    <h3 className="text-lg font-bold text-mahsr-gold font-sans">{t('arrivalGuidanceTitle')}</h3>
                    <p className="text-xs font-mono text-mahsr-silver">{t('arrivalGuidanceSub')}</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-md bg-mahsr-gold text-mahsr-obsidian font-mono text-xs font-bold uppercase">
                  Terminal Approach Phase (40 km/h)
                </span>
              </div>

              {/* 60-Second Notification Auto-Cleanup Banner */}
              {cleanupSeconds !== null && cleanupSeconds > 0 && (
                <div className="mb-6 p-4 rounded-xl bg-mahsr-gold/15 border border-mahsr-gold/60 flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center space-x-3">
                    <span className="w-3 h-3 rounded-full bg-mahsr-gold animate-pulse"></span>
                    <div>
                      <h4 className="text-sm font-bold text-mahsr-gold font-mono uppercase">
                        Journey Complete • Notifications Auto-Cleanup Active
                      </h4>
                      <p className="text-xs text-mahsr-silver">
                        All trip alerts and wayfinding notifications will auto-delete in <span className="text-mahsr-white font-bold font-mono text-sm">{cleanupSeconds}s</span>.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-32 bg-mahsr-obsidian/60 h-2 rounded-full overflow-hidden border border-mahsr-gold/40">
                      <div 
                        className="bg-mahsr-gold h-full transition-all duration-1000 ease-linear rounded-full"
                        style={{ width: `${(cleanupSeconds / 60) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-mono font-bold text-mahsr-gold tabular-nums">{cleanupSeconds}s</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 font-mono text-xs">
                {/* 1. Platform Doors */}
                <div className="p-4 rounded-xl bg-mahsr-obsidian border border-mahsr-silver/30">
                  <span className="text-[10px] text-mahsr-silver uppercase block">1. Train Disembarkation</span>
                  <div className="text-base font-bold text-mahsr-gold mt-1">Left Platform Side</div>
                  <span className="text-[11px] text-mahsr-alabaster block mt-1">Automatic Screen Doors Sync</span>
                </div>

                {/* 2. Baggage Carousel */}
                <div className="p-4 rounded-xl bg-mahsr-obsidian border border-mahsr-silver/30">
                  <span className="text-[10px] text-mahsr-silver uppercase block">2. Baggage Claim</span>
                  <div className="text-base font-bold text-mahsr-white mt-1">Rotunda Carousel 02</div>
                  <span className="text-[11px] text-mahsr-silver block mt-1">Executive Bags Priority</span>
                </div>

                {/* 3. Taxi & Ride-Hailing */}
                <div className="p-4 rounded-xl bg-mahsr-obsidian border border-mahsr-crimson/60">
                  <span className="text-[10px] text-mahsr-silver uppercase block">3. App-Cab / Taxi Bay</span>
                  <div className="text-base font-bold text-mahsr-crimson mt-1">Pillar 14 • Lane 02</div>
                  <span className="text-[11px] text-mahsr-alabaster block mt-1">Prepaid Turnstile Path</span>
                </div>

                {/* 4. Parking Exit */}
                <div className="p-4 rounded-xl bg-mahsr-obsidian border border-mahsr-silver/30">
                  <span className="text-[10px] text-mahsr-silver uppercase block">4. Terminal Parking</span>
                  <div className="text-base font-bold text-mahsr-white mt-1">Level P01 • Bay 24</div>
                  <span className="text-[11px] text-mahsr-silver block mt-1">EV Chargers Available</span>
                </div>
              </div>
            </div>
          )}

          {/* FR-F2: Distraction-Free At-a-Glance Transit Display */}
          <div className="bg-mahsr-obsidian rounded-2xl p-6 sm:p-10 border border-mahsr-gold/70 shadow-2xl relative mb-12">
            
            {/* Live Velocity Ribbon with Real-Time Simulator Controls */}
            <div className="flex items-center justify-between pb-6 mb-8 border-b border-mahsr-silver/20 flex-wrap gap-4">
              <div className="flex items-center space-x-3">
                <div className={`w-2.5 h-2.5 rounded-full ${transitMotion === 'HALTED' ? 'bg-mahsr-crimson animate-ping' : 'bg-mahsr-gold animate-pulse'}`}></div>
                <span className="text-xs font-mono tracking-wider text-mahsr-gold font-semibold uppercase">
                  {transitMotion === 'HALTED' ? 'Platform Interchange Halt (5s Door Open)' : (transitMotion === 'COMPLETED' ? 'Terminal Destination Arrived' : t('cruiseActive'))}
                </span>
              </div>

              <div className="flex items-center space-x-3 text-xs font-mono">
                <button
                  type="button"
                  onClick={skipToNextStation}
                  className="px-2.5 py-1 rounded bg-mahsr-white/10 hover:bg-mahsr-white/20 text-mahsr-gold font-mono text-[11px] border border-mahsr-gold/40 transit-ease"
                  title="Fast-forward current leg"
                >
                  Skip to Next Station ⏩
                </button>
                <button
                  type="button"
                  onClick={restartJourneySimulation}
                  className="px-2.5 py-1 rounded bg-mahsr-white/10 hover:bg-mahsr-white/20 text-mahsr-silver font-mono text-[11px] border border-mahsr-silver/30 transit-ease"
                  title="Reset corridor simulation"
                >
                  Restart Simulation ↺
                </button>
                <span className="text-mahsr-silver">
                  Train: {activeTrain?.train_id || 'EX-101'} • Car: {selectedCoachId}
                </span>
              </div>
            </div>

            {/* Breadcrumb Flow: Current Location -> Next Station -> ETA Countdown */}
            <div className="py-8 px-4 bg-mahsr-white/5 rounded-2xl border border-mahsr-silver/20 text-center mb-8">
              <div className="text-xs font-mono text-mahsr-silver uppercase tracking-wider mb-3">Corridor Transit Telemetry & Dynamic Next Station Tracking</div>
              <div className="flex items-center justify-center space-x-2 sm:space-x-6 flex-wrap gap-y-4">
                
                <div className="text-left">
                  <span className="block text-[10px] uppercase font-mono text-mahsr-silver">Current Location</span>
                  <span className="text-xl sm:text-2xl font-bold font-mono text-mahsr-alabaster">
                    {currentStationName}
                  </span>
                </div>

                <div className="text-mahsr-gold font-bold text-lg sm:text-2xl font-mono">
                  ────────►
                </div>

                <div className="text-center">
                  <span className="block text-[10px] uppercase font-mono text-mahsr-silver">
                    {transitMotion === 'HALTED' ? 'Interchange Halt' : (transitMotion === 'COMPLETED' ? 'Terminal Destination' : 'Next Station')}
                  </span>
                  <span className="text-xl sm:text-2xl font-bold font-mono text-mahsr-white">
                    {transitMotion === 'COMPLETED' ? currentStationName : nextStationName}
                  </span>
                </div>

                <div className="text-mahsr-gold font-bold text-lg sm:text-2xl font-mono">
                  ────────►
                </div>

                <div className="text-right">
                  <span className="block text-[10px] uppercase font-mono text-mahsr-silver">
                    {transitMotion === 'HALTED' ? 'Halt Countdown' : 'ETA Reverse Countdown'}
                  </span>
                  <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-mahsr-gold">
                    {transitMotion === 'HALTED' 
                      ? `${haltSeconds}s (Doors Open)` 
                      : (transitMotion === 'COMPLETED' 
                        ? 'Arrived (0s)' 
                        : `${nextStationSeconds}s remaining`)}
                  </span>
                </div>

              </div>

              {/* Sequential 12-Station Corridor Visual Strip */}
              <div className="mt-6 pt-5 border-t border-mahsr-silver/20 overflow-x-auto">
                <div className="flex items-center justify-between min-w-[700px] text-xs font-mono px-2">
                  {corridorRoute?.map((stn, idx) => {
                    const isPassed = idx < transitStationIndex;
                    const isCurrent = idx === transitStationIndex;
                    const isNext = idx === transitStationIndex + 1;

                    let dotColor = 'bg-mahsr-silver/40 text-mahsr-silver';
                    let labelColor = 'text-mahsr-silver/60';

                    if (isCurrent) {
                      dotColor = 'bg-mahsr-crimson text-white ring-2 ring-mahsr-crimson/50 font-bold';
                      labelColor = 'text-mahsr-white font-bold';
                    } else if (isPassed) {
                      dotColor = 'bg-mahsr-gold text-mahsr-obsidian font-bold';
                      labelColor = 'text-mahsr-gold';
                    } else if (isNext) {
                      dotColor = 'bg-mahsr-gold/40 text-mahsr-white border border-mahsr-gold font-semibold';
                      labelColor = 'text-mahsr-gold font-semibold';
                    }

                    return (
                      <div key={stn.station_code || idx} className="flex flex-col items-center space-y-1">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${dotColor}`}>
                          {isPassed ? '✓' : idx + 1}
                        </div>
                        <span className={`text-[10px] ${labelColor} whitespace-nowrap`}>
                          {stn.station_code}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Speed & Distance HUD */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
              
              <div className="p-6 rounded-xl bg-mahsr-white/5 border border-mahsr-silver/20">
                <span className="block text-xs uppercase font-mono text-mahsr-silver mb-1">{t('currentSpeed')}</span>
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-white">{currentSpeed}</span>
                <span className="text-xs font-mono text-mahsr-gold block mt-1">km/h</span>
                <span className="text-[10px] font-mono text-mahsr-silver">Target Speed: 320 km/h</span>
              </div>

              <div className="p-6 rounded-xl bg-mahsr-white/5 border border-mahsr-silver/20">
                <span className="block text-xs uppercase font-mono text-mahsr-silver mb-1">{t('distanceToNext')}</span>
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-gold">{distanceAhead}</span>
                <span className="text-xs font-mono text-mahsr-alabaster block mt-1">Kilometers</span>
                <span className="text-[10px] font-mono text-mahsr-silver">Track Segment Cleared</span>
              </div>

              <div className="p-6 rounded-xl bg-mahsr-white/5 border border-mahsr-silver/20">
                <span className="block text-xs uppercase font-mono text-mahsr-silver mb-1">{t('inCabinClimate')}</span>
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-white">22°C</span>
                <span className="text-xs font-mono text-mahsr-silver block mt-1">Nominal Pressure</span>
                <span className="text-[10px] font-mono text-mahsr-gold">Wi-Fi 6: Connected</span>
              </div>

            </div>

          </div>

          {/* Persistent Bottom Summary Bar Anchor Demonstration */}
          <div className="rounded-xl border border-mahsr-gold/60 bg-mahsr-obsidian p-4 text-center font-mono text-xs sm:text-sm text-mahsr-alabaster flex items-center justify-between flex-wrap gap-4 shadow-xl">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-mahsr-gold"></span>
              <span className="font-bold text-mahsr-gold uppercase">{t('inTransitHud')}</span>
            </div>
            <div className="flex items-center space-x-4 sm:space-x-8 font-bold">
              <span>Destination: <span className="text-mahsr-white">{destName}</span></span>
              <span className="text-mahsr-gold">|</span>
              <span>Coach: <span className="text-mahsr-white">{selectedCoachId}</span></span>
              <span className="text-mahsr-gold">|</span>
              <span>Seat: <span className="text-mahsr-crimson">{selectedSeat !== '--' ? selectedSeat : '2A'}</span></span>
            </div>
            <span className="text-xs text-mahsr-silver font-normal">Docked to viewport bottom in transit</span>
          </div>

        </div>
      </section>

      {/* Floating Persistent Bottom HUD */}
      {journeyModeActive && !bottomBarDismissed && (
        <div id="persistent-bottom-bar" className="fixed bottom-0 left-0 right-0 z-40 bg-mahsr-obsidian border-t-2 border-mahsr-gold shadow-2xl px-4 py-3 transform translate-y-0 transit-ease">
          <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-2 text-xs sm:text-sm font-mono text-mahsr-alabaster">
            
            <div className="flex items-center space-x-3">
              <span className="w-2 h-2 rounded-full bg-mahsr-gold"></span>
              <span className="font-bold text-mahsr-gold uppercase">{t('inTransitHud')}</span>
              <span className="hidden sm:inline text-mahsr-silver">Corridor Transit Vector</span>
            </div>

            <div className="flex items-center space-x-3 sm:space-x-6 font-bold">
              <span>Destination: <span className="text-mahsr-white">{destName}</span></span>
              <span className="text-mahsr-gold">|</span>
              <span>Coach: <span className="text-mahsr-white">{selectedCoachId}</span></span>
              <span className="text-mahsr-gold">|</span>
              <span>Seat: <span className="text-mahsr-crimson">{selectedSeat !== '--' ? selectedSeat : '2A'}</span></span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono text-mahsr-silver">
                Speed: <span className="text-mahsr-gold font-bold tabular-nums">{currentSpeed} km/h</span>
              </span>
              <button 
                type="button"
                onClick={() => setBottomBarDismissed(true)} 
                className="text-mahsr-silver hover:text-mahsr-white text-xs px-2.5 py-1 rounded-md border border-mahsr-silver/30 font-mono"
              >
                {t('hideHud')}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
