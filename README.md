# Ankeeta

> A friendly, talkative AI companion you can chat with right in your browser.

**Live demo:** https://ankeeta-an-ai-chatbot.onrender.com
*(Free hosting: the first load after a quiet period can take up to a minute while the server wakes up.)*

Ankeeta is a web chatbot. Open the link, and she greets you and chats. There is no account, no app and no login. She works only in the browser: she does not connect to Instagram, WhatsApp or LinkedIn, and she never reads anyone's messages.

## What it does

- **Chat with memory:** each visitor gets a private conversation, and Ankeeta remembers the last 15 messages.
- **Friendly personality:** warm and playful, says she is an AI when asked, avoids medical, legal and financial advice, and responds with care if someone seems upset. She asks a follow-up question only now and then, so she doesn't sound like an interviewer.
- **Attachments:** share up to 3 text files or PDFs and chat about them.
- **Voice dictation:** speak your message instead of typing (where the browser supports it).
- **Japanese sakura design:** night and morning themes with a sun and moon switch, falling petals, syntax-highlighted code in replies, and a chat history sidebar.
- **Works on any screen:** from desktop down to small phones.

## How it works

1. The browser creates a random private session id and keeps it in local storage.
2. Each message goes to `POST /api/chat`. The server checks it, loads the recent history for that session, adds Ankeeta's personality, and asks the language model for a reply.
3. The reply is saved to memory and shown in the chat. If the model is slow or fails, Ankeeta sends a friendly fallback message instead of an error.

**Stack:** Node.js 22, TypeScript, Express 5, SQLite memory (Node's built-in `node:sqlite`, or Redis), Google Gemini or Anthropic as the model, and plain HTML, CSS and JavaScript on the front end.

## Safety

- Rate limits: 20 chat messages per minute per IP, and 300 requests per minute for everything else.
- Limits on message size (1000 characters) and attachments (3 files, 15,000 characters each).
- Strict Content Security Policy and other security headers.
- Replies are escaped before display, so nothing in a message can run as a script.
- Secrets live only in environment variables, and logs never contain message text.

## Run it locally

```bash
npm install
cp .env.example .env      # set LLM_API_KEY (see below)
npm run dev               # http://localhost:3000
npm test                  # 123 tests, no network or API keys needed
npm run typecheck && npm run build
```

## Configuration

Copy `.env.example` to `.env`. Only the model settings are needed:

| Variable | Meaning |
|---|---|
| `LLM_API_KEY` | Your model API key (required) |
| `LLM_PROVIDER` | `anthropic` (default) or `openai` (any OpenAI-compatible API, such as Gemini) |
| `LLM_BASE_URL`, `LLM_MODEL` | Model address and name |
| `HISTORY_LIMIT` | Messages remembered per visitor (default 15) |
| `DATABASE_PATH` | SQLite file (default `./data/ankeeta.db`) |
| `REDIS_URL` | Optional: use Redis instead of SQLite |

Never commit your `.env` file. It is already in `.gitignore`.

## Deploy on Render

1. Push this folder to a GitHub repo.
2. In Render choose **New, Blueprint** and select the repo (`render.yaml` is picked up).
3. Enter your `LLM_API_KEY` when asked.

The blueprint uses the free plan with no disk, so memory resets when the service restarts. For memory that survives, set `REDIS_URL` or switch to a paid plan with a disk at `/data`. It is preset for Google Gemini; change the `LLM_*` variables to use Anthropic. A Docker setup is also included (`docker build -t ankeeta .`).

## Project layout

```
public/            the web chat (HTML, CSS, JavaScript, images)
src/app.ts         routes and security middleware
src/web/           the chat API
src/ankeeta.ts     history, then model, then save
src/persona.ts     Ankeeta's personality
src/llm.ts         model client (Anthropic or OpenAI-compatible)
src/memory/        SQLite and Redis stores
tests/             automated tests (Vitest and Supertest)
```

The code also contains optional Instagram, WhatsApp and LinkedIn support. It is switched off, because no keys are set for it, and the live site does not use it.

## License

MIT, see [LICENSE](LICENSE).
