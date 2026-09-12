"use client";

import { getDB } from "./db";

const ENV_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY ?? "";
const DEFAULT_MODEL = "gemma-4-31b-it";

type Role = "user" | "model";
export type ChatMsg = { role: Role; text: string };
export type GenerateOpts = {
  model?: string;
  systemInstruction?: string;
  temperature?: number;
  json?: boolean;
  signal?: AbortSignal;
};

export const MODEL_OPTIONS = [
  { id: "gemma-4-31b-it", label: "Gemma 4 31B IT" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { id: "gemini-flash-latest", label: "Gemini Flash (latest)" },
];

export function geminiKey(): string {
  try {
    return getDB().settings.geminiKey || ENV_KEY;
  } catch {
    return ENV_KEY;
  }
}
export function currentModel(): string {
  try {
    return getDB().settings.geminiModel || DEFAULT_MODEL;
  } catch {
    return DEFAULT_MODEL;
  }
}
export function modelLabel(id = currentModel()) {
  return MODEL_OPTIONS.find((m) => m.id === id)?.label ?? id;
}
/** Live model calls only happen with a key; otherwise the local engine answers. */
export function llmAvailable() {
  return !!geminiKey();
}

async function callGenerate(contents: { role: Role; parts: { text: string }[] }[], opts: GenerateOpts = {}) {
  const key = geminiKey();
  if (!key) throw new Error("No Gemini API key — add one in Settings");
  const model = opts.model ?? currentModel();
  const isGemma = model.startsWith("gemma");
  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.6,
      ...(opts.json && !isGemma ? { responseMimeType: "application/json" } : {}),
    },
  };
  if (opts.systemInstruction) {
    // Gemma models on the Gemini API reject systemInstruction — fold it into the first turn instead.
    if (isGemma) {
      const first = contents[0];
      if (first) first.parts = [{ text: `${opts.systemInstruction}\n\n---\n\n${first.parts.map((p) => p.text).join("")}` }];
    } else {
      body.systemInstruction = { parts: [{ text: opts.systemInstruction }] };
    }
  }
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: opts.signal,
  });
  if (!res.ok) {
    const text = await res.text();
    let msg = text;
    try {
      msg = JSON.parse(text).error?.message ?? text;
    } catch {
      /* keep raw */
    }
    throw new Error(`Gemini ${res.status}: ${msg.slice(0, 200)}`);
  }
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  return (j.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
}

/** Single-prompt generation. */
export async function generate(prompt: string, opts?: GenerateOpts): Promise<string> {
  return callGenerate([{ role: "user", parts: [{ text: prompt }] }], opts);
}

/** Multi-turn chat. */
export async function chat(messages: ChatMsg[], opts?: GenerateOpts): Promise<{ text: string }> {
  // Gemini requires the conversation to start with a user turn and alternate roles.
  const contents: { role: Role; parts: { text: string }[] }[] = [];
  for (const m of messages) {
    const last = contents[contents.length - 1];
    if (last && last.role === m.role) last.parts[0].text += `\n\n${m.text}`;
    else contents.push({ role: m.role, parts: [{ text: m.text }] });
  }
  while (contents[0]?.role === "model") contents.shift();
  return { text: await callGenerate(contents, opts) };
}

/** Pull the first JSON object/array out of a model reply (tolerates ```json fences and chatter). */
export function extractJSON<T>(raw: string): T {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const src = fenced ? fenced[1] : raw;
  const start = src.search(/[{[]/);
  if (start < 0) throw new Error("No JSON in model reply");
  const open = src[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return JSON.parse(src.slice(start, i + 1)) as T;
  }
  throw new Error("Unterminated JSON in model reply");
}

export async function generateJSON<T>(prompt: string, opts?: GenerateOpts): Promise<T> {
  const raw = await generate(prompt, { ...opts, json: true, temperature: opts?.temperature ?? 0.3 });
  return extractJSON<T>(raw);
}

export async function testConnection(): Promise<{ ok: boolean; message: string }> {
  try {
    const t = await generate("Reply with exactly: ok", { temperature: 0 });
    return { ok: true, message: `Connected — ${modelLabel()} replied “${t.trim().slice(0, 20)}”` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

/** Fake streaming: reveal text progressively (word-aware so it reads naturally). */
export function fakeStream(text: string, cb: (chunk: string) => void, ms = 16): () => void {
  const tokens = text.match(/\S+\s*|\s+/g) ?? [text];
  let i = 0;
  let out = "";
  const id = setInterval(() => {
    // Speed up for long replies so nothing takes more than ~2.5s to reveal.
    const step = Math.max(1, Math.ceil(tokens.length / 150));
    for (let k = 0; k < step && i < tokens.length; k++) out += tokens[i++];
    cb(out);
    if (i >= tokens.length) clearInterval(id);
  }, ms);
  return () => clearInterval(id);
}
