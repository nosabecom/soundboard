# Deployment

The app lives in the public GitHub repository `nosabecom/soundboard` and the Vercel project `soundboard` (team `nomokaro625-9385s-projects`). Its production build serves `dist/soundboard` at `/soundboard/`.

The existing `portfolio` Vercel project owns `nosa.dev`. A project-level external rewrite matches `^(/soundboard(?:/.*)?)$` and forwards to `https://soundboard-puce.vercel.app$1`, keeping the path. No portfolio content or build needs to change. The route applies to future portfolio deployments too.

The production alias is `https://soundboard-puce.vercel.app`. The published route is named `Soundboard` with ID `f7712d46-440b-4d0d-a34b-9ea660a6e6e4`.

Route operations:

```sh
vercel routes list --project portfolio
vercel routes inspect 'Soundboard' --project portfolio
```

Vercel is connected to the public GitHub repository. Pushes to `main` deploy the app. A manual deployment is also supported:

```sh
pnpm check
pnpm build
vercel --prod --yes
```

The website itself is public, so it opens directly on iPad. The app has no server secrets and stores favorites, layout and settings on the device. `.env*`, `.vercel`, and `.venv` are excluded from Git. Never commit Vercel credentials or local environment files.

For each source update, increment the `CACHE` version in `public/sw.js` and the matching `?v=` markers in its precache list, `public/index.html`, the worker constructor in `public/app.js`, and the import in `public/voice-worker.js`, then build and deploy. The worker precaches the shell, fonts, SVGs, all three sampled banks and their frame indexes, and the 16 Earshot WAVs. It activates once all assets are stored successfully. It never claims other paths or removes unrelated caches. Existing installed clients fetch the updated worker on reopening; navigations prefer the current HTML online and use the saved shell offline. A versioned update link such as `/soundboard/?v=7` also bypasses the old v6 navigation cache.
