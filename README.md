# Guitar Lab

[中文说明](README.zh-CN.md)

An interactive guitar theory site: see chords, intervals and scales on the fretboard, and hear them played on a real guitar.

**Try it:** https://frankwangyizhi.github.io/guitar-lab/

## What's inside

- **Lessons**, each with step-by-step explanations and a practice round:
  0. Fretboard map
  1. Interval shapes
  2. Triads
  3. Chord types
  4. CAGED
  5. Chords in a key
  6. Chord progressions
  7. Scale shapes
  8. Modes

  Progress is saved in your browser.
- **Tools**:
  - **Chord finder**: pick a root and a chord type, see shapes across the neck, hear it strummed.
  - **Key finder**: the scale and chords of any of the seven modes (Ionian to Locrian), plus the pentatonic scale for major and minor.
  - **Progressions**: build a progression from common patterns or the chords in a key, loop it, change key.
- **中文 / English** switch at the top right; your choice is remembered.

Works on desktop and phone.

## Built with

React 19, TypeScript and Vite; [tonal](https://github.com/tonaljs/tonal) for the music theory, [Tone.js](https://tonejs.github.io/) for sound, Vitest for tests.

## Run it locally

```bash
npm install
npm run dev      # then open http://localhost:5173
npm test         # unit tests
npm run build    # production build in dist/
```

## Deploy

Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

Design notes and plans (in Chinese) are in `docs/superpowers/`.

## Credits

Guitar samples were recorded by the University of Iowa Electronic Music Studios and compiled in [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholaus Brosowsky, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). See `public/samples/guitar-acoustic/CREDITS.txt`.

## License

The code is released under the [MIT License](LICENSE). The guitar samples in `public/samples/` keep their own license, CC BY 3.0 (see Credits above).
