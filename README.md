 <div align="center">
  <img src="public/icon.svg" alt="Mochingo app icon" width="88" />
  <h1>Mochingo</h1>
  <p><strong>日本語を、毎日の習慣に。</strong></p>
  <p><em>Make Japanese a part of your everyday routine.</em></p>
  <p>A thoughtfully designed Japanese-learning workspace for JLPT learners — from N5 foundations through N2-level study.</p>
  <p>
    <img src="https://img.shields.io/badge/React-18.3-149eca?logo=react&logoColor=white" alt="React 18.3" />
    <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=222" alt="JavaScript ES modules" />
    <img src="https://img.shields.io/badge/PWA-Enabled-5A0FC8?logo=pwa&logoColor=white" alt="Progressive Web App" />
    <img src="https://img.shields.io/badge/JLPT-N5--N2-BC002D" alt="JLPT N5 to N2" />
  </p>
</div>

---

## Overview

**Mochingo** is a browser-based Japanese study application built around a simple idea: consistent, active practice is more valuable than passive review. It brings vocabulary and kanji study, typing-based drills, kana lessons, progress tracking, and JLPT-style mock examinations into one cohesive learning environment.

The experience is designed to feel approachable without compromising on substance. Learners can move between structured flashcards, quick-recall exercises, scheduled review, and exam practice while keeping track of their progress along the way.

## Features

| Learning area | Capabilities |
| --- | --- |
| **Vocabulary Flashcards** | JLPT N5–N2 decks, shuffled or sequential study, Japanese/English card direction, readings, example sentences, kanji display, known-card tracking, and spoken pronunciation. |
| **Kanji Flashcards** | JLPT-level and lesson-based decks, meanings, on'yomi and kun'yomi readings, example vocabulary, and known-card tracking. |
| **Vocab Bash** | Active-recall drills for vocabulary meanings and readings, with live romaji-to-hiragana input, configurable practice, hints, answer feedback, and missed-item review. |
| **Kanji Bash** | Quick-response kanji-reading practice with level filters, hints, streaks, and review of missed items. |
| **Bumpo Bash** | Grammar (文法・ぶんぽう) and conjugation drills covering verb, adjective, and noun forms across the supported JLPT levels. |
| **Kana Bash** | A progressive Hiragana and Katakana learning path, character chart, lesson practice, and a daily spaced-review queue. Supports Hiragana, Katakana, or both. |
| **JLPT Mock Tests** | Timed practice papers covering kanji, vocabulary, grammar, and reading, with scoring, flagged-question review, explanations, and best-attempt tracking. |
| **Roadmap** | A 3D trip across Japan in 24 cities. Each city has 10 stops of 4 or 5 short lessons. Six stops teach something new, three are practice with a kana lesson, and the last is a city review for the station stamp. Each city also has 3 side quests. Mochingo remembers how well each word and grammar point is known and brings weak ones back sooner. |
| **My Progress** | Daily goals, answer accuracy, a 14-day activity chart, streaks, mastery insights, weak areas, recent sessions, and JSON export. |

### Designed for focused study

- **Responsive interface:** desktop navigation and a mobile tab bar adapt the workspace to different screen sizes.
- **Light and dark themes:** switch themes from the app interface.
- **Keyboard-friendly navigation:** launch key study areas directly from the home screen.
- **Reduced-motion support:** respects the user's reduced-motion preference.
- **Progressive Web App:** installability and service-worker caching are configured for a more app-like experience.
- **Lazy-loaded study areas:** feature modules are loaded as they are opened, keeping the initial application shell lighter.

## Study Content

Mochingo currently includes the following vocabulary and kanji collections:

| JLPT level | Vocabulary cards | Kanji cards |
| :---: | ---: | ---: |
| N5 | 887 | 104 |
| N4 | 672 | 182 |
| N3 | 2,017 | 367 |
| N2 | 1,984 | 367 |
| **Total** | **5,560** | **1,020** |

Additional practice banks include **4,767 Kanji Bash entries** and **4,784 entries in the Bumpo source dataset**. These are dataset counts, not a claim about the number of unique JLPT exam questions.

### Mock-test availability

| Level | Availability |
| :---: | --- |
| N5 | 7 practice tests available |
| N4 | 5 practice tests available |
| N3 | 5 practice tests available |
| N2 | 5 practice tests available |

Mock-test questions are original practice material written for Mochingo. The test layout follows the general structure of the Japanese-Language Proficiency Test, but Mochingo is an independent project. Scores are estimates and are **not official JLPT scaled results**.

## Getting Started

### Prerequisites

- **Node.js 20 or later** (the GitHub Pages workflow uses Node.js 20)
- npm, which is distributed with Node.js

### Local development

```bash
# Clone the repository
git clone https://github.com/aayushhh13/mochingo.git

# Move into the project directory
cd mochingo

# Install dependencies
npm ci

# Start the Vite development server
npm run dev
```

Vite will print the local development URL in the terminal. Open that address in your browser to use Mochingo.

## Development Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server. |
| `npm run lint` | Run ESLint across the project. |
| `npm test` | Execute the Vitest test suite. |
| `npm run check:stats` | Verify that the precomputed study-deck totals match the source datasets. |
| `npm run build` | Build the production app. The `prebuild` hook verifies deck statistics first. |
| `npm run build:root` | Build for deployment at a domain root (`/`) instead of the `/mochingo/` project path. |
| `npm run preview` | Preview the production build locally. |

