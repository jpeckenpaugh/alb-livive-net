# Adivina la Bandera

[Play at alb.livive.net](https://alb.livive.net/) · [Translation plan and local launcher](TRANSLATE.md) · [Data and audio credits](public/creditos.txt)

A Spanish-language geography game for one to four players sharing a phone, tablet or computer. Use the wheel to deduce a secret flag from 195 countries, then find the country on a map.

## Play a round

1. Choose numbered players in **Modo rápido**, or create profiles with avatars under **Mis jugadores**. Select 8, 16 or 24 flags.
2. Press **Girar** for a clue. Each player gets one guess per turn. A miss removes that flag and passes the turn. Earlier clues stay visible.
3. The flag winner earns **100 points**. Each participant gets one private map attempt worth **50 additional points**. Zoom or drag to find small countries. Select a country or dot, then confirm. A miss or **Pasar** earns zero map points.
4. After all attempts, compare results and explore five facts. One fact is highlighted and narrated. Replay repeats that fact.

**Torneo** pairs three or four players in a round robin. Each pair plays once, including the map bonus. The highest total wins, and ties share first place.

**Enciclopedia** lets you search by country or capital, filter by region and take a true-or-false quiz of up to five questions. Practice does not affect game scores.

**Sonido** is the master switch. Voice and music can also be turned off separately. The three Spanish voices cover clues, facts and player-number announcements. Profiles, completed-round statistics and preferences use browser local storage. They do not sync across devices. Clearing site data clears them.

## Run locally

Use Node.js 22.12+ or a newer supported release with npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally [localhost:5173](http://localhost:5173/). No database or API keys are needed.

| Command | Purpose |
| --- | --- |
| `npm test` | Check map scoring, including wrong answers and passes, with Node's test runner. |
| `npm run build` | Produce a standalone static build in ignored `dist/`. |
| `npm exec -- vite preview` | Serve the standalone build locally after building. |
| `npm run build:pages` | Regenerate the tracked `site/` assets for the live site. |

## Publish to GitHub Pages

GitHub Pages serves the root of `main` at the custom domain in [CNAME](CNAME). The browser loads compiled JavaScript and CSS from `site/`. Vite uses [vite.config.mjs](vite.config.mjs) to substitute the source entries for development and builds. The Pages build reuses the flags under `assets/banderas/` and reads audio, portraits and credits from `public/` via [static.js](static.js).

After changing application code, styles or bundled data, run the following before pushing.

```sh
npm test
npm run build
npm run build:pages
git status --short
```

Commit the source changes and regenerated `site/` together. Do not edit generated files by hand. A Markdown-only edit needs no rebuild. To test the Pages layout locally, run `python3 -m http.server 4189 --bind 127.0.0.1` from the repository root and open [localhost:4189](http://localhost:4189/). After deployment, verify that **Jugar** opens a board and **Girar** reveals a clue. An HTTP 200 alone does not establish that the game started.

## Where to make changes

| Files | Responsibility |
| --- | --- |
| [main.js](main.js), [style.css](style.css) | Screens, game flow, tournaments and responsive design |
| [questions.mjs](questions.mjs), [countries.json](countries.json) | Clues, flag features and country records |
| [bonus.js](bonus.js), [scoring.mjs](scoring.mjs), [profiles.js](profiles.js) | Map interaction, point awards and saved players |
| [study.js](study.js), [facts.json](facts.json), [figures.mjs](figures.mjs) | Encyclopedia, quiz, fact cards and rounded numbers |
| [audio.js](audio.js), [public/audio](public/audio), [public/show](public/show) | Speech queue, voice clips, effects and musical cues |

Country records use the order `[code, numericMapId, name, region, capitalOrSeat, language, featureDigits, [latitude, longitude]]`. The lowercase two-letter code joins facts, SVGs and audio. Population figures refer to 2023. Keep raw values for comparisons and round for display and narration. When changing a fact or clue, check its recordings in all three voices.

See [LICENSE](LICENSE) for the project license. Third-party data, artwork, fonts and voice models have their own terms. See [credits](public/creditos.txt) and the [Nunito license](public/Nunito-LICENSE.txt).
