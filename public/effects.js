/* Short cartoon Foley and chip tunes. The worker and the first-tap fallback
   render the same mono buffer, with no audio downloads. */
(function (root) {
  'use strict';
  const tau = 2 * Math.PI;
  const { sin, exp, min, max } = Math;
  const tunes = [
    [988, 1319], [262, 330, 392, 523, 659, 784, 1047], [180, 235, 320, 440, 620],
    [440, 349, 293, 220, 165, 110], [659, 784, 988, 1319, 988, 1319],
    [1200, 800, 450, 200, 100, 50], [330, 392, 494, 659, 784, 988, 1319, 1568],
    [523, 659, 523, 659, 784, 1047], [156, 147, 139, 131, 123, 116, 110, 104],
    [784, 523, 784, 1047], [880, 440, 880, 440, 880, 440], [392, 392, 392, 523, 659, 784, 659, 784]
  ];

  function render(bank, index, sampleRate) {
    const arcade = bank === 'arcade';
    const step = [0.09, 0.075, 0.037, 0.17, 0.085, 0.045, 0.054, 0.11, 0.065, 0.08, 0.10, 0.115][index];
    const melody = tunes[index];
    const duration = arcade ? step * melody.length + 0.35 :
      [1.26, 1.05, 0.81, 0.92, 0.93, 0.85, 1.85, 1.88, 1.85, 2.36, 1.65, 2.5][index];
    const data = new Float32Array(Math.ceil(sampleRate * duration));
    let seed = 241 + index;
    function noise() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    }
    function layer(start, length, sample) {
      const offset = Math.round(start * sampleRate);
      const count = min(data.length - offset, Math.floor(length * sampleRate));
      let phase = 0;
      function cycle(hz) {
        phase += tau * hz / sampleRate;
        return phase;
      }
      for (let i = 0; i < count; i++) {
        const edge = min(1, i / (0.003 * sampleRate), (count - i - 1) / (0.012 * sampleRate));
        data[offset + i] += edge * sample(i / sampleRate, cycle);
      }
    }
    if (arcade) {
      melody.forEach((hz, n) => {
        const last = n === melody.length - 1;
        layer(n * step, last ? step + 0.32 : step, (t, cycle) => {
          const p = cycle(hz * (index === 2 ? 1 + t * 6 : 1));
          const wave = index === 5 ? noise() * 0.46 + sin(p) :
            index % 3 === 0 ? Math.asin(sin(p)) : (sin(p) > 0.25 ? 0.8 : -0.65) + 0.25 * sin(p / 2);
          return wave * 0.31 * exp(-t * (last ? 10 : 3));
        });
      });
    } else switch (index) {
      case 0: // Three detuned brass reeds, two stabs and a long blast
        [0, 0.21, 0.43].forEach((start, i) => {
          [350, 440, 523].forEach(hz => layer(start, i === 2 ? 0.8 : 0.155, (t, cycle) => {
            const p = cycle(hz * (1 - 0.15 * exp(-80 * t) - 0.024 * t));
            return 0.115 * (sin(p) + 0.61 * sin(2*p) + 0.38 * sin(3*p) + 0.25 * sin(5*p)) * min(1, (0.8-t)*6);
          }));
        });
        break;
      case 1:
        layer(0, 1, (t, cycle) => {
          const p = cycle(320 + 250 * sin(tau * 6.8 * t - 1.5) * exp(-3 * t));
          return 0.56 * sin(p + 0.7 * sin(2 * p)) * exp(-3.5 * t);
        });
        break;
      case 2: // Nasal, fluttering duck calls
        [0, 0.37].forEach((start, i) => layer(start, 0.31, (t, cycle) => {
          const p = cycle(290 - i * 28 + 110 * sin(t * 14) + 24 * noise());
          return (sin(3*p) + 0.8 * sin(4*p) + 0.6 * sin(5*p) + 0.45 * sin(p)) *
            (0.2 + 0.048 * sin(180*t)) * min(1, t * 21, (0.31 - t) * 8);
        }));
        break;
      case 3: // Glide from a closed mouth to an open vowel and back
        layer(0, 0.9, (t, cycle) => {
          const open = sin(Math.PI * t / 0.9);
          const p = cycle(385 + 254 * sin(5.3*t) + 9 * sin(51*t));
          return 0.36 * min(1, t*10, (0.9-t)*3) *
            (sin(p) + open * (0.72*sin(2*p) + 0.54*sin(3*p) + 0.22*sin(5*p)));
        });
        break;
      case 4:
        [410, 700, 530, 910, 760, 1190].forEach((hz, i) =>
          layer(i*0.131, 0.19, (t, cycle) => 0.52*sin(cycle(hz*(1+6*t)))*exp(-23*t)));
        break;
      case 5:
        [0, 0.145, 0.29].forEach((start, i) => layer(start, 0.55, (t, cycle) =>
          (0.5-i*0.15) * sin(cycle(82 + 1850 * exp(-15*t)) + 0.65*sin(t*180)) * exp(-7*t)));
        break;
      case 6:
        for (let i = 0; i < 180; i++) {
          const start = 0.8 + 0.8 * noise();
          const hz = 650 + 380 * noise();
          layer(start, 0.14, t => 0.17 * min(1, (1.67-start)*2) *
            (noise() + 0.56*sin(tau * hz * t)) * exp(-t*39));
        }
        break;
      case 7:
        for (let i = 0; i < 30; i++) {
          layer(i*0.047, 0.16, t => (0.1 + 0.013*i) * (noise() + 0.53*sin(t*1200)) * exp(-t*32));
        }
        layer(1.45, 0.43, t => 0.61*(noise() + sin(t*980))*exp(-t*13));
        break;
      case 8:
        for (let i = 0; i < 12; i++) {
          layer(Math.floor(i/4)*0.67 + i%4*0.06, 0.045, t =>
            0.14 * sin(t*70) * sin(tau*t*(3870+4150*t)));
        }
        break;
      case 9:
        [349, 330, 311, 293].forEach((hz, i) => layer(0.385*i, i === 3 ? 1.19 : 0.35, (t, cycle) => {
          const p = cycle(hz * (1-0.08*exp(-40*t) - t*0.055 + 0.013*sin(32*t)));
          return (0.31*sin(p) + 0.2*sin(2*p) + 0.12*sin(3*p) + 0.1*sin(4*p)) *
            min(1, t*17, (1.19-t)*3) * (1+0.13*sin(32*t));
        }));
        break;
      case 10:
        [784, 988, 1175, 1568, 1976, 2349, 3136].forEach((hz, i) =>
          layer(i*0.094, 1, t => 0.25*(sin(tau*hz*t)+0.25*sin(tau*hz*2.01*t))*exp(-6*t)));
        break;
      case 11: {
        let rumble = 0, crack = 0;
        layer(0, 2.5, t => {
          rumble += 0.021 * (noise()-rumble);
          crack += 0.24 * (noise()-crack);
          return (rumble * 3.5 + crack * 1.35 * exp(-4*t)) *
            (exp(-1.5*t) + 0.67 * exp(-12*Math.abs(t-0.28)) + 0.24*sin(11*t)**2) * min(1, 2.5-t);
        });
      }
    }
    for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i]);
    return { data, sampleRate };
  }
  root.SoundboardEffects = { render };
})(typeof self === 'undefined' ? globalThis : self);
