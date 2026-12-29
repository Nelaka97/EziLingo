# EziLingo 🦔

Learn A1 Latvian with Ezītis the hedgehog. A game on a journey around Latvia, for phones, tablets and computers.

## What is in it

- **870 words** in 72 topics, each with a picture, English translation, word forms, an example sentence and a recording.
- **Your own daily amount.** Choose from 1 to 50 new words a day. The game gives you exactly that many and brings old words back just before you would forget them.
- **24 grammar lessons** (endings, verbs, past and future, "man patīk" and more) with 192 questions, plus the alphabet.
- **12 conversations** and **12 town challenges** with stamps to collect.
- **8 games:** berry rain, memory, one minute, he or she, numbers, the clock, listening and sentences.
- Streaks, berries, levels, 12 Latvian signs as badges, and hats and scarves for the hedgehog.
- Works without an account and mostly offline. Google sign-in is optional.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev      # opens a local copy
npm test         # checks the course and the learning rules
npm run build    # makes the finished site in dist/
```

## Put it online

Nothing needs to be configured for the basic version.

**Cloudflare Pages:** Workers & Pages, Create, Pages, connect this repository. Build command `npm run build`, output folder `dist`.

**Vercel:** Add New, Project, import this repository, Deploy. The settings come from `vercel.json`.

Every push to `main` then updates the site.

## Turn on Google sign-in (optional)

Without it, progress is saved in each person's browser. With it, progress follows them to every device and they can join a weekly points board. The free Firebase plan is enough for a group of friends.

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com). Google Analytics is not needed.
2. **Authentication**, Sign-in method: turn on **Google**. Under Settings, Authorized domains, add your site's address (for example `ezilingo.pages.dev`).
3. **Firestore Database**: create a database in production mode, in a European region. Open the **Rules** tab, paste in the contents of [`firestore.rules`](firestore.rules) and publish. Do not skip this step: the rules keep each person's progress private.
4. **Project settings**, Your apps: add a **Web app** and copy its values into these environment variables on Cloudflare or Vercel:

   | Variable | Firebase value |
   | --- | --- |
   | `VITE_FIREBASE_API_KEY` | `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` |
   | `VITE_FIREBASE_APP_ID` | `appId` |

5. Deploy again. The "Sign in with Google" button appears on the welcome screen and under **Me**.

These four values are public identifiers that every visitor's browser receives. The rules in step 3 are what protects the data.

What is stored: the person's game progress, and only if they switch on the weekly board, their first name, points, streak and hedgehog outfit. "Delete my account" in the game removes all of it.

## Change the course

The texts are plain files in `content/`: `words/` (one file per town), `grammar.txt`, `dialogues.txt` and `places.txt`. After a change:

```sh
npm run content                          # rebuilds src/data
pip install "sherpa-onnx<2" soundfile    # once, also needs ffmpeg
python3 tools/build-audio.py <voice folder> [pack names]   # records new or changed sentences
npm test                                 # tells you if a recording is missing
```

The voice folder is `vits-piper-lv_LV-aivars-medium` from the [sherpa-onnx releases](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models).

## How it is built

Vite, React and TypeScript, with no server. `src/lib` holds the learning rules (daily words, reviews, streaks), `src/screens` the pages and games, `src/ui` the drawings and buttons, and `src/cloud` the optional Firebase part, which is only downloaded when it is set up.

## Credits

- Voice: [Piper Latvian "Aivars"](https://huggingface.co/RaivisDejus/Piper-lv_LV-Aivars-medium), CC0. It is computer-made, so trust your teacher over the app on fine points of pronunciation.
- Flags: [flag-icons](https://github.com/lipis/flag-icons), MIT.
- Fonts: Grandstander and Atkinson Hyperlegible Next, SIL Open Font License.
- Drawings, sounds, course texts and signs were made for this game.
