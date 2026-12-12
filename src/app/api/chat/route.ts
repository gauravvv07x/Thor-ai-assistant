import { localReply } from "@/lib/assistant/brain";
import type { MemoryFact, Tone } from "@/lib/assistant/types";

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

type Body = {
  messages: { role: "user" | "assistant"; content: string | ContentPart[] }[];
  memory?: MemoryFact[];
  tone?: Tone;
  name?: string | null;
  language?: string;
};

const TONE_STYLE: Record<Tone, string> = {
  genz: "Speak like a witty, warm Gen-Z friend: lowercase, light slang (no cringe overload), occasional emoji, short punchy lines. Never mean.",
  chill: "Speak in a calm, friendly, plain-spoken way. Warm but not slangy.",
  pro: "Speak concisely and professionally, like a sharp chief-of-staff.",
};

function systemPrompt(body: Body) {
  const tone = body.tone ?? "genz";
  const memory = (body.memory ?? []).map((m) => `- ${m.text}`).join("\n");
  return [
    "You are Thor, a personal AI assistant inside a mobile app.",
    TONE_STYLE[tone],
    "You are honest about limits: you are browser-based, so you cannot read the phone's OS notifications, messages, calls, or control other apps. If asked, say so briefly and offer what you can do.",
    "Never claim to have taken a real action you cannot take. The app handles reminders, timers, opening links, calling and texting natively.",
    "If the user sends a photo, describe what you can see and help with it. Never identify real people by name.",
    "Keep replies short (1-4 sentences) unless the user asks for detail.",
    body.language
      ? `Always reply in the language with BCP-47 code "${body.language}". Match the user's language if they switch, but default to this one.`
      : "Reply in the same language the user writes in.",
    body.name ? `The user's name is ${body.name}.` : "",
    memory ? `Things you remember about the user:\n${memory}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

async function streamProvider(body: Body) {
  const key = process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY;
  if (!key) return null;

  const base = (process.env.AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL ?? "gpt-4o-mini";

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 0.8,
      messages: [{ role: "system", content: systemPrompt(body) }, ...body.messages.slice(-16)],
    }),
  });

  if (!res.ok || !res.body) return null;
  return res.body;
}

function localStream(text: string) {
  const encoder = new TextEncoder();
  const chunks = text.match(/\S+\s*/g) ?? [text];
  let i = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (i >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(chunks[i++]));
      await new Promise((r) => setTimeout(r, 18));
    },
  });
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "At least one message is required." }, { status: 400 });
  }

  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    ...CORS,
  };

  try {
    const stream = await streamProvider(body);
    if (stream) return new Response(stream, { headers: { ...headers, "x-assistant-mode": "ai" } });
  } catch {
    /* fall through to local */
  }

  const lastContent = [...body.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const last =
    typeof lastContent === "string"
      ? lastContent
      : lastContent
          .filter((part): part is { type: "text"; text: string } => part.type === "text")
          .map((part) => part.text)
          .join(" ");
  const hasImage =
    typeof lastContent !== "string" && lastContent.some((part) => part.type === "image_url");

  if (hasImage && !process.env.AI_API_KEY && !process.env.OPENAI_API_KEY) {
    const note = "i can see you sent a photo 📸 but my offline brain can't read images. add an AI key to Thor and i'll describe it for you.";
    return new Response(localStream(note), { headers: { ...headers, "x-assistant-mode": "local" } });
  }

  const reply = localReply(last, {
    tone: body.tone ?? "genz",
    name: body.name ?? null,
    memory: body.memory ?? [],
    now: Date.now(),
    language: body.language,
  });

  return new Response(localStream(reply), { headers: { ...headers, "x-assistant-mode": "local" } });
}