### Updating study datasets

Study content is maintained in the data modules under `src/data/`. The precomputed totals in `src/data/deckStats.js` are checked before a production build. After changing the vocabulary, kanji, or conjugation source data, run:

```bash
npm run check:stats -- --write
npm run check:stats
npm run build
```

After any content change, rebuild and check the consolidated datasets:

```bash
node scripts/build-datasets.mjs
node scripts/verify-datasets.mjs
```

**Dictionary updates.** Word classes come from JMdict and kanji data from KANJIDIC2. EDRDG requires projects to keep this data current, so run `node scripts/check-edrdg.mjs <folder>` at every content update and at least once a month. The script's header says which files to download. Last compared: 23 December 2026.

**Keep learner identifiers stable.** Vocabulary and kanji progress is associated with card identifiers stored in the browser. Do not change, recycle, or reuse existing IDs when editing the datasets; doing so can cause a learner's saved progress to point to the wrong item.

## Architecture

Mochingo is a single-page application built with React and Vite. Study areas are separated into feature components and loaded on demand. Reusable hooks keep flashcard and drill behaviour consistent, while utility modules contain Japanese text handling, practice engines, and browser-based persistence.

```text
mochingo/
├── public/                 # App icons and public PWA assets
├── scripts/
│   └── check-deck-stats.mjs
├── src/
│   ├── assets/             # Illustrations and interface assets
│   ├── components/         # Home screen and learning experiences
│   ├── data/               # Vocabulary, kanji, kana, and grammar datasets
│   ├── hooks/              # Reusable flashcard and practice hooks
│   ├── styles/             # Global styles, themes, and responsive layouts
│   ├── utils/              # Japanese utilities, study engines, and storage
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

### Technology

| Layer | Tools |
| --- | --- |
| UI | React 18, React DOM |
| Build and development | Vite 6, `@vitejs/plugin-react` |
| Language | JavaScript (ES modules) |
| Progressive Web App | `vite-plugin-pwa`, Workbox |
| Styling | CSS, with locally bundled Nunito and Zen Maru Gothic fonts |
| Code quality | ESLint |
| Tests | Vitest |

## Data, Privacy, and Offline Behaviour

- Mochingo needs an account after a short tour. A visitor sees the intro page, may skip logging in, is shown the main pages, and plays the first Roadmap lesson. Then they have to sign up or log in to go on. The tour starts over when the site is opened again. The Terms, Privacy and Copyright pages are always open. Accounts are for ages 13 and over, and learners under 18 need a parent or guardian's permission. A build without the two `VITE_SUPABASE_…` settings has no login and opens directly.
- Learner progress, known-card selections, preferences, and review state are stored in the browser's local storage on the current device/profile.
- Learners sign up with an email address and password. Their progress is saved to their account (Supabase) and joined across devices, and a signed-in device keeps working offline. The tables and access rules are in `supabase/migrations`, and the emails with codes are in `supabase/templates`.
- Words and kana play computer-voice files from `public/audio`, downloaded on first tap and then cached. Bumpo Bash, and any word without a file, uses the browser's Web Speech API, whose quality depends on the device.
- The PWA configuration registers an automatically updated service worker and caches static application assets and font files. Offline behaviour depends on the assets having been cached by the browser; the first visit still requires a network connection.

## Keyboard Shortcuts

From the home-screen study picker, use the following number keys to open a section:

| Key | Destination |
| :---: | --- |
| `1` | Vocabulary Flashcards |
| `2` | Kanji Flashcards |
| `3` | Kanji Bash |
| `4` | Bumpo Bash |
| `5` | Vocab Bash |
| `6` | My Progress |

## Deployment

The repository includes a GitHub Actions workflow at `.github/workflows/deploy.yml`. It runs on pushes to `main` (and can be started manually), installs dependencies with `npm ci`, builds the application, and publishes the `dist/` directory to GitHub Pages.

The default Vite production base path is `/mochingo/`, which is suitable for a GitHub Pages project site. For hosting at the root of a domain, use `npm run build:root`.

## Credits and Acknowledgements

- Sources, licences and terms are listed in the app under **Profile → Copyright and data sources**, and in [COPYRIGHT-AND-IP-NOTICE.md](COPYRIGHT-AND-IP-NOTICE.md).
- Baseline data: Jonathan Waller's JLPT Resources (CC BY), [hanabira.org](https://hanabira.org/) (CC BY 4.0), and JMdict and KANJIDIC2 from EDRDG (CC BY-SA 4.0).
- `node scripts/build-licences.mjs` refreshes the font and library licence texts after a dependency change.
- Japanese voice: made with [VOICEVOX](https://voicevox.hiroshiba.jp/), credit **VOICEVOX:四国めたん**. `node scripts/build-audio.mjs` makes files for new words; the steps are at the top of that script.

Please retain applicable attribution when redistributing or adapting third-party study material.

## License

All rights reserved in the original Mochingo material. Third-party material keeps its own licence. See [COPYRIGHT-AND-IP-NOTICE.md](COPYRIGHT-AND-IP-NOTICE.md).

---

<div align="center">
  <p><strong>毎日少しずつ。着実に。</strong></p>
  <p><em>A little every day. Steady progress.</em></p>
  <sub>Made with care for Japanese learners.</sub>
</div>
