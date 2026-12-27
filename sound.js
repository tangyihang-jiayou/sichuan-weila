/* 四川微辣 · Gesture-unlocked, pauseable Web Audio mixer. */
(() => {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out, main, effects, wind, bubbles, squeal, noise, recording;
  let muted = false, paused = false;

  function gain(bus, volume) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(bus);
    return node;
  }
  function fade(bus, volume, speed = .012) {
    const param = bus.gain;
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(volume, ctx.currentTime, speed);
  }
  function cruise(on) {
    if (!ctx || !!wind === !!on) return;
    if (!on) {
      fade(wind.bus, 0, .06);
      wind.src.stop(ctx.currentTime + .32);
      wind.lfo.stop(ctx.currentTime + .32);
      wind = null;
      return;
    }
    const bus = gain(effects, 0);
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = .7;
    filter.frequency.value = 370;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = .41;
    lfo.connect(gain(filter.frequency, 140));
    src.connect(filter);
    filter.connect(bus);
    src.start();
    lfo.start();
    fade(bus, .12, .24);
    wind = { bus, src, filter, lfo };
  }
  function gust(pitch) {
    if (!wind) return;
    const param = wind.filter.frequency;
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(pitch, now, .065);
    param.setTargetAtTime(370, now + .2, .32);
  }

  function unlock() {
    if (!AC) return;
    if (!ctx) {
      try { ctx = new AC(); } catch { return; }
      out = gain(ctx.destination, muted ? 0 : .85);
      main = ctx.createDynamicsCompressor();
      main.threshold.value = -10;
      main.knee.value = 8;
      main.ratio.value = 7;
      main.attack.value = .003;
      main.release.value = .12;
      main.connect(out);
      effects = gain(main, 1);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (!paused && ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  // Every envelope uses the audio clock, including while a tab is suspended.
  function envelope(node, bus, t, duration, volume, attack) {
    const amp = gain(bus, 0);
    node.connect(amp);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(volume, t + attack);
    amp.gain.exponentialRampToValueAtTime(.0001, t + duration);
  }
  function slide(from, to, length, volume, delay = 0, shape = 'sine', attack = .004, bus = effects) {
    const t = ctx.currentTime + delay;
    const voice = ctx.createOscillator();
    voice.type = shape;
    voice.frequency.setValueAtTime(from, t);
    voice.frequency.exponentialRampToValueAtTime(to, t + length);
    envelope(voice, bus, t, length, volume, attack);
    voice.start(t);
    voice.stop(t + length + .01);
  }
  function air(from, to, length, volume, delay = 0, attack = .004, q = .8, bus = effects) {
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    src.connect(filter);
    envelope(filter, bus, t, length, volume, attack);
    src.start(t, Math.random() * .4);
    src.stop(t + length + .01);
  }
  function clack(freq, delay = 0, volume = .19) {
    slide(freq, freq * .87, .115, volume, delay, 'triangle', .001);
    slide(freq * 2.81, freq * 2.62, .07, volume * .6, delay);
    air(3400, 1100, .05, .15, delay);
  }
  function gong(freq, delay = 0, volume = .16) {
    [1, 1.03, 1.49, 2.66, 3.15, 4.82, 5.7].forEach((r, i) => {
      slide(freq * r, freq * r * (i < 2 ? 1.24 : .94), 1.28 - i * .125,
        volume / (1 + .6 * i), delay, 'sine', i ? .006 : .012);
    });
    air(6400, 1800, .6, .18, delay);
  }
  function pop(freq, delay = 0, volume = .25, bus = effects) {
    slide(freq * .48, freq * 2.5, .15, volume, delay, 'sine', .021, bus);
    slide(freq * .95, freq * 5, .095, volume * .3, delay, 'sine', .014, bus);
  }
  function charge(on) {
    if (bubbles) {
      fade(bubbles.bus, 0, .008);
      bubbles.src.stop(ctx.currentTime + .05);
      bubbles.lfo.stop(ctx.currentTime + .05);
      bubbles = null;
    }
    if (!on) return;
    const bus = gain(effects, 1);
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    // One full sweep spans a trip to maximum charge and back.
    filter.frequency.value = 1230;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / 2.26;
    lfo.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0,-1]), new Float32Array(2)));
    lfo.connect(gain(filter.frequency, 1000));
    lfo.start();
    src.connect(filter);
    filter.connect(gain(bus, .14));
    src.start();
    bubbles = { bus, src, lfo };
    for (let t = 0; t < 1.8; t += .14 - .055 * t) pop(200 + t * 242 + Math.random() * 100, t, .15, bus);
    slide(118, 900, 1.6, .09, 0, 'triangle', 1.4, bus);
  }
  function play(name, amount = 0) {
    if (!ctx || paused) return;
    if (!Number.isFinite(amount)) amount = 0;
    if (['charge','launch','end','cancel'].includes(name)) charge(name === 'charge');
    if (['charge','end','cancel'].includes(name)) cruise(false);
    if (squeal && ['rescue','end','launch','charge','cancel'].includes(name)) {
      fade(squeal, 0);
      squeal = null;
    }
    switch (name) {
      case 'button': clack(895); break;
      case 'charge': clack(680); pop(270, .03); break;
      case 'tick': clack(650 + 810 * Math.min(1, Math.max(0, amount)), 0, .14); break;
      case 'perfect': gong(530, 0, .13); pop(1310, .052, .21); break;
      case 'launch':
        cruise(true);
        slide(238, 41, .7, .72, 0, 'triangle');
        air(1900, 115, 1.26, .64, 0, .033, .45);
        air(250, 5600, 1.1, .29, .04, .37);
        slide(100, 1750, .9, .16, .018, 'triangle', .13);
        for (let i = 0; i < 11; i++) slide(180 + i * 18, 42, .115, .21 - i * .01, .034 * i, 'sawtooth');
        break;
      case 'pepper': {
        const f = 510 + 58 * Math.min(12, amount);
        gust(625);
        pop(f);
        clack(f * 1.46, .025, .1);
        break;
      }
      case 'tile':
        clack(950, 0, .29); clack(735, .045, .26);
        slide(2950, 2810, .32, .08, .052);
        break;
      case 'break':
        air(7100, 2200, .24, .28);
        for (let i = 0; i < 5; i++) {
          const f = 1560 + Math.random() * 2400;
          slide(f, f * .85, .23, .061, i * .027);
        }
        break;
      case 'combo':
        gust(1770);
        air(240, 2600, .52, .19, .05, .14);
        slide(122, 66, .35, .36, .12, 'triangle');
        slide(760, 2340, .29, .12, .16, 'triangle', .063);
        break;
      case 'gold':
        gust(1560);
        pop(690); pop(960, .066); pop(1250, .129);
        slide(2670, 2540, .61, .092, .08);
        break;
      case 'milk':
        gust(240);
        air(8000, 500, .39, .29);
        slide(436, 75, .42, .29, 0, 'triangle', .07);
        slide(437, 62, .49, .1, 0, 'sawtooth', .03);
        for (let i = 0; i < 4; i++) slide(2700 - i * 310, 1900 - i * 230, .2, .081, i * .056);
        break;
      case 'mask':
        gust(1420);
        air(350, 8200, .26, .36, 0, .095);
        clack(625); clack(785, .071); gong(390, .126, .23);
        slide(150, 49, .66, .46, .116);
        break;
      case 'stage':
        clack(630); clack(790, .07); clack(935, .14); gong(470, .212, .12);
        break;
      case 'fall':
        if (wind) fade(wind.bus, .038, .15);
        squeal = gain(effects, 1);
        slide(1340, 125, 1.17, .18, 0, 'triangle', .155, squeal);
        air(2400, 250, 1.21, .24, 0, .29, .8, squeal);
        break;
      case 'tap':
        clack(575 + 130 * amount);
        slide(176, 56, .2, .32, 0, 'triangle');
        break;
      case 'rescue':
        if (wind) fade(wind.bus, .12);
        gust(1550);
        pop(275); pop(695, .041); pop(1235, .11);
        air(400, 2800, .47, .31, 0, .12);
        break;
      case 'end':
        if (amount) {
          for (let i = 0; i < 8; i++) {
            slide(220, 106, .16, .14 + i * .037, i * .058, 'triangle');
            air(3100, 550, .15, .16, i * .058);
          }
          gong(390, .48, .23);
          air(5300, 1170, 1.24, .36, .48);
          for (let i = 0; i < 10; i++) pop(570 + Math.random() * 700, .53 + i * .06, .135);
          break;
        }
        air(1450, 100, .37, .45);
        slide(195, 42, .43, .53, 0, 'triangle');
        pop(240, .085); pop(177, .171); gong(278, .302, .17);
        break;
    }
  }
  window.SFX = {
    unlock, play,
    mute(value) {
      muted = !!value;
      if (out) fade(out, muted ? 0 : .85);
    },
    music: cruise,
    pause(value) {
      paused = !!value;
      if (ctx) (paused ? ctx.suspend() : ctx.resume()).catch(() => {});
    },
    capture() {
      if (!ctx) unlock();
      if (!ctx?.createMediaStreamDestination) return null;
      if (!recording) {
        recording = ctx.createMediaStreamDestination();
        out.connect(recording);
      }
      return recording.stream;
    }
  };
})();
