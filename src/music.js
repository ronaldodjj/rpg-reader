/* Banda sonora original, tocada por código con Web Audio: una pieza por escenario.
   Cada pieza son 8 compases de acordes y melodía que rotan por cuatro secciones,
   con un arpegio que varía, para acompañar la lectura sin repetirse igual. */

// chords: notas MIDI de grave a agudo · melody: por compás, [tiempo, nota, duración]
export const TRACKS = {
  atardecer: {
    bpm: 66, arp: [0, 2, 3, 4, 5, 4, 3, 2], wave: 'triangle', lead: 'square', bright: 1500,
    chords: [[50, 57, 62, 66, 69, 71], [47, 54, 57, 62, 66, 69], [43, 50, 55, 59, 62, 66], [45, 52, 57, 59, 64, 69],
      [42, 49, 57, 61, 64, 69], [47, 54, 57, 62, 66, 69], [40, 47, 55, 59, 62, 67], [45, 52, 55, 62, 64, 69]],
    melody: [[[0, 78, 1.5], [1.5, 76, .5], [2, 74, 2]], [[0, 73, 1], [1, 74, 1], [2, 69, 2]], [[0, 71, 1.5], [1.5, 74, .5], [2, 78, 2]], [[0, 76, 3]],
      [[0, 73, 1], [1, 76, 1], [2, 81, 2]], [[0, 78, 1.5], [1.5, 76, .5], [2, 74, 2]], [[0, 71, 1], [1, 74, 1], [2, 79, 1], [3, 78, 1]], [[0, 76, 3.5]]],
  },
  noche: {
    bpm: 54, arp: [0, 3, 5, 4, 2, 4, 3, 1], wave: 'sine', lead: 'triangle', bright: 1000,
    chords: [[45, 52, 55, 60, 64, 72], [41, 48, 57, 60, 64, 69], [48, 55, 60, 64, 67, 72], [43, 50, 59, 62, 67, 71],
      [50, 57, 60, 65, 69, 72], [45, 52, 60, 64, 67, 72], [41, 48, 57, 60, 64, 69], [40, 47, 57, 59, 62, 64]],
    melody: [[[0, 76, 2], [2, 72, 1], [3, 74, 1]], [[0, 72, 1], [1, 69, 3]], [[0, 67, 1], [1, 72, 1], [2, 76, 2]], [[0, 74, 3]],
      [[0, 77, 2], [2, 76, 1], [3, 74, 1]], [[0, 76, 1], [1, 72, 3]], [[0, 69, 1], [1, 72, 1], [2, 76, 2]], [[0, 74, 1], [1, 71, 3]]],
  },
  alba: {
    bpm: 76, arp: [0, 2, 4, 3, 5, 3, 4, 2], wave: 'triangle', lead: 'triangle', bright: 2200,
    chords: [[43, 50, 59, 62, 67, 71], [48, 55, 62, 64, 67, 72], [40, 52, 59, 62, 67, 71], [50, 57, 62, 66, 69, 74],
      [48, 55, 62, 64, 67, 72], [47, 50, 59, 62, 67, 74], [45, 52, 60, 64, 67, 72], [50, 57, 62, 67, 69, 74]],
    melody: [[[0, 74, 1], [1, 79, 1], [2, 78, .5], [2.5, 79, .5], [3, 74, 1]], [[0, 76, 2], [2, 74, 1], [3, 72, 1]], [[0, 71, 1], [1, 74, 1], [2, 79, 2]], [[0, 78, 1], [1, 76, 1], [2, 74, 2]],
      [[0, 76, 1], [1, 79, 1], [2, 84, 1], [3, 83, 1]], [[0, 79, 2], [2, 74, 2]], [[0, 72, 1], [1, 76, 1], [2, 81, 1], [3, 79, 1]], [[0, 81, 1], [1, 79, 1], [2, 74, 2]]],
  },
  nieve: {
    bpm: 58, arp: [5, 3, 4, 2, 5, 4, 3, 2], wave: 'sine', lead: 'bell', bright: 1700,
    chords: [[49, 56, 64, 68, 71, 76], [45, 52, 61, 64, 68, 73], [40, 52, 59, 64, 68, 71], [47, 54, 63, 66, 71, 75],
      [42, 54, 61, 64, 69, 73], [49, 56, 64, 68, 71, 76], [45, 52, 61, 64, 68, 73], [47, 54, 59, 64, 66, 71]],
    melody: [[[0, 80, 2], [2, 76, 2]], [[0, 73, 1], [1, 76, 1], [2, 80, 2]], [[0, 83, 3]], [[0, 78, 1], [1, 75, 3]],
      [[0, 81, 2], [2, 80, 1], [3, 76, 1]], [[0, 76, 1], [1, 73, 3]], [[0, 73, 1], [1, 76, 1], [2, 83, 2]], [[0, 78, 4]]],
  },
};

