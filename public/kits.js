/* One WAV per kit. Its JSON index lists [hard start, optional medium start,
   end] in mono frames, so the bank can warm up before the first gesture. */
(function (root) {
  'use strict';
  const kits = new Map();
  const pending = new Map();

  async function get(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Missing ' + url);
    return response;
  }

  async function read(kit) {
    const [wav, offsets] = await Promise.all([
      get('./audio/' + kit + '.wav').then(r => r.arrayBuffer()),
      get('./audio/' + kit + '.json').then(r => r.json())
    ]);
    // These banks are generated as little-endian PCM16 with a 44-byte header.
    const pcm = new Int16Array(wav, 44);
    if (offsets.length !== 16 || offsets[15].at(-1) !== pcm.length) throw new Error('Wrong kit length');
    kits.set(kit, offsets.map(row => row.slice(1).map((end, i) => {
      const samples = pcm.subarray(row[i], end);
      return { samples, peaks: peaks(samples), buffer: null };
    })));
  }

  function load(kit) {
    if (kit === 'synth' || kits.has(kit)) return Promise.resolve();
    if (!pending.has(kit)) pending.set(kit, read(kit).finally(() => pending.delete(kit)));
    return pending.get(kit);
  }

  function peaks(samples) {
    const bars = Array(70).fill(0);
    for (let i = 0; i < samples.length; i++) {
      const j = Math.floor(i * bars.length / samples.length);
      bars[j] = Math.max(bars[j], Math.abs(samples[i]));
    }
    const max = Math.max(1, ...bars);
    return bars.map(v => 1 + Math.round(31 * Math.pow(v / max, 0.58)));
  }

  function buffer(ctx, kit, index, velocity) {
    const layers = kits.get(kit)?.[index];
    if (!layers) return null;
    const layer = layers[velocity < 0.85 && layers.length > 1 ? 1 : 0];
    if (!layer.buffer) {
      layer.buffer = ctx.createBuffer(1, layer.samples.length, 44100);
      const channel = layer.buffer.getChannelData(0);
      for (let i = 0; i < channel.length; i++) channel[i] = layer.samples[i] / 32768;
    }
    return layer.buffer;
  }

  root.SoundboardKits = {
    load, buffer,
    ready: kit => kit === 'synth' || kits.has(kit),
    peaks: (kit, index) => kits.get(kit)?.[index][0].peaks
  };
})(typeof window === 'undefined' ? globalThis : window);
