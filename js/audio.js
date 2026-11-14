// Synthesised radio sound via Web Audio. No streams: just
//   noise  -> bandpass(2.4kHz)            -> nGain  (static hiss)
//   saw+tri -> lowpass(700Hz, 2Hz LFO wobble) -> sGain (station "drone")
// The tuner cross-fades between the two by signal strength.

export function createRadioAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();

  // 2s of white noise, looped.
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource(); noise.buffer = buf; noise.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.6;
  const nGain = ac.createGain(); nGain.gain.value = 0;
  noise.connect(bp).connect(nGain).connect(ac.destination);
  noise.start();

  // Two oscillators a fifth apart through a wobbling low-pass.
  const osc = ac.createOscillator(), osc2 = ac.createOscillator();
  osc.type = 'sawtooth'; osc2.type = 'triangle';
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  const lfo = ac.createOscillator(), lfoGain = ac.createGain();
  lfo.frequency.value = 2; lfoGain.gain.value = 300;
  lfo.connect(lfoGain).connect(lp.frequency); lfo.start();
  const sGain = ac.createGain(); sGain.gain.value = 0;
  osc.connect(lp); osc2.connect(lp); lp.connect(sGain).connect(ac.destination);
  osc.start(); osc2.start();

  return {
    ac,
    /** strength 0..1; tone = base pitch (Hz) of nearest station. */
    update(strength, tone) {
      const now = ac.currentTime;
      nGain.gain.setTargetAtTime(0.09 * (1 - strength) + 0.01, now, 0.05);
      sGain.gain.setTargetAtTime(0.07 * strength, now, 0.08);
      osc.frequency.setTargetAtTime(tone, now, 0.05);
      osc2.frequency.setTargetAtTime(tone * 1.5, now, 0.05);
    }
  };
}