// Escenarios que comparten pieza con otro.
const ALIAS = { cientifico: 'noche' };

const hz = midi => 440 * 2 ** ((midi - 69) / 12);

function noiseBuffer(ctx, seconds, shape = () => 1, channels = 1) {
  const buffer = ctx.createBuffer(channels, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  }
  return buffer;
}

/* Mesa de mezclas: sala con reverberación y eco suave */
export function createRoom(ctx, output) {
  const input = ctx.createGain(), reverb = ctx.createConvolver(), wet = ctx.createGain();
  const echo = ctx.createDelay(2), feedback = ctx.createGain(), echoTone = ctx.createBiquadFilter();
  reverb.buffer = noiseBuffer(ctx, 2.8, t => (1 - t) ** 3, 2);
  wet.gain.value = .5;
  echo.delayTime.value = .42;
  feedback.gain.value = .3;
  echoTone.frequency.value = 1400;
  input.connect(output);
  input.connect(reverb).connect(wet).connect(output);
  input.connect(echo).connect(echoTone).connect(feedback).connect(echo);
  feedback.connect(reverb);
  return input;
}

/* Un intérprete toca una pieza; schedule(hasta) programa las notas que falten. */
export function createPlayer(ctx, output, track, startAt) {
  const bus = ctx.createGain();
  bus.connect(output);
  const beat = 60 / track.bpm;
  let step = 0;

  function note(type, midi, time, length, volume, { attack = .01, cutoff = track.bright, vibrato = 0, detune = 0 } = {}) {
    const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = hz(midi);
    osc.detune.value = detune;
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.setTargetAtTime(0, time + Math.max(attack, length * .55), length * .28);
    const end = time + length * 2.2;
    if (vibrato) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 4.6;
      depth.gain.setValueAtTime(0, time);
      depth.gain.linearRampToValueAtTime(vibrato, time + Math.min(length, .9));
      lfo.connect(depth).connect(osc.detune);
      lfo.start(time);
      lfo.stop(end);
    }
    osc.connect(filter).connect(gain).connect(bus);
    osc.start(time);
    osc.stop(end);
  }

  function lead(midi, time, length, volume) {
    if (track.lead === 'bell') {
      note('sine', midi, time, length * 1.4, volume, { cutoff: 6000 });
      note('sine', midi + 12, time, length * .7, volume * .3, { cutoff: 6000 });
      note('sine', midi + 19, time, length * .3, volume * .14, { cutoff: 6000 });
    } else {
      note(track.lead, midi, time, length, track.lead === 'square' ? volume * .42 : volume, { attack: .05, vibrato: 7, cutoff: track.bright * 1.2 });
    }
  }

  function playStep(n, time) {
    const eighth = n % 8, bar = Math.floor(n / 8) % 8, section = Math.floor(n / 64) % 4;
    const chord = track.chords[bar];
    if (eighth === 0) {
      const length = beat * 4;
      // Colchón de acordes y bajo
      for (const m of chord.slice(1, 5)) {
        note('triangle', m, time, length, .034, { attack: 1.1, cutoff: 700, detune: -5 });
        note('sawtooth', m, time, length, .010, { attack: 1.4, cutoff: 520, detune: 6 });
      }
      note('triangle', chord[0] > 45 ? chord[0] - 12 : chord[0], time, beat * 3, .13, { attack: .03, cutoff: 380 });
      // La melodía descansa en las secciones 0 y 2; en la 3 vuelve una octava abajo.
      if (section % 2) for (const [at, m, d] of track.melody[bar]) lead(section === 3 ? m - 12 : m, time + at * beat, d * beat, .085);
    }
    const chance = section === 2 ? .45 : .88;
    if (eighth === 0 || Math.random() < chance) {
      const accent = eighth === 0 ? 1.25 : eighth === 4 ? 1.1 : .85 + Math.random() * .2;
      note(track.wave, chord[track.arp[eighth]] + (section === 2 ? 12 : 0), time + Math.random() * .012, beat * .8, .06 * accent, { cutoff: track.bright });
    }
  }

  return {
    bus,
    schedule(until) {
      for (let time; (time = startAt + step * beat / 2) < until; step++) if (time >= ctx.currentTime) playStep(step, time);
    },
  };
}

