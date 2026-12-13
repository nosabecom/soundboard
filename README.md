# Soundboard

[Play on nosa.dev](https://nosa.dev/soundboard/) · [Open Studio](https://nosa.dev/soundboard/#studio)

Tap a picture to play a sound. Use several fingers at once, slide across the pads, or press **Random** for a surprise. **Stop all** cuts every sound at once.

![The Fun sound pack on an iPad-sized screen](docs/soundboard.png)

## Your board

- **Fun** has twelve cartoon sounds, from a springy boing to a sad trombone.
- **Arcade** plays original short game sound effects and jingles.
- **Drums** has twelve percussion pads. **Piano** plays the white keys from C4 to G5.
- Tap the star on a pad to collect sounds across packs in **Favorites**. Stars and volume stay on your device.
- With a keyboard, play the first twelve pads using `1234 / QWER / ASDF`. Press `Esc` to stop.
- On iPad, open the site in Safari and choose **Share → Add to Home Screen**. Open the installed app online once to cache the sounds and artwork. Studio shows the offline status at the bottom.

The illustrations are original SVGs. Fredoka and Nunito are bundled locally under the SIL Open Font License. See [Fredoka](public/licenses/fredoka.txt) and [Nunito](public/licenses/nunito.txt).

## Studio (SB—03)

[Open Studio](https://nosa.dev/soundboard/#studio) or [hear a four-bar example made with the pads](docs/pocket.mp3).

![Studio with 16 drum pads and a pattern editor](docs/studio.png)

### Make a beat

1. Press **Play** to try Pocket Funk, or choose **New** for a blank pattern. Pick **70s Soul**, **Live Room**, **Trap 808** or **Classic synth** in the drum selector.
2. Choose **Rec** while stopped. Wait for four clicks, then tap the pads. Start with a kick on beats one and three, and a snare on beats two and four. Add hi-hats the next time around. **Done** leaves the beat playing. **Stop** returns to the start.
3. Tap a pad or track name to see its 16 steps. Drag across the numbers to add or erase a run of hits. **Accent** makes stronger hits. Tap a speaker to mute that track.
4. Extend to two or four bars to repeat what you played. Select a bar to change it, for example to add a fill at the end. Undo and redo work across beat edits, including replacing a pattern.
5. Export stereo WAV or copy a link with the share button. The pattern, kit, mutes, tempo, swing and settings save locally. The separate **Looper** holds its free recordings in memory until you leave the page.

### More controls

- Use **Note repeat** and hold a pad to play a roll. A keyboard works too. Play the pads with `1234 / QWER / ASDF / ZXCV`, hold Shift to repeat, press Space to play and Esc to stop.
- The **Drum kit** menu also offers bass, piano, electric piano, organ, synth, lush pad, kalimba and Earshot effects. Pitched instruments support scales and chord voicings. **Edit** changes individual pad sounds, tuning and level.
- **Mixer** controls volume, pitch, filter and echo. The settings button opens room reverb and pitch layout controls. **Looper** captures up to 30 seconds with optional quantization and overdubbing. With a take loaded, start the beat before exporting to include both.
- Studio uses locally bundled [drum recordings and synthesized sounds](docs/sounds.md). Existing Studio links and saved boards keep their original synth drums. Fonts are bundled under the SIL Open Font License, including [Space Grotesk](public/licenses/grotesk.txt) and [IBM Plex Mono](public/licenses/plex.txt).

## Development

Node 24+ and the pinned pnpm version in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm check
pnpm build
pnpm preview
```

Development serves `http://localhost:5173/soundboard/`. The dependency-free build writes static files to `dist/soundboard/`. Offline caching is disabled on localhost so file changes show immediately.

## Hosting

The repository is `nosabecom/soundboard`, connected to the `soundboard` Vercel project. Vercel builds with `pnpm build`, and the `portfolio` project proxies `/soundboard` and its descendants to the soundboard production domain.

Routing details are in [docs/deployment.md](docs/deployment.md). Bump the cache version in `public/sw.js` and keep the `?v=` markers in HTML, worker imports, and its precache list in sync when shipping asset changes.
