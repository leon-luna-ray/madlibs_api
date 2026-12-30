# The Weekly Blank

[![Deploy to Cloudflare Workers](https://github.com/leon-luna-ray/madlibs_api/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/leon-luna-ray/madlibs_api/actions/workflows/deploy.yml)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fweeklyblank.rayluna.app&label=website)](https://weeklyblank.rayluna.app/)
[![Last commit](https://img.shields.io/github/last-commit/leon-luna-ray/madlibs_api/main)](https://github.com/leon-luna-ray/madlibs_api/commits/main)
[![Node version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fleon-luna-ray%2Fmadlibs_api%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&color=339933)](./package.json)

A silly newspaper with words missing. You send in the words without seeing the story, then read the front page. AI writes a new story, with a photo, every Monday.

[🚀 https://weeklyblank.rayluna.app/](https://weeklyblank.rayluna.app/)

![The front page, with a headline that has a word missing](./docs/images/weekly-blank.png)

## Screenshots

![A finished story, with the player's words in black boxes](./docs/images/finished-story.png)

| Sending in a word | Back issues | On a phone |
|---|---|---|
| ![The newsroom asking for a job, with "plumber" typed in large letters](./docs/images/word.png) | ![A list of headlines with missing words](./docs/images/back-issues.png) | ![The front page on a phone](./docs/images/phone.png) |

## Features

- **Front page:** this week's story, with a black box where a word is missing from the headline.
- **One word at a time:** each kind of word comes with help and an example. Your words stay in your browser, and a refresh doesn't lose them.
- **Your story:** share it, copy it, print it or start again with new words.
- **Saved stories:** keep the ones you like in your browser, and read them again later.
- **Back issues:** every story so far.
- **API:** the stories as JSON, for your own version of the game.

## Setup

You need [pnpm](https://pnpm.io/installation) and the Node version in `.nvmrc`.

```sh
nvm install
pnpm install
pnpm build
pnpm db:local
```

Run the Worker and the site in two terminals, then open `http://localhost:5173`:

```sh
pnpm worker
pnpm dev
```

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the site with live reload |
| `pnpm worker` | Runs the Worker with the last build at `http://localhost:8787` |
| `pnpm db:local` | Sets up the local database |
| `pnpm build` | Writes the site to `dist` |
| `pnpm typecheck` | Checks types in the site and the Worker |
| `pnpm test` | Runs the tests |
| `pnpm sample 3` | Prints three AI stories without saving them |
| `pnpm starters` | Rebuilds the starter stories after a change to `stories/starters.json` |
| `pnpm photos` | Makes any missing starter photos |

`pnpm sample` and `pnpm photos` use Workers AI, so sign in first with `pnpm exec wrangler login`.

## API

| Route | Returns |
|---|---|
| `GET /api/v1/stories` | Every story, newest first. Takes `limit` (up to 50) and `offset`. |
| `GET /api/v1/stories/latest` | This week's story |
| `GET /api/v1/stories/random` | A random story. Add `exclude` with a slug to skip one. |
| `GET /api/v1/stories/{slug}` | One story |

It only reads stories and allows 60 requests a minute. `/developers` on the site shows what a story looks like.

## How a story gets printed

A scheduled job runs every Monday, and again on Tuesday and Wednesday if Monday's failed. The AI writes a news report, which must pass a set of checks and a second AI review before it's saved with its photo. If nothing passes, the last story stays on the front page.

## Project structure

| Folder | What's in it |
|---|---|
| `src` | The Vue site |
| `src/lib/story.ts` | The story format, shared by the site and the Worker |
| `worker` | The API and the weekly job |
| `stories` | The starter stories |
| `migrations` | The database |
| `tests` | Tests for the stories, the API, the weekly job and the game |

## Technologies

- Vue, Pinia, Tailwind CSS and Vite
- Cloudflare Workers, D1, R2 and Workers AI

## Links

- Live site: [https://weeklyblank.rayluna.app/](https://weeklyblank.rayluna.app/)
- App URL: [https://weekly-blank.rayluna.workers.dev/](https://weekly-blank.rayluna.workers.dev/)
- Repo: [https://github.com/leon-luna-ray/madlibs_api/](https://github.com/leon-luna-ray/madlibs_api/)
