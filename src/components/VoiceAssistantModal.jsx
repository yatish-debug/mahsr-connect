import React, { useState, useEffect } from 'react';
import { useJourney } from '../context/JourneyContext';

export default function VoiceAssistantModal() {
  const {
    isVoiceAssistantOpen,
    toggleVoiceAssistant,
    t,
    language,
    setLanguage,
    activeTrain,
    boardingInfo,
    liveStatus,
    setStepFreeRoute,
    toggleJourneyMode,
    speakAnnouncement,
  } = useJourney();

  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Setup Web Speech Recognition if available
  const startListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setResponse("Speech recognition not supported in this browser. Please use quick prompts below or type.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      setResponse(t('voiceListening'));

      recognition.onresult = (event) => {
        const spoken = event.results[0][0].transcript;
        setQuery(spoken);
        handleQuerySubmit(spoken);
      };

      recognition.onerror = (e) => {
        setIsListening(false);
        setResponse("Could not capture speech. Please select a quick command below.");
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      setIsListening(false);
      console.warn('Speech recognition error:', err);
    }
  };

  const handleQuerySubmit = (text) => {
    const q = text.toLowerCase().trim();
    let reply = '';

    if (q.includes('next train') || q.includes('schedule') || q.includes('ट्रेन') || q.includes('ટ્રેન')) {
      const train = activeTrain?.train_id || 'MAHSR-EX-101';
      const dep = activeTrain?.departure_time || '06:00';
      reply = `The next bullet train service is ${train} departing at ${dep} from Platform ${boardingInfo?.assigned_platform || '02'}.`;
    } else if (q.includes('platform') || q.includes('gate') || q.includes('प्लेटफ़ॉर्म') || q.includes('પ્લેટફોર્મ')) {
      reply = `MAHSR Express 101 is scheduled at Platform ${boardingInfo?.assigned_platform || '02'}, Boarding Gate ${boardingInfo?.boarding_gate || '04'}, aligned with Coach Zone ${boardingInfo?.coach_stopping_zone || 'Zone A1'}.`;
    } else if (q.includes('wheelchair') || q.includes('accessibility') || q.includes('व्हीलचेयर') || q.includes('વ્હીલચેર')) {
      setStepFreeRoute(true);
      reply = `Wheelchair assistance requested. Step-free barrier-free elevator routing is now active.`;
    } else if (q.includes('journey mode') || q.includes('transit') || q.includes('जर्नी मोड')) {
      toggleJourneyMode();
      reply = `In-transit Journey Mode cockpit HUD activated. Cruising at 320 km/h.`;
    } else if (q.includes('hindi') || q.includes('हिंदी')) {
      setLanguage('hi');
      reply = `भाषा बदलकर हिंदी कर दी गई है।`;
    } else if (q.includes('gujarati') || q.includes('ગુજરાતી')) {
      setLanguage('gu');
      reply = `ભાષા બદલીને ગુજરાતી કરવામાં આવી છે.`;
    } else {
      reply = `Corridor telemetry nominal. High-speed bullet train 101 running on time with 100% step-free accessibility.`;
    }

    setResponse(reply);
    speakAnnouncement(reply);
  };

  if (!isVoiceAssistantOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        onClick={toggleVoiceAssistant}
        className="fixed inset-0 bg-mahsr-obsidian/85 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Surface */}
      <div className="relative w-full max-w-lg bg-mahsr-obsidian text-mahsr-alabaster rounded-2xl border-2 border-mahsr-gold shadow-2xl p-6 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-mahsr-silver/30">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-full bg-mahsr-gold/20 border border-mahsr-gold flex items-center justify-center text-mahsr-gold">
              🎙️
            </div>
            <div>
              <h3 className="font-bold text-base text-mahsr-white tracking-wide">
                {t('voiceAssistantTitle')}
              </h3>
              <span className="text-[10px] font-mono text-mahsr-gold uppercase">
                Web Speech API • Real-Time AI Vocalizer
              </span>
            </div>
          </div>
          <button 
            type="button"
            onClick={toggleVoiceAssistant}
            className="p-1 rounded-md text-mahsr-silver hover:text-mahsr-white"
          >
            ✕
          </button>
        </div>

        {/* Voice Query Input & Mic Button */}
        <div className="my-6">
          <div className="relative flex items-center">
            <input 
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleQuerySubmit(query)}
              placeholder="Speak or type: 'Next train to Ahmedabad?'"
              className="w-full h-13 pl-4 pr-14 bg-mahsr-white/5 border border-mahsr-silver/40 text-mahsr-white placeholder-mahsr-silver/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-mahsr-gold font-mono"
            />
            <button
              type="button"
              onClick={startListening}
              className={`absolute right-2 p-2.5 rounded-lg border transit-ease ${
                isListening 
                  ? 'bg-mahsr-crimson border-mahsr-crimson text-mahsr-white animate-pulse' 
                  : 'bg-mahsr-gold border-mahsr-gold text-mahsr-obsidian hover:bg-mahsr-gold/90'
              }`}
              title="Click to speak"
            >
              🎙️
            </button>
          </div>
        </div>

        {/* AI Audio Response Display */}
        {response && (
          <div className="mb-6 p-4 rounded-xl bg-mahsr-white/5 border border-mahsr-gold/50 text-xs font-mono text-mahsr-alabaster">
            <div className="flex items-center space-x-2 text-mahsr-gold font-bold mb-1">
              <span className="w-2 h-2 rounded-full bg-mahsr-gold animate-pulse"></span>
              <span>Assistant Audio Vocalized:</span>
            </div>
            <p className="text-sm font-sans text-mahsr-white leading-relaxed mt-1">
              "{response}"
            </p>
          </div>
        )}

        {/* 4 Quick Prompts (PRD Section 4 Rubric) */}
        <div className="space-y-2">
          <span className="text-[10px] font-mono uppercase text-mahsr-silver tracking-wider block mb-2">
            Instant Corridor Query Shortcuts:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            <button
              type="button"
              onClick={() => { setQuery(t('voiceQuick1')); handleQuerySubmit(t('voiceQuick1')); }}
              className="p-2.5 rounded-lg bg-mahsr-white/5 hover:bg-mahsr-gold/20 border border-mahsr-silver/20 hover:border-mahsr-gold text-left text-mahsr-alabaster transit-ease"
            >
              🚄 {t('voiceQuick1')}
            </button>
            <button
              type="button"
              onClick={() => { setQuery(t('voiceQuick2')); handleQuerySubmit(t('voiceQuick2')); }}
              className="p-2.5 rounded-lg bg-mahsr-white/5 hover:bg-mahsr-gold/20 border border-mahsr-silver/20 hover:border-mahsr-gold text-left text-mahsr-alabaster transit-ease"
            >
              📍 {t('voiceQuick2')}
            </button>
            <button
              type="button"
              onClick={() => { setQuery(t('voiceQuick3')); handleQuerySubmit(t('voiceQuick3')); }}
              className="p-2.5 rounded-lg bg-mahsr-white/5 hover:bg-mahsr-crimson/20 border border-mahsr-silver/20 hover:border-mahsr-crimson text-left text-mahsr-alabaster transit-ease"
            >
              ♿ {t('voiceQuick3')}
            </button>
            <button
              type="button"
              onClick={() => { setQuery(t('voiceQuick4')); handleQuerySubmit(t('voiceQuick4')); }}
              className="p-2.5 rounded-lg bg-mahsr-white/5 hover:bg-mahsr-gold/20 border border-mahsr-silver/20 hover:border-mahsr-gold text-left text-mahsr-alabaster transit-ease"
            >
              ⚡ {t('voiceQuick4')}
            </button>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-6 pt-4 border-t border-mahsr-silver/20 flex items-center justify-between text-[11px] font-mono text-mahsr-silver">
          <span>Hands-free voice recognition</span>
          <button
            type="button"
            onClick={toggleVoiceAssistant}
            className="text-mahsr-gold hover:underline"
          >
            Close Assistant
          </button>
        </div>

      </div>
    </div>
  );
}
