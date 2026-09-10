"use client";

const KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
const MODEL_FLASH = "gemini-2.5-flash";
const MODEL_PRO = "gemini-2.5-pro";

type Role = "user" | "model";
export type ChatMsg = { role: Role; text: string };
export type GenerateOpts = {
  model?: string; // flash | pro
  systemInstruction?: string;
  tools?: { name: string; description: string; parameters?: unknown }[];
  temperature?: number;
};

function getKeyOrThrow(): string {
  if (!KEY) throw new Error("NEXT_PUBLIC_GEMINI_API_KEY missing");
  return KEY;
}

async function callGenerate(
  model: string,
  contents: { role: Role; parts: { text: string }[] }[],
  opts?: GenerateOpts
) {
  const key = getKeyOrThrow();
  const body: Record<string, unknown> = {
    contents,
    generationConfig: { temperature: opts?.temperature ?? 0.7 },
  };
  if (opts?.systemInstruction) body.systemInstruction = { parts: [{ text: opts.systemInstruction }] };
  if (opts?.tools?.length) body.tools = [{ functionDeclarations: opts.tools }];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as {
    candidates?: { content: { parts: ({ text?: string; functionCall?: { name: string; args: unknown } })[] } }[];
    error?: { message: string };
  };
  if (j.error) throw new Error(j.error.message);
  return j;
}

function extractText(j: Awaited<ReturnType<typeof callGenerate>>): string {
  return j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}

function extractFunctionCalls(j: Awaited<ReturnType<typeof callGenerate>>): { name: string; args: unknown }[] {
  return (j.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => p.functionCall)
    .map((p) => p.functionCall!);
}

/** Non-streaming generate — single prompt */
export async function generate(prompt: string, opts?: GenerateOpts): Promise<string> {
  if (!KEY) return `[MOCK] ${prompt.slice(0, 140)} — set NEXT_PUBLIC_GEMINI_API_KEY for live calls`;
  const model = opts?.model ?? MODEL_FLASH;
  const j = await callGenerate(model, [{ role: "user", parts: [{ text: prompt }] }], opts);
  const fc = extractFunctionCalls(j);
  if (fc.length) return JSON.stringify({ functionCalls: fc, text: extractText(j) });
  return extractText(j);
}

/** Chat (multi-turn) */
export async function chat(messages: ChatMsg[], opts?: GenerateOpts): Promise<{ text: string; functionCalls: { name: string; args: unknown }[] }> {
  if (!KEY) return { text: `[MOCK CHAT] ${messages.at(-1)?.text.slice(0, 100)}`, functionCalls: [] };
  const model = opts?.model ?? MODEL_FLASH;
  const contents = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  const j = await callGenerate(model, contents, opts);
  return { text: extractText(j), functionCalls: extractFunctionCalls(j) };
}

/** Heavy synthesis on pro model */
export async function synthesize(prompt: string, opts?: Omit<GenerateOpts, "model">): Promise<string> {
  return generate(prompt, { ...opts, model: MODEL_PRO });
}

/** Fake streaming by typing out full response */
export function fakeStream(text: string, cb: (chunk: string) => void, ms = 14): () => void {
  let i = 0;
  const id = setInterval(() => {
    cb(text.slice(0, ++i));
    if (i >= text.length) clearInterval(id);
  }, ms);
  return () => clearInterval(id);
}

/** Real SSE streaming (optional) — caller consumes via onChunk */
export async function streamGenerate(prompt: string, onChunk: (t: string) => void, opts?: GenerateOpts): Promise<string> {
  if (!KEY) {
    const mock = await generate(prompt, opts);
    fakeStream(mock, onChunk);
    // wait for fake stream
    await new Promise((r) => setTimeout(r, mock.length * 14 + 50));
    return mock;
  }
  const model = opts?.model ?? MODEL_FLASH;
  const key = getKeyOrThrow();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: opts?.temperature ?? 0.7 },
      }),
    }
  );
  if (!res.ok || !res.body) throw new Error(`Gemini stream ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    // SSE lines: data: {...}
    for (const line of chunk.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      try {
        const j = JSON.parse(trimmed.slice(5));
        const t = j.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        if (t) { full += t; onChunk(full); }
      } catch { /* ignore partial */ }
    }
  }
  return full;
}
