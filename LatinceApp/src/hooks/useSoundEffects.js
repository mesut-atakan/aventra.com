import { useCallback, useRef } from 'react';

function playTone(audioContext, frequency, duration = 0.1, type = 'sine') {
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.value = 0.05;

  osc.connect(gain);
  gain.connect(audioContext.destination);

  const now = audioContext.currentTime;
  osc.start(now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.stop(now + duration);
}

export function useSoundEffects() {
  const audioRef = useRef(null);

  const ensureContext = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new window.AudioContext();
    }
    return audioRef.current;
  }, []);

  const playCorrect = useCallback(() => {
    const context = ensureContext();
    playTone(context, 660, 0.08, 'triangle');
    setTimeout(() => playTone(context, 880, 0.12, 'triangle'), 80);
  }, [ensureContext]);

  const playWrong = useCallback(() => {
    const context = ensureContext();
    playTone(context, 220, 0.15, 'sawtooth');
  }, [ensureContext]);

  return { playCorrect, playWrong };
}
