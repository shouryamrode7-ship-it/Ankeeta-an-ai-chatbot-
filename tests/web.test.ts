import request from "supertest";
import { describe, expect, it } from "vitest";
import { DEFAULT_GREETING } from "../src/persona.js";
import { baseEnv, makeHarness } from "./helpers.js";

const S1 = "a".repeat(24);
const S2 = "b".repeat(24);

describe("web chat", () => {
  it("opens a new chat with Ankeeta's greeting, once, and resumes it on reload", async () => {
    const { app, llm } = makeHarness(baseEnv, { greeting: DEFAULT_GREETING });
    const first = await request(app).post("/api/chat/start").send({ sessionId: S1 });
    expect(first.status).toBe(200);
    expect(first.body.messages).toEqual([{ role: "assistant", content: DEFAULT_GREETING }]);
    const again = await request(app).post("/api/chat/start").send({ sessionId: S1 });
    expect(again.body.messages).toEqual([{ role: "assistant", content: DEFAULT_GREETING }]);
    expect(llm.calls).toHaveLength(0);
  });

  it("starts empty when no greeting is configured", async () => {
    const { app } = makeHarness();
    expect((await request(app).post("/api/chat/start").send({ sessionId: S1 })).body.messages).toEqual([]);
  });

  it("answers messages via the LLM using the web channel and remembers the greeting + context", async () => {
    const { app, llm } = makeHarness(baseEnv, { greeting: DEFAULT_GREETING });
    await request(app).post("/api/chat/start").send({ sessionId: S1 });
    const res = await request(app).post("/api/chat").send({ sessionId: S1, message: "my day is great!" });
    expect(res.status).toBe(200);
    expect(res.body.reply).toContain("my day is great!");
    expect(llm.calls[0]?.channel).toBe("web");
    expect(llm.calls[0]?.system).toContain("Channel: web");
    const sent = llm.calls[0]!.messages;
    expect(sent.at(-1)).toEqual({ role: "user", content: "my day is great!" });
    expect(sent.some((m) => m.role === "assistant" && m.content === DEFAULT_GREETING)).toBe(true);
  });

  it("keeps different visitors separate", async () => {
    const { app, llm } = makeHarness();
    await request(app).post("/api/chat").send({ sessionId: S1, message: "I'm Alice" });
    await request(app).post("/api/chat").send({ sessionId: S2, message: "I'm Bob" });
    expect(llm.calls[1]?.messages).toEqual([{ role: "user", content: "I'm Bob" }]);
  });

  it("validates session ids and messages", async () => {
    const { app } = makeHarness();
    expect((await request(app).post("/api/chat").send({ sessionId: "short", message: "hi" })).status).toBe(400);
    expect((await request(app).post("/api/chat").send({ sessionId: "../../etc/passwd-0000000000" , message: "hi" })).status).toBe(400);
    expect((await request(app).post("/api/chat/start").send({})).status).toBe(400);
    expect((await request(app).post("/api/chat").send({ sessionId: S1, message: "   " })).status).toBe(400);
    expect((await request(app).post("/api/chat").send({ sessionId: S1, message: "x".repeat(1001) })).status).toBe(400);
  });

  it("returns a friendly fallback when the LLM fails", async () => {
    const { app, llm } = makeHarness();
    llm.failNext = true;
    const res = await request(app).post("/api/chat").send({ sessionId: S1, message: "hello there friend" });
    expect(res.status).toBe(200);
    expect(res.body.usedFallback).toBe(true);
    expect(res.body.reply).toMatch(/hiccup/i);
  });

  it("rate limits a flood of requests from one IP (cost protection)", async () => {
    const { app } = makeHarness();
    let last = 0;
    for (let i = 0; i < 25; i++) last = (await request(app).post("/api/chat").send({ sessionId: S1, message: `m${i}` })).status;
    expect(last).toBe(429);
  });

  it("serves the chat at / and /chat, and share links point to it", async () => {
    const { app } = makeHarness();
    const page = await request(app).get("/chat");
    expect(page.status).toBe(200);
    expect(page.text).toContain("chat-form");
    expect((await request(app).get("/")).text).toContain("chat-form");
    expect((await request(app).get("/ig")).headers.location).toBe("/chat?from=instagram");
  });

  it("passes attached file text to the model and keeps it in the history", async () => {
    const { app, llm } = makeHarness();
    const res = await request(app)
      .post("/api/chat")
      .send({ sessionId: S1, message: "summarise this", attachments: [{ name: "notes[1].txt", text: "Buy milk. Call Sam." }] });
    expect(res.status).toBe(200);
    const sent = llm.calls[0]!.messages.at(-1)!.content;
    expect(sent).toContain("summarise this");
    expect(sent).toContain("[[attachment: notes 1 .txt]]\nBuy milk. Call Sam.\n[[/attachment]]");
    const reopened = await request(app).post("/api/chat/start").send({ sessionId: S1 });
    expect(JSON.stringify(reopened.body.messages)).toContain("Buy milk");
  });

  it("accepts a file with no message, and rejects bad or oversized attachments", async () => {
    const { app } = makeHarness();
    const ok = await request(app).post("/api/chat").send({ sessionId: S1, attachments: [{ name: "a.txt", text: "hello" }] });
    expect(ok.status).toBe(200);
    const bad = [
      { sessionId: S1, message: "x", attachments: "nope" },
      { sessionId: S1, message: "x", attachments: [{ name: "a.txt" }] },
      { sessionId: S1, message: "x", attachments: [{ name: "a.txt", text: "   " }] },
      { sessionId: S1, message: "x", attachments: Array.from({ length: 4 }, () => ({ name: "a", text: "b" })) },
      { sessionId: S1, message: "x", attachments: Array.from({ length: 3 }, () => ({ name: "a", text: "z".repeat(14_000) })) },
    ];
    for (const body of bad) expect((await request(app).post("/api/chat").send(body)).status).toBe(400);
  });
});

describe("security headers", () => {
  it("sets CSP, no-framing, no-referrer, permissions policy and no-store on the API", async () => {
    const { app } = makeHarness();
    const res = await request(app).post("/api/chat/start").send({ sessionId: S1 });
    expect(res.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(res.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
    expect(res.headers["permissions-policy"]).toContain("camera=()");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("does not serve dotfiles or source files", async () => {
    const { app } = makeHarness();
    for (const path of ["/.env", "/.git/config", "/package.json", "/src/app.ts", "/data/ankeeta.db"]) {
      expect((await request(app).get(path)).status).toBe(404);
    }
  });
});
