import React from 'react';
import { useJourney } from '../context/JourneyContext';

export default function LiveTrainStatus() {
  const {
    stations,
    originCode,
    destCode,
    activeTrain,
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
  } = useJourney();

  const getStationName = (code) => {
    const found = stations.find(s => s.station_code === code);
    return found ? found.station_name : code;
  };

  const originName = getStationName(originCode);
  const destName = getStationName(destCode);

  const delayMins = liveStatus?.delay_minutes ?? 0;
  const isDelayed = delayMins > 0;
  
  const currentStationName = currentTransitStation?.station_name || liveStatus?.current_station_name || 'Mumbai (Bandra Kurla Complex)';
  const nextStationName = nextTransitStation?.station_name || liveStatus?.next_station || 'Thane';
  const currentSpeed = liveStatus?.speed_kmh ?? 320;
  const distanceAhead = liveStatus?.distance_to_next_km || 24;

  const totalStations = corridorRoute?.length || 12;
  const legProgress = transitMotion === 'HALTED' ? 0 : Math.max(0, Math.min(1, (20 - nextStationSeconds) / 20));
  const basePct = totalStations > 1 ? (transitStationIndex / (totalStations - 1)) * 100 : 0;
  const legPct = totalStations > 1 ? (1 / (totalStations - 1)) * 100 * (transitMotion === 'CRUISING' ? legProgress : 0) : 0;
  const progressPct = transitMotion === 'COMPLETED' ? 100 : Math.min(100, Math.max(0, basePct + legPct));

  return (
    <section id="live-status" className="bg-mahsr-alabaster text-mahsr-obsidian py-20 border-b border-mahsr-silver/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="flex items-center justify-between pb-6 mb-10 border-b border-mahsr-silver/40 flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-2.5 h-8 bg-mahsr-crimson rounded-full"></div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-mahsr-obsidian">Live Train Status</h2>
              <p className="text-xs text-mahsr-silver uppercase tracking-wider font-mono">
                Real-Time Corridor Telemetry & Schedule Variance Tracking (Synchronized with Journey Mode)
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 flex-wrap gap-2">
            <button
              type="button"
              onClick={skipToNextStation}
              className="px-3 py-1.5 rounded-lg bg-mahsr-obsidian text-mahsr-gold font-mono text-xs font-semibold hover:bg-mahsr-obsidian/90 border border-mahsr-gold/40 shadow-sm flex items-center space-x-1.5 transition-all"
              title="Fast-forward current corridor leg"
            >
              <span>Skip Leg</span>
              <span>⏩</span>
            </button>
            <button
              type="button"
              onClick={restartJourneySimulation}
              className="px-3 py-1.5 rounded-lg bg-mahsr-white text-mahsr-obsidian font-mono text-xs font-semibold hover:bg-mahsr-alabaster border border-mahsr-silver/40 shadow-sm flex items-center space-x-1.5 transition-all"
              title="Reset corridor progression to Mumbai BKC"
            >
              <span>Restart</span>
              <span>↺</span>
            </button>
            <span className={`px-2.5 py-1.5 rounded-md text-xs font-mono font-bold uppercase ${!isDelayed ? 'bg-mahsr-gold text-mahsr-obsidian' : 'bg-mahsr-silver/40 text-mahsr-obsidian'}`}>
              On Time
            </span>
            <span className={`px-2.5 py-1.5 rounded-md text-xs font-mono font-bold uppercase ${isDelayed ? 'bg-mahsr-ruby text-mahsr-alabaster' : 'bg-mahsr-silver/20 text-mahsr-silver'}`}>
              Delayed {isDelayed ? `(+${delayMins}m)` : ''}
            </span>
            <span className="px-2.5 py-1.5 rounded-md bg-mahsr-obsidian text-mahsr-alabaster text-xs font-mono font-bold uppercase">
              {transitMotion === 'HALTED' ? 'Station Dwell' : (transitMotion === 'COMPLETED' ? 'Journey Complete' : 'In Transit (320 km/h)')}
            </span>
          </div>
        </div>

        {/* 60-Second Auto-Cleanup Banner (when journey completed) */}
        {cleanupSeconds !== null && cleanupSeconds > 0 && (
          <div className="mb-8 p-4 rounded-xl bg-mahsr-gold/15 border-2 border-mahsr-gold flex items-center justify-between flex-wrap gap-4 shadow-md">
            <div className="flex items-center space-x-3">
              <span className="w-3 h-3 rounded-full bg-mahsr-gold animate-pulse"></span>
              <div>
                <h4 className="text-sm font-bold text-mahsr-obsidian font-mono uppercase">
                  Terminal Arrival Reached • Notifications Auto-Cleanup Active
                </h4>
                <p className="text-xs text-mahsr-obsidian/80">
                  All journey trip notifications and route telemetries will auto-clear in <span className="font-bold font-mono text-sm text-mahsr-crimson">{cleanupSeconds}s</span>.
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-36 bg-mahsr-silver/30 h-2.5 rounded-full overflow-hidden border border-mahsr-gold">
                <div 
                  className="bg-mahsr-crimson h-full transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${(cleanupSeconds / 60) * 100}%` }}
                ></div>
              </div>
              <span className="text-xs font-mono font-bold text-mahsr-crimson tabular-nums">{cleanupSeconds}s</span>
            </div>
          </div>
        )}

        {/* FR-C1: Unified 12-Station Corridor Telemetry Track */}
        <div className="bg-mahsr-white rounded-2xl p-6 sm:p-8 border border-mahsr-silver/40 shadow-lg mb-8 overflow-hidden">

          <div className="flex items-center justify-between mb-8 flex-wrap gap-3 pb-4 border-b border-mahsr-silver/20">
            <div>
              <span className="text-xs uppercase font-mono tracking-wider text-mahsr-silver block">Active Service Route Tracking:</span>
              <span className="text-lg font-bold text-mahsr-obsidian">
                {activeTrain?.train_name || 'Corridor Bullet Express Service'} #{activeTrain?.train_id || 'EX-101'}
              </span>
              <span className="text-xs font-mono text-mahsr-silver ml-3">
                ({originName} ➔ {destName})
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-lg text-xs font-mono font-semibold ${
                transitMotion === 'HALTED' 
                  ? 'bg-mahsr-crimson text-mahsr-white animate-pulse'
                  : (isDelayed ? 'bg-mahsr-ruby text-mahsr-alabaster' : 'bg-mahsr-gold text-mahsr-obsidian')
              }`}>
                <span className="w-2 h-2 rounded-full bg-current"></span>
                <span>
                  {transitMotion === 'HALTED' 
                    ? `Station Halt: ${haltSeconds}s Doors Open` 
                    : (transitMotion === 'COMPLETED' ? 'Terminal Destination Reached' : `Transit: ${currentSpeed} km/h`)}
                </span>
              </div>
            </div>
          </div>

          {/* Unified Breadcrumb Telemetry Strip */}
          <div className="py-4 px-6 bg-mahsr-alabaster/70 rounded-xl border border-mahsr-silver/30 mb-8 flex items-center justify-between flex-wrap gap-4 text-xs font-mono">
            <div className="flex items-center space-x-2">
              <span className="text-mahsr-silver uppercase">Current Station:</span>
              <span className="font-bold text-mahsr-obsidian text-sm">{currentStationName}</span>
              <span className="px-2 py-0.5 rounded bg-mahsr-obsidian text-mahsr-white text-[10px]">
                Leg {Math.min(totalStations, transitStationIndex + 1)} / {totalStations}
              </span>
            </div>

            <div className="text-mahsr-crimson font-bold text-sm hidden sm:block">
              ────────────────►
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-mahsr-silver uppercase">
                {transitMotion === 'HALTED' ? 'Halt Duration:' : (transitMotion === 'COMPLETED' ? 'Status:' : 'Next Waypoint:')}
              </span>
              <span className="font-bold text-mahsr-crimson text-sm">
                {transitMotion === 'COMPLETED' ? 'Completed' : (transitMotion === 'HALTED' ? `${haltSeconds}s remaining` : nextStationName)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-mahsr-silver uppercase">Countdown to Next:</span>
              <span className="font-bold text-mahsr-gold text-sm bg-mahsr-obsidian px-2.5 py-1 rounded tabular-nums">
                {transitMotion === 'HALTED' 
                  ? `${haltSeconds}s (Doors Open)` 
                  : (transitMotion === 'COMPLETED' ? 'Arrived (0s)' : `${nextStationSeconds}s (${distanceAhead} km)`)}
              </span>
            </div>
          </div>

          {/* Horizontal Station Progress Line with Dynamic Train Marker */}
          <div className="relative py-12 px-4 sm:px-8">

            {/* Background Corridor Track */}
            <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-2.5 bg-mahsr-silver/30 rounded-full"></div>
            
            {/* Completed Golden Track Portion */}
            <div 
              className="absolute left-6 top-1/2 -translate-y-1/2 h-2.5 bg-mahsr-gold rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `calc(${progressPct}% * 0.94)` }}
            ></div>

            {/* Moving Bullet Train Indicator */}
            <div 
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center z-30 transition-all duration-1000 ease-linear pointer-events-none"
              style={{ left: `calc(1.5rem + (100% - 3rem) * ${progressPct / 100})` }}
            >
              {/* Train Status Floating Badge */}
              <div className="mb-2 whitespace-nowrap px-2.5 py-1 rounded-md bg-mahsr-obsidian text-mahsr-gold text-[10px] font-mono font-bold shadow-lg border border-mahsr-gold/50 flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-mahsr-crimson animate-ping"></span>
                <span>
                  {transitMotion === 'HALTED' 
                    ? `HALTED (${haltSeconds}s)` 
                    : (transitMotion === 'COMPLETED' ? 'ARRIVED (SBT)' : `${currentSpeed} km/h`)}
                </span>
              </div>

              {/* Shinkansen Bullet Train Icon Node */}
              <div className="w-7 h-7 rounded-full bg-mahsr-crimson border-2 border-mahsr-white flex items-center justify-center shadow-lg ring-4 ring-mahsr-crimson/30">
                <svg className="w-4 h-4 text-mahsr-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z"/>
                </svg>
              </div>
            </div>

            {/* 12 Corridor Station Nodes */}
            <div className="relative flex items-center justify-between">
              {corridorRoute?.map((stn, idx) => {
                const isPassed = idx < transitStationIndex;
                const isCurrent = idx === transitStationIndex;
                const isNext = idx === transitStationIndex + 1;

                let nodeBg = 'bg-mahsr-white border-2 border-mahsr-silver text-mahsr-silver';
                let labelColor = 'text-mahsr-silver';
                let badgeText = 'Upcoming';
                let badgeBg = 'bg-mahsr-silver/20 text-mahsr-silver';

                if (isPassed) {
                  nodeBg = 'bg-mahsr-obsidian border-2 border-mahsr-gold text-mahsr-gold font-bold shadow';
                  labelColor = 'text-mahsr-obsidian font-semibold';
                  badgeText = idx === 0 ? 'Departed' : 'Passed';
                  badgeBg = 'bg-mahsr-gold/20 text-mahsr-obsidian border border-mahsr-gold/40';
                } else if (isCurrent) {
                  nodeBg = 'bg-mahsr-crimson border-2 border-mahsr-white text-mahsr-white font-bold ring-4 ring-mahsr-crimson/30 shadow-lg';
                  labelColor = 'text-mahsr-crimson font-bold';
                  badgeText = transitMotion === 'HALTED' ? `Halt (${haltSeconds}s)` : (transitMotion === 'COMPLETED' ? 'Arrived' : 'Departed');
                  badgeBg = 'bg-mahsr-crimson text-mahsr-white';
                } else if (isNext) {
                  nodeBg = 'bg-mahsr-gold border-2 border-mahsr-obsidian text-mahsr-obsidian font-bold shadow animate-pulse';
                  labelColor = 'text-mahsr-gold font-bold';
                  badgeText = `ETA: ${nextStationSeconds}s`;
                  badgeBg = 'bg-mahsr-obsidian text-mahsr-gold';
                }

                return (
                  <div key={stn.station_code || idx} className="flex flex-col items-center z-20">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono transition-all duration-300 ${nodeBg}`}>
                      {isPassed ? '✓' : (isCurrent ? '●' : idx + 1)}
                    </div>
                    
                    {/* Station Code & Name */}
                    <span className={`mt-2 text-xs font-mono ${labelColor} text-center`}>
                      {stn.station_code}
                    </span>
                    
                    {/* Compact badge */}
                    <span className={`px-1.5 py-0.5 mt-1 rounded text-[9px] font-mono whitespace-nowrap ${badgeBg}`}>
                      {badgeText}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Station Full Names Reference Grid */}
          <div className="mt-8 pt-6 border-t border-mahsr-silver/20 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-[11px] font-mono">
            {corridorRoute?.map((stn, idx) => {
              const isPassed = idx < transitStationIndex;
              const isCurrent = idx === transitStationIndex;
              const isNext = idx === transitStationIndex + 1;

              return (
                <div 
                  key={stn.station_code}
                  className={`p-2 rounded-lg border transition-all ${
                    isCurrent 
                      ? 'bg-mahsr-crimson/10 border-mahsr-crimson text-mahsr-crimson font-bold' 
                      : (isPassed 
                        ? 'bg-mahsr-gold/10 border-mahsr-gold/40 text-mahsr-obsidian' 
                        : (isNext 
                          ? 'bg-mahsr-obsidian/5 border-mahsr-gold text-mahsr-gold font-semibold' 
                          : 'border-mahsr-silver/20 text-mahsr-silver/80'))
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{stn.station_code}</span>
                    <span className="text-[9px] opacity-70">#{idx + 1}</span>
                  </div>
                  <div className="truncate text-[10px] mt-0.5">{stn.station_name}</div>
                </div>
              );
            })}
          </div>

        </div>

        {/* FR-C2 & FR-C3: Synchronized Spotlight Card & ATC Telemetry */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

          {/* Dedicated Spotlight Card (Synchronized with Journey Mode) */}
          <div className="lg:col-span-6 bg-mahsr-obsidian text-mahsr-alabaster rounded-2xl p-6 border border-mahsr-gold/60 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-mahsr-silver/30">
                <span className="text-xs uppercase font-mono tracking-wider text-mahsr-gold">
                  {transitMotion === 'COMPLETED' ? 'Terminal Destination' : (transitMotion === 'HALTED' ? 'Current Interchange Station' : 'Upcoming Station Waypoint')}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                  transitMotion === 'HALTED' ? 'bg-mahsr-crimson text-mahsr-white' : 'bg-mahsr-gold text-mahsr-obsidian'
                }`}>
                  {transitMotion === 'HALTED' ? `Halt: ${haltSeconds}s Doors Open` : (transitMotion === 'COMPLETED' ? 'Arrival Confirmed' : 'Live Tracking')}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-xs font-mono text-mahsr-silver uppercase block">
                    {transitMotion === 'COMPLETED' ? 'Arrived At' : (transitMotion === 'HALTED' ? 'Currently Halted At' : 'Approaching Waypoint')}
                  </span>
                  <span className="text-2xl sm:text-3xl font-bold text-mahsr-white tracking-wide">
                    {transitMotion === 'COMPLETED' ? currentStationName : (transitMotion === 'HALTED' ? currentStationName : nextStationName)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-mahsr-white/5 border border-mahsr-silver/20">
                    <span className="block text-[10px] uppercase font-mono text-mahsr-silver">Calculated ETA</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-mahsr-gold">
                      {transitMotion === 'HALTED' ? `${haltSeconds}s (Doors Open)` : (transitMotion === 'COMPLETED' ? 'Arrived' : `${nextStationSeconds}s`)}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-mahsr-white/5 border border-mahsr-silver/20">
                    <span className="block text-[10px] uppercase font-mono text-mahsr-silver">Distance Ahead</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-mahsr-alabaster">
                      {transitMotion === 'HALTED' || transitMotion === 'COMPLETED' ? '0 km' : `${distanceAhead} km`}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-mahsr-white/5 border border-mahsr-silver/20">
                    <span className="block text-[10px] uppercase font-mono text-mahsr-silver">Live Telemetry</span>
                    <span className="text-xl font-bold font-mono text-mahsr-crimson">
                      {currentSpeed} km/h
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-mahsr-silver/20 flex items-center justify-between text-xs font-mono text-mahsr-silver flex-wrap gap-2">
              <span>
                {transitMotion === 'HALTED' 
                  ? 'Dwell: 5s Platform Interchange In Progress' 
                  : (transitMotion === 'COMPLETED' ? 'Dwell: Final Passenger Disembarkation' : 'Dwell: 5 Seconds per Intermediate Station')}
              </span>
              <span className="text-mahsr-gold">
                {transitMotion === 'HALTED' ? 'Platform Doors: OPEN (Left Side)' : 'Optical Sensor Alignment: Locked'}
              </span>
            </div>
          </div>

          {/* Schedule Variance Strip & ATC Telemetry */}
          <div className="lg:col-span-6 bg-mahsr-white rounded-2xl p-6 border border-mahsr-silver/40 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-mahsr-silver/40">
                <span className="text-xs uppercase font-mono tracking-wider text-mahsr-crimson font-bold">Corridor Headway Dispatch</span>
                <span className="px-2 py-0.5 rounded-md bg-mahsr-obsidian text-mahsr-alabaster text-[10px] font-mono">Synchronized with Journey Mode</span>
              </div>

              {/* Mandatory Prompt String Banner */}
              <div className="p-4 rounded-xl bg-mahsr-obsidian text-mahsr-gold border border-mahsr-gold/40 font-mono text-xs mb-4">
                <div className="flex items-center space-x-2 font-bold mb-1">
                  <span className={`w-2 h-2 rounded-full ${isDelayed ? 'bg-mahsr-ruby' : 'bg-mahsr-gold'}`}></span>
                  <span>Active Corridor Dispatch Status:</span>
                </div>
                <div className="text-sm font-bold text-mahsr-white">
                  {`"Schedule Variance: +${String(delayMins).padStart(2, '0')} mins | Downstream Station ETAs Auto-Adjusted"`}
                </div>
              </div>

              <p className="text-xs text-mahsr-obsidian/80 leading-relaxed">
                Automated Train Control (ATC) algorithms continuously re-sync signal interlocks and station approach speeds. Telemetry between Live Train Status and Minimalist Journey Mode operates on a shared state engine, ensuring exact synchronization across station halts (5s), transit speeds (320 km/h), and reverse ETA countdowns.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 pt-3 border-t border-mahsr-silver/30 font-mono text-xs">
              <div className="text-mahsr-obsidian">
                <span className="text-mahsr-silver text-[10px] block">Downstream Adjustments:</span>
                <span className="font-semibold text-mahsr-gold tabular-nums">
                  {isDelayed ? `Adjusted (+${delayMins}m)` : 'Zero Drift (+0.0s)'}
                </span>
              </div>
              <div className="text-mahsr-obsidian">
                <span className="text-mahsr-silver text-[10px] block">Corridor Headway:</span>
                <span className="font-semibold text-mahsr-obsidian tabular-nums">180s Nominal (Moving Block)</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
