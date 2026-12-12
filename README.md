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

## Studio (SB—02)

Tap **Studio** for the original groovebox. Existing shared groove links open here. Tap **← Soundboard** to return.

- **Nine instrument banks:** drum kit (with authentic open/closed hi-hat choke), 808 & bass, synthesized grand piano, electric piano, drawbar organ, analog synth, lush pad, kalimba, and 16 Earshot SFX.
- **Smart scales & chord voicings:** chromatic, major, natural minor, minor pentatonic, Dorian, Mixolydian, blues, and Hirajoshi scales—plus instant diatonic chord modes (`Single`, `Power 5th`, `Triads`, `7th Lush`, `9th Jazz`) with humanized strumming.
- **16-step groove sequencer:** six built-in multi-instrument grooves (*Lagos Bounce*, *90s Boom Bap*, *UK 2-Step*, *Midnight Lo-Fi*, *808 Studio*, *Neon Drive*), custom per-pad step programming with Shift-click accents, tempo (`60–180 BPM`), tap tempo, swing, and metronome click.
- **Expressive performance:** 2×2 to 8×8 pad grids, finger-glide strumming, multi-touch and keyboard playback (`1234 / QWER / ASDF / ZXCV`), and tempo-locked hold-to-roll note repeat (`1/8`, `1/16`, `1/24T`, `1/32`, or hold `Shift`).
- **Multi-layer overdub looper & WAV export:** record up to 30 seconds, overdub additional instrument passes with `1/16` input quantize and per-layer undo, and export a stereo 44.1 kHz PCM WAV (including active sequencer bars, filter, stereo dub echo, and room reverb tails).
- **Live FX, OLED scope & zero-backend sharing:** interactive rotary dials + sliders for volume, pitch, DJ bi-directional filter (`LPF ↔ HPF`), stereo tempo-synced dub echo, and room reverb; real-time waveform/spectrum OLED display; per-pad semitone tune and level trim; and compact `#s=...` URL state sharing.

All instrument voices are deterministic client-side synthesis (plus committed Earshot WAVs) requiring no server, microphone, or API key. On iPad, the app activates the `playback` audio session (with a silent media-channel fallback on older WebKit) so Silent Mode does not mute playback.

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
