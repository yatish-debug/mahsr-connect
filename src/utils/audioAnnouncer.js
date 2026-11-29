// Web Audio API Station Chime + Web Speech API PA Vocalizer

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Play authentic Shinkansen / High-Speed Rail Station 3-Tone Chime
export function playStationChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [
      { freq: 523.25, time: 0, duration: 0.25 },     // C5
      { freq: 659.25, time: 0.22, duration: 0.25 },  // E5
      { freq: 783.99, time: 0.44, duration: 0.5 },   // G5
    ];

    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.time);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + n.time);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + n.time + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.time + n.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + n.time);
      osc.stop(ctx.currentTime + n.time + n.duration);
    });
  } catch (err) {
    console.warn('Audio chime notice:', err);
  }
}

// Speak announcement using Web Speech API SpeechSynthesis
export function speakAnnouncement(text, lang = 'en') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;

  try {
    // Play station chime first
    playStationChime();

    // Cancel any previous utterance to avoid queue jamming
    window.speechSynthesis.cancel();

    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      // Select voice based on language
      if (lang === 'hi') {
        utterance.lang = 'hi-IN';
      } else if (lang === 'gu') {
        utterance.lang = 'gu-IN';
      } else {
        utterance.lang = 'en-IN';
      }

      window.speechSynthesis.speak(utterance);
    }, 600);
  } catch (err) {
    console.warn('Speech synthesis notice:', err);
  }
}
