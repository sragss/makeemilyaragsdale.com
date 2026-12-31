import { anthropic } from "@ai-sdk/anthropic";
import {
  convertToModelMessages,
  streamText,
  smoothStream,
  safeValidateUIMessages,
} from "ai";
import { WEDDING_CONCIERGE_SYSTEM_PROMPT } from "@/lib/wedding-concierge-prompt";

export const maxDuration = 60;
export const runtime = "nodejs";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

function getSystemPrompt() {
  const currentDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeZone: "America/Mexico_City",
  }).format(new Date());

  return [
    WEDDING_CONCIERGE_SYSTEM_PROMPT,
    `Current date in San Miguel de Allende: ${currentDate}.`,
  ].join("\n\n");
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "Chat is not configured." },
      { status: 503 }
    );
  }

  const invalidRequest = () => Response.json({ error: "Invalid request." }, { status: 400 });
  const reader = req.body?.getReader();
  if (!reader) return invalidRequest();

  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) {
        void reader.cancel().catch(() => {});
        return Response.json({ error: "Request is too large." }, { status: 413 });
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return invalidRequest();
  } finally {
    reader.releaseLock();
  }

  let messages;
  try {
    const input = JSON.parse(body);
    if (!Array.isArray(input?.messages) || input.messages.length > 32) return invalidRequest();
    const validated = await safeValidateUIMessages({ messages: input.messages });
    if (!validated.success) return invalidRequest();
    if (validated.data.at(-1)?.role !== "user" || validated.data.some((message) =>
      message.role === "system" || message.parts.some((part) =>
        part.type === "file" || (message.role === "user" &&
          (part.type !== "text" || part.text.length > 8000))
      )
    )) return invalidRequest();
    messages = await convertToModelMessages(validated.data, { ignoreIncompleteToolCalls: true });
  } catch {
    return invalidRequest();
  }

  const result = streamText({
    model: anthropic(MODEL),
    system: getSystemPrompt(),
    messages,
    abortSignal: req.signal,
    experimental_transform: smoothStream({ chunking: "word", delayInMs: 18 }),
    maxOutputTokens: 4096,
    temperature: 0.4,
    tools: {
      web_search: anthropic.tools.webSearch_20250305({
        maxUses: 4,
        userLocation: {
          type: "approximate",
          country: "MX",
          city: "San Miguel de Allende",
          timezone: "America/Mexico_City",
        },
      }),
      web_fetch: anthropic.tools.webFetch_20250910({ maxUses: 2 }),
    },
  });

  return result.toUIMessageStreamResponse({
    sendSources: true,
  });
}
