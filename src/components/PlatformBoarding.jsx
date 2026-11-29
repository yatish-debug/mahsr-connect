import React from 'react';
import { useJourney } from '../context/JourneyContext';

export default function PlatformBoarding() {
  const {
    boardingInfo,
    platformOverrideAlert,
    selectedCoachId,
    t,
  } = useJourney();

  const assignedPlatform = platformOverrideAlert?.new_platform || boardingInfo?.assigned_platform || '02';
  const oldPlatform = platformOverrideAlert?.old_platform || '01';
  const boardingGate = boardingInfo?.boarding_gate || 'Gate 04';
  const boardingTime = boardingInfo?.boarding_time || '05:45';
  const coachStoppingZone = boardingInfo?.coach_stopping_zone || 'Zone A1';

  return (
    <section id="platform-boarding" className="bg-mahsr-obsidian text-mahsr-alabaster py-20 border-b border-mahsr-silver/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* FR-D2: Dynamic Platform-Change Alert Banner */}
        <div className="mb-10 p-5 rounded-2xl bg-mahsr-ruby text-mahsr-alabaster border border-mahsr-crimson shadow-xl flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 rounded-full bg-mahsr-obsidian text-mahsr-alabaster flex items-center justify-center flex-shrink-0 border border-mahsr-crimson">
              <svg className="w-5 h-5 text-mahsr-alabaster" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-mahsr-alabaster/80 font-bold">{t('urgentNotice')}</div>
              <div className="text-sm sm:text-base font-bold tracking-wide text-mahsr-alabaster">
                {platformOverrideAlert?.banner_text || `"PLATFORM REASSIGNMENT: ${t('platformChangedFrom')} [ ${oldPlatform} ] → [ ${assignedPlatform} ] — Station Navigation Routing Updated"`}
              </div>
            </div>
          </div>
          <a href="#station-nav" className="px-4 py-2 rounded-lg bg-mahsr-obsidian hover:bg-mahsr-obsidian/90 text-mahsr-gold font-mono text-xs font-semibold uppercase tracking-wider transit-ease shadow border border-mahsr-gold/30">
            View Re-routed Wayfinding
          </a>
        </div>

        {/* Section Header */}
        <div className="flex items-center justify-between pb-6 mb-10 border-b border-mahsr-silver/30 flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-2.5 h-8 bg-mahsr-crimson rounded-full"></div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-mahsr-white">{t('platformTitle')}</h2>
              <p className="text-xs text-mahsr-silver uppercase tracking-wider font-mono">{t('platformSub')}</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-lg bg-mahsr-white/5 border border-mahsr-gold/50 text-mahsr-gold text-xs font-mono">
            Precision Door Alignment: Active
          </span>
        </div>

        {/* Boarding Intelligence Card */}
        <div className="bg-mahsr-white text-mahsr-obsidian rounded-2xl p-6 sm:p-8 border border-mahsr-silver/40 shadow-xl mb-8">

          <div className="text-xs uppercase font-mono tracking-wider text-mahsr-silver mb-4">Boarding Intelligence Telemetry:</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">

            {/* Column 1: Assigned Platform */}
            <div className="p-5 rounded-xl bg-mahsr-alabaster border border-mahsr-crimson/40">
              <span className="block text-xs uppercase font-mono text-mahsr-silver">{t('assignedPlatform')}</span>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-crimson">{assignedPlatform}</span>
                <span className="text-xs font-mono text-mahsr-silver">Track A</span>
              </div>
              <span className="block text-[11px] font-mono text-mahsr-silver mt-2">Elevator & Escalator Access</span>
            </div>

            {/* Column 2: Boarding Gate */}
            <div className="p-5 rounded-xl bg-mahsr-alabaster border border-mahsr-silver/40">
              <span className="block text-xs uppercase font-mono text-mahsr-silver">{t('boardingGate')}</span>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-obsidian">{boardingGate}</span>
              </div>
              <span className="block text-[11px] font-mono text-mahsr-gold font-bold mt-2">Optical Turnstile Active</span>
            </div>

            {/* Column 3: Boarding Time */}
            <div className="p-5 rounded-xl bg-mahsr-alabaster border border-mahsr-silver/40">
              <span className="block text-xs uppercase font-mono text-mahsr-silver">{t('boardingTime')}</span>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-obsidian">{boardingTime}</span>
              </div>
              <span className="block text-[11px] font-mono text-mahsr-silver mt-2">Status: Scheduled</span>
            </div>

            {/* Column 4: Coach Stopping Zone */}
            <div className="p-5 rounded-xl bg-mahsr-obsidian text-mahsr-alabaster border border-mahsr-gold">
              <span className="block text-xs uppercase font-mono text-mahsr-gold font-bold">{t('coachStoppingZone')}</span>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-mahsr-gold">{coachStoppingZone}</span>
              </div>
              <span className="block text-[11px] font-mono text-mahsr-silver mt-2">Aligned with Train Car {selectedCoachId}</span>
            </div>

          </div>

          {/* Visual Platform Coach-Stopping Strip */}
          <div className="mt-8 pt-6 border-t border-mahsr-silver/30">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <span className="text-xs uppercase font-mono tracking-wider text-mahsr-obsidian font-bold">{t('platformZones')}</span>
              <span className="text-xs font-mono text-mahsr-silver">Platform Level 02</span>
            </div>

            <div className="grid grid-cols-6 gap-2 text-center font-mono">
              <div className="p-3 rounded-lg border border-mahsr-silver/40 bg-mahsr-alabaster">
                <span className="block text-xs font-bold text-mahsr-obsidian">Zone 01</span>
                <span className="text-[10px] text-mahsr-silver">Locomotive</span>
              </div>

              <div className="p-3 rounded-lg border border-mahsr-silver/40 bg-mahsr-alabaster">
                <span className="block text-xs font-bold text-mahsr-obsidian">Zone 02</span>
                <span className="text-[10px] text-mahsr-silver">Car 01</span>
              </div>

              {/* Active Coach Zone Highlighted in Gold */}
              <div className="p-3 rounded-lg border border-mahsr-gold bg-mahsr-obsidian text-mahsr-gold relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-mahsr-gold text-mahsr-obsidian text-[8px] font-bold">
                  {t('yourCoach')}
                </div>
                <span className="block text-xs font-bold text-mahsr-gold">{coachStoppingZone}</span>
                <span className="text-[10px] text-mahsr-white">{t('coachStoppingZone')}</span>
              </div>

              <div className="p-3 rounded-lg border border-mahsr-silver/40 bg-mahsr-alabaster">
                <span className="block text-xs font-bold text-mahsr-obsidian">Zone 04</span>
                <span className="text-[10px] text-mahsr-silver">Car 03</span>
              </div>

              <div className="p-3 rounded-lg border border-mahsr-silver/40 bg-mahsr-alabaster">
                <span className="block text-xs font-bold text-mahsr-obsidian">Zone 05</span>
                <span className="text-[10px] text-mahsr-silver">Car 04</span>
              </div>

              <div className="p-3 rounded-lg border border-mahsr-silver/40 bg-mahsr-alabaster">
                <span className="block text-xs font-bold text-mahsr-obsidian">Zone 06</span>
                <span className="text-[10px] text-mahsr-silver">Rear Cab</span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-mahsr-silver">
              <span>◄ Concourse Escalator A</span>
              <span>Platform Elevator Center</span>
              <span>Concourse Escalator B ►</span>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
