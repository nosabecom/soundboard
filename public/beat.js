/* Musical time shared by the live clock, recording and offline rendering. */
(function (root) {
  'use strict';
  function swing(step, amount) {
    return (step % 2 ? amount * 0.0062 : 0);
  }

  // The scheduler runs ahead of the speakers. Anchor input to its next
  // unscheduled step, including swing, before wrapping around the loop.
  function nearest(now, nextTime, nextStep, bpm, amount) {
    const position = nextStep + (now - nextTime) * bpm / 15;
    const left = Math.floor(position);
    const halfway = left + 0.5 + (swing(left, amount) + swing(left + 1, amount)) / 2;
    return position < halfway ? left : left + 1;
  }

  function resize(state, bars) {
    if (![1, 2, 4].includes(bars)) return;
    for (const t of state.tracks) {
      const previous = t.steps;
      t.steps = Array.from({ length: bars * 16 }, (_, i) => previous[i % previous.length]);
    }
    state.tracks = state.tracks.filter(t => t.steps.some(Boolean));
    state.bars = bars;
    state.groove = 'custom';
  }

  function snapshot({ tracks, bars, groove, bpm, swing }) {
    return JSON.stringify({ tracks, bars, groove, bpm, swing });
  }

  function history(state) {
    const past = [], future = [];
    function move(from, to) {
      if (!from.length) return;
      to.push(snapshot(state));
      Object.assign(state, JSON.parse(from.pop()));
    }
    return {
      save() {
        const beat = snapshot(state);
        if (past[past.length - 1] !== beat) past.push(beat);
        if (past.length > 100) past.shift();
        future.length = 0;
      },
      undo() { move(past, future); },
      redo() { move(future, past); },
      get canUndo() { return past.length > 0; },
      get canRedo() { return future.length > 0; }
    };
  }

  root.SoundboardBeat = { swing, nearest, resize, history };
})(typeof window === 'undefined' ? globalThis : window);
