/* The tap-first board has its own presets and preferences. It shares audio
   buffers with Studio and leaves the user's instrument mappings untouched. */
window.mountSoundboard = function (audio) {
  'use strict';
  const { play, stop, warm, setLevel } = audio;
  const $ = id => document.getElementById(id);
  const grid = $('tiles');
  const shortcuts = '1234qwerasdf';
  const names = {
    fun: ['Air Horn', 'Boing', 'Quack', 'Meow', 'Bubbles', 'Laser', 'Applause', 'Drum Roll', 'Crickets', 'Sad Trombone', 'Sparkle', 'Thunder'],
    arcade: ['Coin', 'Level Up', 'Jump', 'Game Over', 'Extra Life', 'Blast', 'Power Up', 'Treasure', 'Warp', 'Checkpoint', 'Alert', 'Victory'],
    drums: window.SoundboardSynth.drumNames.slice(0, 12),
    piano: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5']
  };
  const drawings = ['horn', 'spring', 'duck', 'cat', 'bubbles', 'ufo', 'clap', 'roll', 'cricket', 'trombone', 'magic', 'storm'];
  const notes = [36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55];
  const sounds = new Map();
  for (const [bank, labels] of Object.entries(names)) {
    labels.forEach((name, i) => {
      const id = bank + i;
      sounds.set(id, { id, name, bank, index: bank === 'piano' ? notes[i] : i, i });
    });
  }
  const key = 'soundboard-play-v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch (_) {}
  const stars = new Set(Array.isArray(saved?.stars) ? saved.stars.filter(id => sounds.has(id)) : []);
  let pack = 'fun', visible = [], last, statusTimer;
  let level = Number.isInteger(saved?.level) ? Math.max(0, Math.min(100, saved.level)) : 75;
  let previousLevel = level || 75;
  const touches = new Map();
  const animations = new Map();

  function message(text) {
    $('play-status').textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { $('play-status').textContent = ''; }, 3200);
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify({ stars: [...stars], level })); }
    catch (_) { message('Changes will last for this session only.'); }
  }

  function volume(value) {
    if (level) previousLevel = level;
    level = value;
    setLevel(value / 100);
    $('level').value = value;
    $('level').style.setProperty('--level', value + '%');
    $('quiet').querySelector('use').setAttribute('href', './icons.svg#' + (value ? 'volume' : 'mute'));
    $('quiet').title = value ? 'Mute' : 'Unmute';
    $('quiet').setAttribute('aria-label', $('quiet').title);
  }
  volume(level);
  $('quiet').onclick = () => { volume(level ? 0 : previousLevel); save(); };
  $('level').oninput = e => volume(+e.target.value);
  $('level').onchange = save;

  function illustration({ bank, i }) {
    if (bank === 'piano') {
      const keyX = 18 + 12 * (i % 7);
      return '<svg viewBox="0 0 120 100"><g transform="rotate(-7 60 50)">' +
        '<rect x="16" y="18" width="88" height="64" rx="8" fill="#fffdf2"/>' +
        '<rect x="' + keyX + '" y="34" width="12" height="46" rx="2" fill="#ff7168" stroke="none"/>' +
        '<use href="./instruments.svg#piano"/></g></svg>';
    }
    const ref = bank === 'fun' ? 'fun.svg#' + drawings[i] : 'instruments.svg#' + bank + i;
    return '<svg viewBox="0 0 120 100"><use href="./' + ref + '"/></svg>';
  }

  function resetHits() {
    for (const [tile, timer] of animations) {
      clearTimeout(timer);
      tile.classList.remove('fired');
    }
    animations.clear();
    touches.clear();
  }

  function render() {
    resetHits();
    visible = pack === 'stars' ? [...stars].map(id => sounds.get(id)) :
      [...sounds.values()].filter(s => s.bank === pack);
    for (const b of $('packs').children) b.setAttribute('aria-pressed', b.dataset.pack === pack);
    grid.hidden = !visible.length;
    $('empty-stars').hidden = !!visible.length;
    $('random-sound').disabled = !visible.length;
    grid.classList.toggle('many', visible.length > 12);
    if (pack !== 'stars') grid.scrollTop = 0;
    grid.innerHTML = visible.map((s, slot) => {
      const k = shortcuts[slot]?.toUpperCase();
      return '<div class="tile tone-' + s.i + '">' +
        '<button class="strike" data-slot="' + slot + '" aria-label="' + s.name + '"' +
        (k ? ' aria-keyshortcuts="' + k + '"><kbd>' + k + '</kbd>' : '>') +
        '<span class="art" aria-hidden="true">' + illustration(s) + '</span>' +
        '<span class="sound-name">' + s.name + '</span></button>' +
        '<button class="favorite" data-id="' + s.id + '" aria-label="Favorite ' + s.name +
        '" aria-pressed="' + stars.has(s.id) + '"><svg><use href="./icons.svg#star"/></svg></button></div>';
    }).join('');
    visible.forEach(s => warm(s.bank, s.index));
  }

  function trigger(slot) {
    const sound = visible[slot];
    if (!sound) return;
    last = sound;
    const tile = grid.children[slot];
    clearTimeout(animations.get(tile));
    tile.classList.add('fired');
    animations.set(tile, setTimeout(() => {
      tile.classList.remove('fired');
      animations.delete(tile);
    }, 165));
    play(sound.bank, sound.index).catch(() => message('Couldn’t start audio. Tap a pad to retry.'));
  }

  function select(next) {
    pack = next;
    render();
  }
  $('packs').onclick = e => {
    const button = e.target.closest('[data-pack]');
    if (button) select(button.dataset.pack);
  };
  $('find-sounds').onclick = () => select('fun');
  $('random-sound').onclick = () => {
    const options = visible.filter(s => s !== last || visible.length === 1);
    trigger(visible.indexOf(options[Math.floor(Math.random() * options.length)]));
  };
  $('silence').onclick = () => { resetHits(); stop(); };

  grid.onpointerdown = e => {
    const button = e.target.closest('.strike');
    if (!button || e.button !== 0) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, button);
    trigger(+button.dataset.slot);
  };
  grid.onpointermove = e => {
    if (!touches.has(e.pointerId)) return;
    const button = document.elementFromPoint(e.clientX, e.clientY)?.closest('.strike');
    if (!button || button === touches.get(e.pointerId)) return;
    touches.set(e.pointerId, button);
    trigger(+button.dataset.slot);
  };
  grid.onpointerup = e => {
    if (touches.delete(e.pointerId)) audio.resume();
  };
  grid.onpointercancel = grid.onlostpointercapture = e => touches.delete(e.pointerId);
  grid.onclick = e => {
    const star = e.target.closest('.favorite');
    if (star) {
      const id = star.dataset.id;
      if (stars.has(id)) stars.delete(id);
      else stars.add(id);
      save();
      if (pack === 'stars') render();
      else star.setAttribute('aria-pressed', stars.has(id));
    } else if (e.detail === 0) {
      const pad = e.target.closest('.strike');
      if (pad) trigger(+pad.dataset.slot);
    }
  };

  document.addEventListener('keydown', e => {
    if ($('play').hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'Escape') $('silence').click();
    const slot = shortcuts.indexOf(e.key.toLowerCase());
    if (slot >= 0) trigger(slot);
  });

  function route() {
    const studio = location.hash === '#studio' || location.hash.startsWith('#s=');
    if (studio !== $('play').hidden) $('silence').click();
    $('play').hidden = studio;
    $('studio').hidden = !studio;
    document.body.classList.toggle('playing', !studio);
    document.querySelector('meta[name=theme-color]').content = studio ? '#0b0c0e' : '#fff9eb';
    if (!studio) render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
};
