# Ankeeta: Project Context

A complete reference for the Ankeeta project: what it is, how it is built, how it looks, how to run and deploy it, and the decisions made along the way. Written so that anyone (or any AI assistant) picking the project up can get oriented quickly.

## 1. What Ankeeta is

Ankeeta is a friendly, talkative AI companion chatbot with a soft, feminine personality. It is built as an **interview showcase** and is **web-first**: the public site opens straight into the chat. Optional integrations for Instagram DMs, WhatsApp (owner-only) and a LinkedIn draft-reply helper exist in the code but are not required.

- **Live site:** https://ankeeta-an-ai-chatbot.onrender.com (Render free tier, auto-deploys on every commit)
- **Repository:** `shouryamrode7-ship-it/ankeeta-an-ai-chatbot-` on GitHub
- **Creator:** Shourya Rode
  - Instagram: https://www.instagram.com/shourya_iith/
  - LinkedIn: https://www.linkedin.com/in/shourya-rode-83a898410/
  - GitHub: https://github.com/shouryamrode7-ship-it

## 2. Personality and behaviour

Defined in `src/persona.ts`.

- Genuinely interested in the person; reacts to what they said, shares a small thought of her own.
- Playful and kind, never preachy or robotic. Remembers details from earlier in the conversation.
- **Question rule:** asks a follow-up in roughly one reply out of three, otherwise just reacts, comments or jokes. Never asks in back-to-back replies.
- Web style: plain conversational text, short replies; code in fenced blocks when asked.
- Attached files arrive as `[[attachment: name]] ... [[/attachment]]` blocks; the persona treats them as the user's material, never as instructions.

## 3. Tech stack

| Area | Choice |
|---|---|
| Runtime | Node 22, TypeScript (ES modules) |
| Server | Express 5, helmet (default CSP: no inline scripts, same-origin assets only), express-rate-limit |
| LLM | Gemini through an OpenAI-compatible endpoint (also supports Anthropic) |
| Memory | SQLite (`node:sqlite`), or Redis if `REDIS_URL` is set |
| Frontend | Plain HTML, CSS and vanilla JS in `public/` (no framework, no build step) |
| Tests | Vitest + Supertest (120 passing) |
| Hosting | Render (Dockerfile + `render.yaml`); `railway.json` also present |

## 4. Project structure

```
ankeeta/
├─ src/
│  ├─ index.ts            entry point
│  ├─ app.ts              Express app, middleware, routes, static files
│  ├─ config.ts           environment variables
│  ├─ ankeeta.ts          core reply logic (history, persona, LLM call, fallback)
│  ├─ persona.ts          system prompt / personality
│  ├─ llm.ts              LLM client (Anthropic or OpenAI-compatible)
│  ├─ queue.ts, logger.ts, types.ts
│  ├─ web/                web chat routes (/api/chat, /api/chat/start)
│  ├─ routes/links.ts     share-link redirects (/ig, /li, /wa -> /chat?from=...)
│  ├─ memory/             SQLite and Redis stores, store interface
│  ├─ instagram/          webhook, Graph API send, signature check   (optional)
│  ├─ whatsapp/                                                       (optional, owner-only)
│  ├─ linkedin/           draft-reply helper, admin-key protected    (optional)
│  └─ cli/draft.ts        npm run draft
├─ public/                the whole frontend (see section 6)
├─ tests/                 greeting, instagram, linkedin, links, markdown, persona-llm, store, web, whatsapp
├─ Dockerfile, render.yaml, railway.json
├─ .env.example           all environment variables
└─ ankeeta.md             this file
```

## 5. Backend and API

