// Moteur, chocs et voix du copilote : tout est synthétisé, aucun fichier audio.
let ac, osc, osc2, gain, filt, noise, ngain;
export const Sound = {
  on: true,
  start() {
    if (!this.on) return; try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); gain = ac.createGain(); gain.gain.value = 0; filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 500; osc = ac.createOscillator(); osc.type = 'sawtooth'; osc2 = ac.createOscillator(); osc2.type = 'square'; osc.connect(filt); osc2.connect(filt); filt.connect(gain).connect(ac.destination); osc.start(); osc2.start();
        const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; noise = ac.createBufferSource(); noise.buffer = b; noise.loop = true; ngain = ac.createGain(); ngain.gain.value = 0; const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; noise.connect(nf).connect(ngain).connect(ac.destination); noise.start(); }
      ac.resume();
    } catch { ac = null; }
  },
  stop() { if (ac) { gain.gain.setTargetAtTime(0, ac.currentTime, .05); ngain.gain.setTargetAtTime(0, ac.currentTime, .05); } try { speechSynthesis.cancel(); } catch {} },
  toggle() { this.on = !this.on; this.on ? this.start() : this.stop(); return this.on; },
  engine(v, gas, road) { if (!ac || !this.on) return; const g = Math.floor(Math.min(.999, v) * 5), r = v * 5 - g, f = 48 + r * 62 + g * 9, t = ac.currentTime; osc.frequency.setTargetAtTime(f, t, .03); osc2.frequency.setTargetAtTime(f * .502, t, .03); filt.frequency.setTargetAtTime(350 + gas * 700 + v * 700, t, .05); gain.gain.setTargetAtTime(.035 + gas * .03, t, .05); ngain.gain.setTargetAtTime(v * (road ? .035 : .09), t, .05); },
  beep(f) { if (!ac || !this.on) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .25); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .3); },
  thud() { this.beep(70); },
};
export function say(text) { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 1.35; speechSynthesis.cancel(); speechSynthesis.speak(u); return true; } catch { return false; } }
