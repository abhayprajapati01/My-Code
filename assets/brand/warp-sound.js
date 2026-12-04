/* Shared page-transition sound for abhayprajapati.in (Web Audio, no files needed). */
let audioCtx;
function playWarpSound() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtx, now = ctx.currentTime;
    const out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination);

    // whoosh: filtered white noise sweeping up then down
    const len = 1.1, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(250, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.55);
    bp.frequency.exponentialRampToValueAtTime(500, now + 1.05);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.9, now + 0.45);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    noise.connect(bp).connect(ng).connect(out);
    noise.start(now); noise.stop(now + len);

    // riser: two detuned tones gliding up
    [0, 7].forEach(detune => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.detune.value = detune;
      o.frequency.setValueAtTime(110, now);
      o.frequency.exponentialRampToValueAtTime(880, now + 0.8);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      o.connect(lp).connect(g).connect(out);
      o.start(now); o.stop(now + 0.9);
    });

    // shimmer ping as the logo flies through
    const ping = ctx.createOscillator(), pg = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1320, now + 0.55);
    ping.frequency.exponentialRampToValueAtTime(1980, now + 0.9);
    pg.gain.setValueAtTime(0.0001, now + 0.55);
    pg.gain.exponentialRampToValueAtTime(0.18, now + 0.6);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    ping.connect(pg).connect(out);
    ping.start(now + 0.55); ping.stop(now + 1.25);
  } catch (e) { /* audio not available: transition still runs */ }
}