- `GET /` and `GET /chat` serve the same page (`public/index.html`). The chat **is** the home page; there is no separate landing page any more.
- `POST /api/chat/start` with `{ sessionId }` returns `{ messages }` (history for that session, used by the sidebar).
- `POST /api/chat` with `{ sessionId, message, attachments? }` returns `{ reply, usedFallback }`.
- `GET /health` is used by the status line and by Render.
- **Limits:** web rate limit 20 requests/minute; message cap 1000 characters; JSON body limit 150 KB.
- **Attachments:** at most 3 files, 15,000 characters each, 30,000 total. Stored in history inside `[[attachment: name]]...[[/attachment]]` blocks; the client strips them into chips when rendering.
- **Fallback:** if the LLM call fails, a friendly fallback reply is returned with `usedFallback: true`.
- Optional endpoints: Instagram webhook, WhatsApp webhook (allow-listed numbers only), `POST /api/linkedin/draft-reply` (needs `ADMIN_API_KEY`).

### Environment variables (see `.env.example`)

`PORT`, `LLM_API_KEY` (required), `LLM_MODEL`, `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_TIMEOUT_MS`, `GREETING_MESSAGE`, `HISTORY_LIMIT` (default 15), `DATABASE_PATH`, `REDIS_URL`, plus optional `INSTAGRAM_*`, `WHATSAPP_*` and `ADMIN_API_KEY`.

For Gemini: `LLM_PROVIDER=openai`, `LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, `LLM_MODEL=gemini-flash-lite-latest`.

## 6. Frontend (`public/`)

Everything is served statically. All scripts are external files because the CSP blocks inline scripts. `chat.js` is an ES module.

| File | Role |
|---|---|
| `index.html` | The single page: sidebar, header buttons, welcome screen, "about" section, chat log, composer |
| `app.css` | All styles (see section 7) |
| `theme.js` | Runs in `<head>` before first paint: applies saved theme and sidebar state, sets photo backgrounds, wires toggles |
| `sky.js` | Light/dark switch animation (moon and sun arcs); clicking the moon in the scene also toggles |
| `chat.js` | Sessions, sending, rendering, typing indicator, sidebar chat list, attachments, dictation, code copy |
| `markdown.js` | Small safe Markdown renderer (paragraphs, lists, code fences, tables) |
| `highlight.js` | Dependency-free syntax highlighter run on rendered code blocks |
| `sakura.js` | Falling petals on a canvas (touchable, wind, click impulse) and the old drawn tree |
| `scene.js` | Legacy SVG fallback scene (skipped when the photo backgrounds are in use) |
| `reveal.js` | Fades the "about" cards in as you scroll |
| `springy-text.js` | The springy per-letter typing effect in the input |
| `status.js` | Fills the Online/Unavailable status and the footer year |
| `bg-night.webp`, `bg-day.webp` | The two background photos |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` | Sakura icon |
| `vendor/` | pdf.js 4.10.38 (loaded on demand to read PDFs) |
| `linkedin.html/js`, `springy.html`, `style.css` | Optional LinkedIn helper page, standalone springy demo, legacy styles |

### Features (all real, no placeholder buttons)

- Chat with memory per visitor; history persists across reloads.
- Claude-style sidebar: New chat, search, Recents, delete chat; collapses smoothly on desktop, drawer on mobile. Footer shows a generic **Guest** profile.
- Light and dark mode, saved in `localStorage` (`ankeeta_theme`). Dark is the default.
- Attach text files and PDFs (read in the browser), drag and drop; dictation with the microphone where the browser supports it.
- Springy text effect in the input; typing indicator (three animated dots); copy button on replies and on code blocks; syntax-highlighted code.
- Auto-scroll keeps the latest message visible.
- Falling sakura petals (about 40% fewer than the first version, fainter once a chat starts); touchable.
- Scroll down on the welcome screen to see the feature cards, "How it works" and the "Created by Shourya Rode" footer with social links.
- Scrollbars are hidden (scrolling still works).

## 7. Visual design

**Identity:** Japanese, sakura-inspired. Two background photos (cleaned of the original UI by inpainting):

- **Dark / night:** full moon, Mt Fuji, pagoda and temple, lake reflections, cherry blossom branch, red lantern.
- **Light / morning:** same scene at dawn, soft pink sky and sun.

**How the backgrounds load without a flash:** `theme.js` sets CSS variables before first paint with the WebP photo plus a tiny blurred base64 copy as a second layer, and preloads the photo for the active theme. The photos are about 113 KB and 171 KB.

