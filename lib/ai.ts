/**
 * Thin chat-completions client.
 *
 * Every AI feature in the product funnels through `chatCompletion` so the
 * provider is configured in exactly one place. It works with plain OpenAI,
 * and with OpenRouter (including its free tier) via OPENROUTER_API_KEY.
 *
 * Config is resolved per call (not cached at module load) so keys added to
 * .env during `next dev` take effect without a manual restart.
 */

const OPENROUTER_URL = "https://openrouter.ai/api/v1";
const OPENAI_URL = "https://api.openai.com/v1";

type AiConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  provider: "openrouter" | "openai";
};

function getAiConfig(): AiConfig | null {
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  const explicitAiKey = process.env.AI_API_KEY;
  const apiKey = explicitAiKey || openRouterKey;

  if (!apiKey) return null;

  // An OpenRouter key takes over when no explicit OpenAI key is present, even
  // though .env may still carry the default AI_BASE_URL / AI_MODEL values.
  const usingOpenRouter = !explicitAiKey && Boolean(openRouterKey);

  const configuredBaseUrl = process.env.AI_BASE_URL;
  const baseUrl = usingOpenRouter
    ? configuredBaseUrl && configuredBaseUrl !== OPENAI_URL
      ? configuredBaseUrl
      : OPENROUTER_URL
    : configuredBaseUrl ?? OPENAI_URL;

  const configuredModel = process.env.AI_MODEL;
  const model =
    configuredModel && !(usingOpenRouter && configuredModel === "gpt-4o-mini")
      ? configuredModel
      : usingOpenRouter
        ? "openrouter/free"
        : "gpt-4o-mini";

  return {
    apiKey,
    baseUrl,
    model,
    provider: /openrouter\.ai/i.test(baseUrl) ? "openrouter" : "openai",
  };
}

export function isAiConfigured(): boolean {
  return getAiConfig() !== null;
}

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export class AiError extends Error {}

function headers(config: AiConfig): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`,
    ...(config.provider === "openrouter"
      ? {
          "HTTP-Referer":
            process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
          "X-Title": process.env.NEXT_PUBLIC_APP_NAME ?? "Cosmora",
        }
      : {}),
  };
}

type ChatOptions = {
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  /** OpenRouter reasoning budget. Use "none" when output must not be eaten by thinking. */
  reasoningEffort?: "none" | "low" | "medium" | "high";
};

function messageContent(payload: unknown): string | null {
  const content = (payload as { choices?: { message?: { content?: unknown } }[] })
    ?.choices?.[0]?.message?.content;

  if (typeof content === "string" && content.trim() !== "") return content;

  if (Array.isArray(content)) {
    const text = content
      .map((part) =>
        typeof part === "string"
          ? part
          : typeof part === "object" && part !== null &&
              "text" in part && typeof (part as { text: unknown }).text === "string"
            ? (part as { text: string }).text
            : ""
      )
      .join("");
    if (text.trim() !== "") return text;
  }

  return null;
}

async function chatCompletion(
  messages: ChatMessage[],
  options: ChatOptions = {}
): Promise<string> {
  const config = getAiConfig();

  if (!config) {
    throw new AiError(
      "No AI key is set. Add OPENROUTER_API_KEY (or AI_API_KEY) to .env — see .env.example."
    );
  }

  const endpoint = `${config.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const base = {
    model: config.model,
    messages,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.maxTokens ?? 1024,
  };

  const reasoning =
    config.provider === "openrouter" && options.reasoningEffort
      ? { reasoning: { effort: options.reasoningEffort } }
      : {};
  const jsonFormat = options.json
    ? { response_format: { type: "json_object" } }
    : {};

  // Some free OpenRouter models reject response_format or spend the whole
  // token budget on reasoning, so try progressively simpler bodies.
  const candidates: Record<string, unknown>[] = [
    { ...base, ...reasoning, ...jsonFormat },
  ];
  if (options.json) candidates.push({ ...base, ...reasoning });
  if (options.reasoningEffort) candidates.push({ ...base, ...jsonFormat });
  if (options.json) candidates.push({ ...base });

  let lastError = new AiError("AI request returned an empty response.");

  for (const candidate of candidates) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: headers(config),
      body: JSON.stringify(candidate),
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      if (response.status === 400 || response.status === 422) {
        lastError = new AiError(`AI request failed (${response.status}): ${detail}`);
        continue;
      }
      throw new AiError(`AI request failed (${response.status}): ${detail}`);
    }

    const content = messageContent(await response.json());
    if (content) return content;
  }

  throw lastError;
}

export function extractJson<T>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);

  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");

    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as T;
    }

    throw new AiError("AI response was not valid JSON.");
  }
}

export { chatCompletion };
