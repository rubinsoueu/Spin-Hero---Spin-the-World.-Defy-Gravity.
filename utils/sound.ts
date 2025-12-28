// Simple Web Audio API Synthesizer
// This avoids the need for loading external mp3/wav files

let audioCtx: AudioContext | null = null;

const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

export const playSound = (type: 'bump' | 'gravity' | 'win' | 'lose' | 'jump', intensity: number = 1) => {
  const ctx = initAudio();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  const now = ctx.currentTime;

  switch (type) {
    case 'bump':
      // Short, low thud
      osc.type = 'triangle';
      // Pitch correlates slightly with intensity, but stays low
      osc.frequency.setValueAtTime(80 + (intensity * 20), now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
      
      // Volume based on intensity (0 to 1)
      const vol = Math.min(intensity, 1) * 0.5;
      gainNode.gain.setValueAtTime(vol, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      
      osc.start(now);
      osc.stop(now + 0.1);
      break;

    case 'gravity':
      // Sci-fi "whoosh"
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.2);
      
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.linearRampToValueAtTime(0, now + 0.3);
      
      osc.start(now);
      osc.stop(now + 0.3);
      break;

    case 'jump':
      // Springy "boing" / laser sound
      osc.type = 'square';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(600, now + 0.1);
      
      // Filter for a more rounded sound
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1000;
      osc.disconnect();
      osc.connect(filter);
      filter.connect(gainNode);

      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      
      osc.start(now);
      osc.stop(now + 0.15);
      break;

    case 'win':
      // High arpeggio
      playNote(ctx, 523.25, now, 0.1); // C5
      playNote(ctx, 659.25, now + 0.1, 0.1); // E5
      playNote(ctx, 783.99, now + 0.2, 0.2); // G5
      playNote(ctx, 1046.50, now + 0.3, 0.4); // C6
      break;

    case 'lose':
      // Dissonant slide down
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(50, now + 0.5);
      
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.linearRampToValueAtTime(0, now + 0.5);
      
      osc.start(now);
      osc.stop(now + 0.5);
      break;
  }
};

const playNote = (ctx: AudioContext, freq: number, time: number, duration: number) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.type = 'sine';
  osc.frequency.value = freq;
  
  gain.gain.setValueAtTime(0.2, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
  
  osc.start(time);
  osc.stop(time + duration);
};