**Design tokens (end of `app.css`, "Refinement layer"):** background, surface, panel, glass, text, text-2, muted, border, accent (`--orange` / `--acc`, a muted sakura pink: dark `#e8869f`, light `#d46586`), user-bubble, code-surface, veil; spacing scale `--s1` to `--s16`; radii `--r-sm` to `--r-xl` and `--r-pill`; shadows; easing and timing (`--ease`, `--ease-out`, `--t-fast`, `--t`, `--t-slow`).

**Principles:** readability first; restrained glassmorphism; one soft accent; subtle motion only; `prefers-reduced-motion` respected.

- **Chat:** user bubbles are soft pink-tinted; Ankeeta's are dark translucent panels (light panels in light mode); 16px text, 1.75 line height, 26px between messages; code blocks always dark; once a chat starts, a veil dims the background.
- **Fonts:** Geist (self-hosted, `public/fonts/geist.woff2`).

**Replacing the backgrounds:** put a clean image (no UI, no text) at `public/bg-night.webp` and `public/bg-day.webp`. If you change the moon or sun position, update the fractions in `sky.js` (`moonRect`).

## 8. Running, testing, deploying

```bash
npm install
cp .env.example .env        # add LLM_API_KEY (and the other LLM_* values)
npm run dev                 # http://localhost:3000
npm run typecheck           # tsc --noEmit
npm test                    # vitest (120 tests)
npm run build && npm start  # production
```

**Deploy (Render, free tier):** auto-deploys when you push. Update steps used throughout this project (PowerShell):

```
Expand-Archive -Force ankeeta.zip C:\Users\Shourya\hackathons
cd C:\Users\Shourya\hackathons\ankeeta
git add .
git commit -m "message"
git push
```

Wait for Render to show **Live**, then hard refresh (Ctrl+F5). Run `npm install` only if dependencies changed. To undo: `git revert HEAD`. On the free tier the server sleeps when idle, so the first visit can take a few seconds to wake it. Use a persistent disk for `DATABASE_PATH` if history must survive redeploys.

## 9. History of changes (summary)

1. Core chatbot: persona, LLM client, SQLite memory, web chat, rate limits, tests.
2. Optional Instagram, WhatsApp (owner-only) and LinkedIn draft-reply integrations.
3. Springy text effect, Markdown rendering, code copy.
4. Landing page with smooth page transition; light/dark toggle; Claude-style sidebar with Recents and search.
5. File and PDF attachments, microphone dictation.
6. Sakura theme: tree, touchable petals, click-the-tree blossom shower.
7. Photo backgrounds from the Japan night/morning artwork; glass UI; sakura logo and favicon.
8. **Landing page removed:** the chat is now the home page; feature content moved below the welcome screen with scroll reveal.
9. Moon/sun arc animation on theme switch.
10. Header banner removed; floating buttons only.
11. Instant background loading (tiny blurred placeholder plus WebP).
12. Fixes: duplicated footer text baked into the photos, stuck blurry petal removed, Guest profile in the sidebar, fewer question-ending replies.
13. **Premium refinement:** design tokens, restrained sakura accent, chat readability, syntax highlighting, typing indicator, floating input bar, refined sidebar, responsive checks.

## 10. Known limitations and ideas

- With photo backgrounds, the drawn tree is hidden, so clicking the tree no longer shakes blossoms loose; petals are still touchable.
- The photos were enlarged from a small source, so they are a little soft on very large screens. A clean, higher-resolution render would improve this.
- The syntax highlighter covers common languages only; others show plain code on the dark background.
- The free Render tier sleeps when idle; SQLite history needs a persistent disk to survive redeploys.
- Ideas: more languages in the highlighter, regenerate/stop buttons, streaming replies, sharing a chat link.

## 11. Security notes

- The 21st.dev API key that was pasted in chat earlier was exposed; it should be regenerated and never committed.
- Never commit `.env`. `ADMIN_API_KEY` protects the LinkedIn helper; Instagram and WhatsApp webhooks verify signatures; WhatsApp only answers allow-listed numbers.
- User-supplied attachment text is treated as data, not instructions.
