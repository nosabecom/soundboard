import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../public/layout.js';
import '../public/beat.js';

const beat = globalThis.SoundboardBeat;
const layout = globalThis.SoundboardLayout;

test('count-in, scheduler lookahead and swing quantize to the audible beat', () => {
  // 120 bpm, 125 ms per sixteenth, with step 16 scheduled at t = 2.
  assert.equal(beat.nearest(1.92, 2, 0, 120, 0), -1);
  assert.equal(beat.nearest(1.96, 2, 0, 120, 0), 0);
  assert.equal(beat.nearest(1.996, 2, 16, 120, 0), 16);
  assert.equal(beat.nearest(2.07, 2.125, 17, 120, 0), 17);
  assert.equal(beat.nearest(2.07, 2.125, 17, 120, 60), 16);
  for (const bpm of [60, 90, 125, 180]) {
    for (let step = 0; step < 128; step++) {
      const duration = 15 / bpm;
      const actual = (step + beat.swing(step, 43)) * duration;
      const next = (step + 1) * duration;
      assert.equal(beat.nearest(actual, next, step + 1, bpm, 43), step);
    }
  }
});

test('length changes duplicate a groove, preserve independent bars and undo lost hits', () => {
  const state = layout.normalize();
  const history = beat.history(state);
  const original = structuredClone(state);
  history.save();
  beat.resize(state, 2);
  const kick = state.tracks[0].steps;
  assert.deepEqual(kick.slice(0, 16), kick.slice(16));
  kick[16] = 0;
  assert.equal(kick[0], 2);
  beat.resize(state, 4);
  assert.deepEqual(state.tracks[0].steps.slice(32), kick);
  state.tracks.at(-1).steps.fill(0);
  state.tracks.at(-1).steps[63] = 2;
  const extended = structuredClone(state);
  history.save();
  beat.resize(state, 1);
  assert.equal(state.tracks.length, original.tracks.length - 1);
  history.undo();
  assert.deepEqual(state, extended);
  history.undo();
  assert.deepEqual(state, original);
  history.redo();
  assert.deepEqual(state, extended);
  history.save();
  assert.equal(history.canRedo, false);
});

test('share and device storage preserve all four bars, mutes, accents and drum choice', () => {
  const state = layout.normalize({ kit: 'room' });
  beat.resize(state, 4);
  state.tracks[2].muted = true;
  state.tracks[1].steps[63] = 2;
  const restored = layout.normalize(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored, state);
  const copy = layout.decodeShare(layout.encodeShare(state));
  assert.deepEqual(copy.tracks, state.tracks);
  assert.equal(copy.bars, 4);
  assert.equal(copy.kit, 'room');
});

test('legacy beat links and saved boards keep the original synthesized drum kit', () => {
  const state = layout.normalize({ version: 3, groove: 'lagos' });
  const share = '#s=' + Buffer.from('{"m":"drums","g":"lagos","t":[["drums",0,"2000100010001000","drums",0]]}').toString('base64url');
  const decoded = layout.decodeShare(share);
  assert.equal(state.kit, 'synth');
  assert.equal(decoded.kit, 'synth');
  assert.equal(decoded.tracks[0].steps.length, 16);
  assert.equal(layout.normalize({ kit: '../bad', bars: 999 }).bars, 1);
  assert.equal(layout.normalize({ kit: '../bad' }).kit, 'soul');
});

test('all offline PCM banks load with valid, distinct audio and recorded dynamic layers', async () => {
  const cache = readFileSync('public/sw.js', 'utf8');
  const env = vm.createContext({
    fetch: async url => {
      assert.ok(cache.includes("'" + url + "'"));
      const bytes = readFileSync('public/' + url);
      return { ok: true, arrayBuffer: () => Uint8Array.from(bytes).buffer, json: () => JSON.parse(bytes) };
    }
  });
  vm.runInContext(readFileSync('public/kits.js', 'utf8'), env);
  const kits = env.SoundboardKits;
  const ctx = {
    createBuffer(channels, frames, rate) {
      assert.equal(channels, 1);
      assert.equal(rate, 44100);
      const data = new Float32Array(frames);
      return { getChannelData: () => data };
    }
  };
  for (const kit of ['soul', 'room', 'club']) {
    await kits.load(kit);
    const sounds = new Set();
    for (let i = 0; i < 16; i++) {
      const hard = kits.buffer(ctx, kit, i, 1);
      const medium = kits.buffer(ctx, kit, i, 0.8);
      assert.equal(hard !== medium, i < 8 && kit !== 'club');
      const samples = hard.getChannelData(0);
      assert.ok(samples.length > 3000 && samples.some(x => Math.abs(x) > 0.05));
      assert.equal(samples.at(-1), 0);
      assert.equal(kits.peaks(kit, i).length, 70);
      sounds.add(samples.slice(100, 120).join(','));
    }
    assert.equal(sounds.size, 16);
  }
});