/* Hoguera: un rumor grave y chasquidos sueltos */
export function createFire(ctx, output, startAt) {
  const bus = ctx.createGain(), rumble = ctx.createBufferSource(), low = ctx.createBiquadFilter(), level = ctx.createGain();
  const grain = noiseBuffer(ctx, .06, t => (1 - t) ** 4);
  bus.connect(output);
  rumble.buffer = noiseBuffer(ctx, 4);
  rumble.loop = true;
  low.frequency.value = 260;
  level.gain.value = .09;
  rumble.connect(low).connect(level).connect(bus);
  rumble.start(startAt);
  let next = startAt;
  return {
    bus,
    schedule(until) {
      for (; next < until; next += .04 + Math.random() ** 2 * .7) {
        if (next < ctx.currentTime) continue;
        const pop = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
        pop.buffer = grain;
        band.type = 'bandpass';
        band.frequency.value = 900 + Math.random() * 3200;
        gain.gain.value = .05 + Math.random() ** 4 * .36;
        pop.connect(band).connect(gain).connect(bus);
        pop.start(next);
      }
    },
    stop: time => rumble.stop(time),
  };
}

/* ---------- Control desde la aplicación ---------- */
export const Music = (() => {
  let ctx, master, room, song = null, fire = null, wanted = '', timer = 0;
  let config = { music: true, fire: true, volume: 50 };

  // Hay que llamarlo dentro de un toque: los navegadores no dejan sonar nada antes.
  function context() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor();
      master.connect(limiter).connect(ctx.destination);
      room = createRoom(ctx, master);
      setVolume(0);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
    return ctx;
  }

  function setVolume(seconds = .1) {
    master.gain.setTargetAtTime((config.volume / 50) ** 2, ctx.currentTime, seconds);
  }

  function fadeOut(part, seconds) {
    const now = ctx.currentTime;
    part.bus.gain.cancelScheduledValues(now);
    part.bus.gain.setTargetAtTime(0, now, seconds / 4);
    part.stop?.(now + seconds);
    setTimeout(() => part.bus.disconnect(), seconds * 1000 + 200);
  }

  function fadeIn(part, seconds) {
    part.bus.gain.setValueAtTime(0, ctx.currentTime);
    part.bus.gain.linearRampToValueAtTime(1, ctx.currentTime + seconds);
  }

  function tick() {
    const until = ctx.currentTime + 1.2;
    song?.schedule(until);
    fire?.schedule(until);
  }

  // Deja sonando justo lo que toca según el escenario y los ajustes.
  function update() {
    const name = config.music ? wanted : '', burning = Boolean(wanted) && config.fire;
    if (!ctx && !name && !burning) return;
    context();
    if ((song?.name || '') !== name) {
      if (song) fadeOut(song, 2.5);
      const delay = song ? 1.2 : .2;
      song = name ? Object.assign(createPlayer(ctx, room, TRACKS[name], ctx.currentTime + delay), { name }) : null;
      if (song) fadeIn(song, 2.5);
    }
    if (Boolean(fire) !== burning) {
      if (fire) { fadeOut(fire, 1); fire = null; }
      else { fire = createFire(ctx, master, ctx.currentTime + .1); fadeIn(fire, 2); }
    }
    clearInterval(timer);
    if (song || fire) { tick(); timer = setInterval(tick, 250); }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (wanted) ctx.resume();
  });
  // Por si el teléfono interrumpió el audio (una llamada, por ejemplo).
  document.addEventListener('pointerdown', () => { if (ctx && wanted) context(); });

  return {
    context,
    play(name) { name = ALIAS[name] || name; wanted = TRACKS[name] ? name : ''; update(); },
    stop() { wanted = ''; update(); },
    configure(next) {
      config = { ...config, ...next };
      if (ctx) setVolume();
      update();
    },
    get playing() { return song?.name || ''; },
  };
})();
