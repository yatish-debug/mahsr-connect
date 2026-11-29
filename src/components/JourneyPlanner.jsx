import React, { useState } from 'react';
import { useJourney } from '../context/JourneyContext';

export default function JourneyPlanner() {
  const {
    stations,
    originCode,
    setOriginCode,
    destCode,
    setDestCode,
    travelDate,
    setTravelDate,
    isSearching,
    searchCorridorTrains,
    swapStations,
    activeTrain,
    fares,
    distanceKm,
    switchCoach,
    t,
  } = useJourney();

  const [stopsExpanded, setStopsExpanded] = useState(false);

  const getStationName = (code) => {
    const found = stations.find(s => s.station_code === code);
    return found ? found.station_name : code;
  };

  const originName = getStationName(originCode);
  const destName = getStationName(destCode);

  const handleSearch = (e) => {
    e.preventDefault();
    searchCorridorTrains(originCode, destCode, travelDate);
  };

  const handleSelectClass = (coachName, coachNum) => {
    switchCoach(coachName, coachNum);
    const seatSection = document.getElementById('seat-booking');
    if (seatSection) {
      seatSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const intermediateStops = activeTrain?.intermediate_stops || [
    { station_name: 'Thane (THN)', arrival_time: '06:14', departure_time: '06:16', halt_mins: 2, platform: 'Platform 01' },
    { station_name: 'Virar (VRR)', arrival_time: '06:30', departure_time: '06:32', halt_mins: 2, platform: 'Platform 02' },
    { station_name: 'Surat (SRT)', arrival_time: '07:15', departure_time: '07:17', halt_mins: 2, platform: 'Platform 02' },
    { station_name: 'Vadodara (BDQ)', arrival_time: '07:45', departure_time: '07:47', halt_mins: 2, platform: 'Platform 03' },
  ];

  return (
    <div id="journey-planner" className="relative mt-4 bg-mahsr-alabaster text-mahsr-obsidian rounded-2xl p-6 sm:p-8 shadow-xl border border-mahsr-gold/60">
      
      {/* Journey Planner Header */}
      <div className="flex items-center justify-between pb-6 mb-6 border-b border-mahsr-silver/30 flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-2.5 h-8 bg-mahsr-crimson rounded-full"></div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-mahsr-obsidian">{t('plannerTitle')}</h2>
            <p className="text-xs text-mahsr-silver uppercase tracking-wider font-mono">{t('plannerSub')}</p>
          </div>
        </div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-mahsr-obsidian text-mahsr-gold text-xs font-mono rounded-lg border border-mahsr-gold/30">
          <span className="w-2 h-2 rounded-full bg-mahsr-gold"></span>
          <span>{t('realtimeTelemetry')} • {distanceKm} km</span>
        </div>
      </div>

      {/* FR-A1: Source-to-Destination Search Widget */}
      <div className="bg-mahsr-white p-5 rounded-xl border border-mahsr-silver/30 shadow-sm mb-6">
        <form onSubmit={handleSearch} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          
          {/* Origin Station Dropdown */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1.5">
              {t('originStation')} <span className="text-mahsr-crimson">*</span>
            </label>
            <div className="relative">
              <select 
                id="origin-station-select"
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
                className="w-full h-12 pl-3 pr-8 bg-mahsr-alabaster border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson focus:border-transparent font-medium cursor-pointer"
              >
                {stations.length > 0 ? (
                  stations.map((s) => (
                    <option key={s.station_code} value={s.station_code}>
                      {s.station_name} ({s.station_code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="BKC">Mumbai BKC (BKC)</option>
                    <option value="THN">Thane (THN)</option>
                    <option value="VRR">Virar (VRR)</option>
                    <option value="BSR">Boisar (BSR)</option>
                    <option value="VPI">Vapi (VPI)</option>
                    <option value="BLM">Bilimora (BLM)</option>
                    <option value="SRT">Surat (SRT)</option>
                    <option value="BRC">Bharuch (BRC)</option>
                    <option value="BDQ">Vadodara (BDQ)</option>
                    <option value="AND">Anand (AND)</option>
                    <option value="ADI">Ahmedabad (ADI)</option>
                    <option value="SBT">Sabarmati (SBT)</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Swap Stations Button */}
          <div className="lg:col-span-1 flex justify-center">
            <button 
              type="button" 
              onClick={swapStations}
              aria-label="Swap origin and destination stations" 
              className="w-12 h-12 rounded-full bg-mahsr-obsidian text-mahsr-gold hover:bg-mahsr-crimson hover:text-mahsr-white border border-mahsr-silver/30 flex items-center justify-center transit-ease focus:outline-none shadow"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>
              </svg>
            </button>
          </div>

          {/* Destination Station Dropdown */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1.5">
              {t('destinationStation')} <span className="text-mahsr-crimson">*</span>
            </label>
            <div className="relative">
              <select 
                id="destination-station-select"
                value={destCode}
                onChange={(e) => setDestCode(e.target.value)}
                className="w-full h-12 pl-3 pr-8 bg-mahsr-alabaster border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson focus:border-transparent font-medium cursor-pointer"
              >
                {stations.length > 0 ? (
                  stations.map((s) => (
                    <option key={s.station_code} value={s.station_code}>
                      {s.station_name} ({s.station_code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="ADI">Ahmedabad (ADI)</option>
                    <option value="SBT">Sabarmati (SBT)</option>
                    <option value="AND">Anand (AND)</option>
                    <option value="BDQ">Vadodara (BDQ)</option>
                    <option value="BRC">Bharuch (BRC)</option>
                    <option value="SRT">Surat (SRT)</option>
                    <option value="BLM">Bilimora (BLM)</option>
                    <option value="VPI">Vapi (VPI)</option>
                    <option value="BSR">Boisar (BSR)</option>
                    <option value="VRR">Virar (VRR)</option>
                    <option value="THN">Thane (THN)</option>
                    <option value="BKC">Mumbai BKC (BKC)</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Travel Date Input */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-mahsr-obsidian mb-1.5">
              {t('travelDate')}
            </label>
            <input 
              type="date" 
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="w-full h-12 px-3 bg-mahsr-alabaster border border-mahsr-silver text-mahsr-obsidian text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-mahsr-crimson font-mono cursor-pointer"
            />
          </div>

          {/* Search Trains CTA Button */}
          <div className="lg:col-span-3">
            <button 
              type="submit" 
              disabled={isSearching}
              className="w-full h-12 px-6 bg-mahsr-crimson hover:bg-mahsr-ruby text-mahsr-white font-semibold text-sm uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 transit-ease shadow focus:outline-none focus:ring-2 focus:ring-mahsr-ruby disabled:opacity-75"
            >
              <svg className={`w-4 h-4 ${isSearching ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isSearching ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                )}
              </svg>
              <span>{isSearching ? t('searching') : t('searchTrains')}</span>
            </button>
          </div>

        </form>
      </div>

      {/* FR-A2: Route Result Card */}
      <div id="route-result-card" className="bg-mahsr-obsidian text-mahsr-alabaster rounded-xl p-6 border border-mahsr-silver/30">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-mahsr-silver/20 gap-4">
          <div>
            <div className="flex items-center space-x-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-mahsr-crimson text-mahsr-white">
                {activeTrain?.train_id || 'MAHSR-EX-101'}
              </span>
              <span className="text-xs font-mono text-mahsr-silver">
                {activeTrain?.train_name || 'High-Speed Shinkansen Class'}
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-mahsr-white tracking-wide">
              <span>{originName}</span>
              <span className="text-mahsr-gold mx-2">────►</span>
              <span>{destName}</span>
            </div>
          </div>

          {/* Departure / Duration / Arrival Readout Slots */}
          <div className="grid grid-cols-3 gap-4 sm:gap-8 bg-mahsr-white/5 p-4 rounded-lg border border-mahsr-silver/20 text-center">
            <div>
              <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('departure')}</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-mahsr-white">
                {activeTrain?.departure_time || '06:00'}
              </span>
              <span className="block text-[10px] text-mahsr-silver font-mono">
                Platform {activeTrain?.assigned_platform || '02'}
              </span>
            </div>
            <div className="border-x border-mahsr-silver/20 px-3">
              <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('duration')}</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-mahsr-gold">
                {activeTrain?.duration || '2h 07m'}
              </span>
              <span className="block text-[10px] text-mahsr-silver font-mono">Non-Stop Express</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('arrival')}</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-mahsr-white">
                {activeTrain?.arrival_time || '08:07'}
              </span>
              <span className="block text-[10px] text-mahsr-silver font-mono">
                Platform {activeTrain?.assigned_platform || '01'}
              </span>
            </div>
          </div>
        </div>

        {/* Intermediate Stops Accordion Toggle */}
        <div className="pt-4">
          <button 
            type="button"
            onClick={() => setStopsExpanded(prev => !prev)}
            className="w-full flex items-center justify-between py-2 text-xs font-mono uppercase tracking-wider text-mahsr-gold hover:text-mahsr-alabaster transit-ease focus:outline-none"
          >
            <span className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-mahsr-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
              </svg>
              <span>{t('intermediateStops')} ({stopsExpanded ? 'Collapse' : 'Expand'})</span>
            </span>
            <svg className={`w-4 h-4 transform transit-ease text-mahsr-gold ${stopsExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </button>

          {/* Vertical Timeline */}
          {stopsExpanded && (
            <div className="mt-4 pt-4 border-t border-mahsr-silver/20 pl-4">
              <div className="relative border-l-2 border-mahsr-silver/40 pl-6 space-y-6">
                {intermediateStops.map((stop, idx) => (
                  <div key={idx} className="relative">
                    <div className={`absolute -left-[31px] top-1 w-3 h-3 rounded-full border-2 border-mahsr-obsidian ${
                      idx === 0 ? 'bg-mahsr-gold' : idx === intermediateStops.length - 1 ? 'bg-mahsr-crimson' : 'bg-mahsr-silver'
                    }`}></div>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-semibold text-sm text-mahsr-white">
                        Stop {String(idx + 1).padStart(2, '0')}: {stop.station_name}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-mahsr-silver">
                        Arr: {stop.arrival_time} | Dep: {stop.departure_time} | {stop.halt_mins ? `${stop.halt_mins}m stop` : 'Halt'} | {stop.platform || 'Platform --'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* FR-A3: Class & Fare Comparison (Side-by-Side Blocks) */}
        <div className="mt-8 pt-6 border-t border-mahsr-silver/20">
          <div className="text-xs uppercase font-mono tracking-wider text-mahsr-silver mb-4">{t('classFareComp')}</div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Executive / Business Class */}
            <div className="rounded-xl border-2 border-mahsr-gold bg-mahsr-obsidian p-5 relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 bg-mahsr-gold text-mahsr-obsidian text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-bl-lg">
                Executive Luxury
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <span className="w-3 h-3 rounded-full bg-mahsr-gold"></span>
                  <h3 className="text-lg font-bold text-mahsr-white">{t('execClass')}</h3>
                </div>
                <p className="text-xs text-mahsr-silver mb-4">{t('execDesc')}</p>
                
                <div className="flex items-baseline space-x-2 my-4">
                  <span className="text-xs font-mono text-mahsr-silver">Fare:</span>
                  <span className="text-3xl font-bold font-mono tabular-nums text-mahsr-gold">
                    ₹ {fares?.EXECUTIVE ? fares.EXECUTIVE.toLocaleString() : '---'}
                  </span>
                  <span className="text-[10px] text-mahsr-silver font-mono">{t('perPassenger')}</span>
                </div>

                <ul className="space-y-1.5 text-xs text-mahsr-alabaster font-mono border-t border-mahsr-silver/20 pt-3">
                  <li className="flex items-center space-x-2">
                    <span className="text-mahsr-gold">✓</span>
                    <span>Complimentary Gourmet Cuisine</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="text-mahsr-gold">✓</span>
                    <span>Station Lounge Priority Access</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="text-mahsr-gold">✓</span>
                    <span>Dedicated Baggage Racks</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6">
                <button 
                  type="button"
                  onClick={() => handleSelectClass('Executive Coach', 1)}
                  className="block w-full py-2.5 text-center bg-mahsr-gold hover:bg-mahsr-gold/90 text-mahsr-obsidian font-semibold text-xs uppercase tracking-wider rounded-lg transit-ease"
                >
                  {t('selectExec')}
                </button>
              </div>
            </div>

            {/* Standard Class */}
            <div className="rounded-xl border border-mahsr-silver/50 bg-mahsr-obsidian p-5 relative flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <span className="w-3 h-3 rounded-full bg-mahsr-silver"></span>
                  <h3 className="text-lg font-bold text-mahsr-white">{t('stdClass')}</h3>
                </div>
                <p className="text-xs text-mahsr-silver mb-4">{t('stdDesc')}</p>
                
                <div className="flex items-baseline space-x-2 my-4">
                  <span className="text-xs font-mono text-mahsr-silver">Fare:</span>
                  <span className="text-3xl font-bold font-mono tabular-nums text-mahsr-alabaster">
                    ₹ {fares?.STANDARD ? fares.STANDARD.toLocaleString() : '---'}
                  </span>
                  <span className="text-[10px] text-mahsr-silver font-mono">{t('perPassenger')}</span>
                </div>

                <ul className="space-y-1.5 text-xs text-mahsr-alabaster font-mono border-t border-mahsr-silver/20 pt-3">
                  <li className="flex items-center space-x-2">
                    <span className="text-mahsr-silver">✓</span>
                    <span>High-Speed Wi-Fi Connectivity</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="text-mahsr-silver">✓</span>
                    <span>Overhead Ergonomic Luggage Storage</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="text-mahsr-silver">✓</span>
                    <span>Infotainment Screen Access</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6">
                <button 
                  type="button"
                  onClick={() => handleSelectClass('Standard Coach 1', 2)}
                  className="block w-full py-2.5 text-center bg-mahsr-silver hover:bg-mahsr-white text-mahsr-obsidian font-semibold text-xs uppercase tracking-wider rounded-lg transit-ease"
                >
                  {t('selectStd')}
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
