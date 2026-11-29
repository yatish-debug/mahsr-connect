import React, { useState } from 'react';
import { useJourney } from '../context/JourneyContext';
import { api } from '../api/client';

export default function JudgeSimulatorDrawer() {
  const {
    isJudgeSimulatorOpen,
    toggleJudgeSimulator,
    bookingId,
    activeTrain,
    simulateTurnstileScan,
    currentStepperStep,
    setCurrentStepperStep,
    scanCheckpoint,
    setJourneyPhase,
    speakAnnouncement,
  } = useJourney();

  const [statusMessage, setStatusMessage] = useState('');
  const [loadingAction, setLoadingAction] = useState(null);

  const tId = activeTrain?.train_id || 'MAHSR-EX-101';
  const bId = bookingId || 'MAHSR-984210';

  const runSimulation = async (name, apiCall, customFollowup) => {
    setLoadingAction(name);
    setStatusMessage(`Triggering ${name}...`);
    try {
      const res = await apiCall();
      setStatusMessage(`✓ ${name} succeeded! Event pushed via SSE.`);
      if (customFollowup) customFollowup(res);
      setTimeout(() => setStatusMessage(''), 4000);
    } catch (err) {
      setStatusMessage(`Error: ${err.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <>
      {/* Floating Trigger Button in bottom-right */}
      <div className="fixed bottom-16 right-4 z-40">
        <button
          type="button"
          onClick={toggleJudgeSimulator}
          className="flex items-center space-x-2 px-3.5 py-2 rounded-lg bg-mahsr-obsidian border border-mahsr-gold text-mahsr-gold font-mono text-xs font-semibold uppercase tracking-wider shadow-xl hover:bg-mahsr-gold hover:text-mahsr-obsidian transit-ease"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Judge Simulator</span>
        </button>
      </div>

      {/* Simulator Modal Drawer */}
      {isJudgeSimulatorOpen && (
        <div
          onClick={toggleJudgeSimulator}
          className="fixed inset-0 bg-mahsr-obsidian/75 z-50 opacity-100 transition-opacity"
        />
      )}

      <div className={`fixed top-0 right-0 h-full w-full max-w-lg bg-mahsr-obsidian text-mahsr-alabaster border-l-2 border-mahsr-gold z-50 transform ${isJudgeSimulatorOpen ? 'translate-x-0' : 'translate-x-full'
        } transition-transform duration-300 ease-in-out p-6 overflow-y-auto shadow-2xl flex flex-col justify-between`}>

        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-mahsr-silver/30">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-mahsr-gold"></div>
              <div>
                <h3 className="font-semibold text-base text-mahsr-white tracking-wide">Hackathon Judge Simulator</h3>
                <span className="text-[10px] font-mono text-mahsr-gold uppercase">FastAPI Backend Automation Controller</span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleJudgeSimulator}
              className="p-1.5 rounded-lg border border-mahsr-silver/40 text-mahsr-silver hover:text-mahsr-white focus:outline-none"
            >
              ✕
            </button>
          </div>

          {/* Status Toast */}
          {statusMessage && (
            <div className="mb-4 p-3 rounded-lg bg-mahsr-white/10 text-mahsr-gold text-xs font-mono border border-mahsr-gold/60">
              {statusMessage}
            </div>
          )}

          <p className="text-xs text-mahsr-silver mb-6 leading-relaxed">
            Trigger real-time corridor events. These hit the FastAPI backend directly, broadcast through the Server-Sent Events (SSE) telemetry pipeline, trigger audio announcements, and update the UI live.
          </p>

          {/* 6 Simulation Actions (PRD Section 5 Rubric) */}
          <div className="space-y-3 font-mono">

            {/* 1. Departure Reminder */}
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSimulation('Departure Reminder', () => api.simulatorDepartureReminder(bId), () => {
                speakAnnouncement("Attention passengers: Your train departs in 30 minutes. Please proceed to security.");
              })}
              className="w-full p-3.5 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-crimson/20 border border-mahsr-silver/30 hover:border-mahsr-crimson text-left transit-ease flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-mahsr-white">1. Trigger Departure Reminder</div>
                <div className="text-[10px] text-mahsr-silver mt-0.5">T-30 min alert + security status via SSE</div>
              </div>
              <span className="text-mahsr-crimson font-bold text-sm">►</span>
            </button>

            {/* 2. Platform Change */}
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSimulation('Platform Reassignment', () => api.simulatorPlatformChange(tId, '04'))}
              className="w-full p-3.5 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-ruby/20 border border-mahsr-silver/30 hover:border-mahsr-ruby text-left transit-ease flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-mahsr-white">2. Trigger Platform Reassignment</div>
                <div className="text-[10px] text-mahsr-ruby mt-0.5">Reassigns track to Platform 04 & vocalizes PA audio</div>
              </div>
              <span className="text-mahsr-ruby font-bold text-sm">►</span>
            </button>

            {/* 3. Complete Boarding */}
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSimulation('Complete Boarding', () => api.simulatorCompleteBoarding(bId), () => {
                simulateTurnstileScan();
              })}
              className="w-full p-3.5 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-gold/20 border border-mahsr-silver/30 hover:border-mahsr-gold text-left transit-ease flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-mahsr-white">3. Complete Boarding (Journey Mode Transition)</div>
                <div className="text-[10px] text-mahsr-gold mt-0.5">Validates QR pass, switches to IN_TRANSIT & morphs HUD</div>
              </div>
              <span className="text-mahsr-gold font-bold text-sm">►</span>
            </button>

            {/* 4. Advance Telemetry */}
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSimulation('Advance Telemetry', () => api.simulatorAdvanceTelemetry(tId, 1, 5))}
              className="w-full p-3.5 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-white/10 border border-mahsr-silver/30 hover:border-mahsr-gold text-left transit-ease flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-mahsr-white">4. Advance Telemetry (+5m Delay)</div>
                <div className="text-[10px] text-mahsr-silver mt-0.5">Speed 320 km/h, updates live train position & ETA</div>
              </div>
              <span className="text-mahsr-gold font-bold text-sm">►</span>
            </button>

            {/* 5. Destination Approaching */}
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSimulation('Destination Approaching', () => api.simulatorDestinationApproaching(bId), () => {
                setJourneyPhase('ARRIVING');
                speakAnnouncement("Your destination is approaching. Prepare for left-side platform doors.");
              })}
              className="w-full p-3.5 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-gold/20 border border-mahsr-silver/30 hover:border-mahsr-gold text-left transit-ease flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-mahsr-white">5. Trigger Destination Approaching (Step 09)</div>
                <div className="text-[10px] text-mahsr-gold mt-0.5">T-5m alert, left doors & exit gate/taxi bay guidance</div>
              </div>
              <span className="text-mahsr-gold font-bold text-sm">►</span>
            </button>

            {/* 6. Reset Simulation */}
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSimulation('Reset Simulation State', () => api.simulatorReset())}
              className="w-full p-3.5 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-silver/20 border border-mahsr-silver/30 text-left transit-ease flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-mahsr-white">6. Reset Simulation State</div>
                <div className="text-[10px] text-mahsr-silver mt-0.5">Resets trains, platform overrides, and telemetry to nominal</div>
              </div>
              <span className="text-mahsr-silver font-bold text-sm">↺</span>
            </button>

            {/* 7. Interconnected Station QR Checkpoints Simulation (1 to 5) */}
            <div className="p-4 rounded-xl bg-mahsr-white/5 border border-mahsr-gold/40 space-y-2 mt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-mahsr-gold font-bold">Station QR Checkpoint Wayfinding</span>
                <span className="text-mahsr-white bg-mahsr-crimson px-2 py-0.5 rounded text-[10px]">
                  Step {currentStepperStep} of 5
                </span>
              </div>
              <p className="text-[11px] text-mahsr-silver font-sans">
                Advances passenger QR checkpoint progression. Automatically updates Wayfinding, plays station chimes, and vocalizes station PA instructions.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => scanCheckpoint(currentStepperStep)}
                  className="py-2.5 px-3 rounded-lg bg-mahsr-gold text-mahsr-obsidian text-xs font-semibold hover:bg-mahsr-gold/90 transit-ease"
                >
                  Scan Step {currentStepperStep}
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStepperStep(1)}
                  className="py-2.5 px-3 rounded-lg bg-mahsr-white/10 hover:bg-mahsr-white/20 text-mahsr-alabaster text-xs transit-ease border border-mahsr-silver/30"
                >
                  Reset to Step 1
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* Drawer Bottom Actions */}
        <div className="pt-6 border-t border-mahsr-silver/20">
          <button
            type="button"
            onClick={toggleJudgeSimulator}
            className="w-full py-2.5 bg-mahsr-gold text-mahsr-obsidian font-mono text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-mahsr-gold/90 transit-ease"
          >
            Close Simulator Panel
          </button>
        </div>

      </div>
    </>
  );
}
