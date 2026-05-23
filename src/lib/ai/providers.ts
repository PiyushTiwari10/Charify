import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModelV3 } from "@ai-sdk/provider";

/**
 * Free-tier LLM providers used as fallbacks when the primary (Gemini)
 * is rate-limited, quota-exhausted, or temporarily failing.
 *
 * Source list: https://github.com/mnfst/awesome-free-llm-apis
 *
 * Each provider is wired only when its API key is present in the
 * environment. Order = preference (first = primary).
 *
 * You can override the order with `LLM_FALLBACK_ORDER` (comma-separated
 * provider ids) and override any provider's model with `<ID>_MODEL`
 * (e.g. `GROQ_MODEL=llama-3.1-8b-instant`).
 */

export type ProviderId =
  | "gemini"
  | "groq"
  | "openrouter"
  | "cerebras"
  | "mistral"
  | "githubmodels"
  | "cohere"
  | "nvidia"
  | "siliconflow"
  | "ovhcloud"
  | "llm7";

export type ProviderEntry = {
  id: ProviderId;
  label: string;
  model: LanguageModelV3;
};

const DEFAULT_ORDER: ProviderId[] = [
  "gemini",
  "groq",
  "cerebras",
  "openrouter",
  "mistral",
  "githubmodels",
  "nvidia",
  "cohere",
  "siliconflow",
  "ovhcloud",
  "llm7",
];

function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim().length > 0 ? v.trim() : undefined;
}

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Build the first key for a multi-key provider (Gemini supports rotating
 * across multiple free-tier keys via `GEMINI_API_KEYS`).
 *
 * For simplicity we register one provider entry per key, in order.
 */
function geminiKeys(): string[] {
  const single =
    env("GOOGLE_GENERATIVE_AI_API_KEY") || env("GEMINI_API_KEY");
  const multi = parseList(env("GEMINI_API_KEYS"));
  const all = [...(single ? [single] : []), ...multi];
  return Array.from(new Set(all));
}

function geminiEntries(): ProviderEntry[] {
  const keys = geminiKeys();
  if (keys.length === 0) return [];
  const modelId = env("GEMINI_MODEL") || "gemini-2.5-flash";
  return keys.map((apiKey, idx) => {
    const provider = createGoogleGenerativeAI({ apiKey });
    return {
      id: "gemini" as const,
      label: keys.length > 1 ? `gemini[#${idx + 1}] ${modelId}` : `gemini ${modelId}`,
      model: provider(modelId),
    };
  });
}

function compatEntry(args: {
  id: ProviderId;
  name: string;
  baseURL: string;
  apiKey?: string;
  model: string;
  headers?: Record<string, string>;
}): ProviderEntry {
  const provider = createOpenAICompatible({
    name: args.name,
    baseURL: args.baseURL,
    apiKey: args.apiKey,
    headers: args.headers,
  });
  return {
    id: args.id,
    label: `${args.name} ${args.model}`,
    model: provider(args.model),
  };
}

function groqEntries(): ProviderEntry[] {
  const apiKey = env("GROQ_API_KEY");
  if (!apiKey) return [];
  const model = env("GROQ_MODEL") || "llama-3.3-70b-versatile";
  return [
    compatEntry({
      id: "groq",
      name: "groq",
      baseURL: "https://api.groq.com/openai/v1",
      apiKey,
      model,
    }),
  ];
}

function openrouterEntries(): ProviderEntry[] {
  const apiKey = env("OPENROUTER_API_KEY");
  if (!apiKey) return [];
  const model =
    env("OPENROUTER_MODEL") || "meta-llama/llama-3.3-70b-instruct:free";
  const referer = env("OPENROUTER_SITE_URL") || env("NEXT_PUBLIC_SITE_URL");
  const title = env("OPENROUTER_APP_NAME") || "Charify";
  const headers: Record<string, string> = {};
  if (referer) headers["HTTP-Referer"] = referer;
  if (title) headers["X-Title"] = title;
  return [
    compatEntry({
      id: "openrouter",
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey,
      model,
      headers,
    }),
  ];
}

function cerebrasEntries(): ProviderEntry[] {
  const apiKey = env("CEREBRAS_API_KEY");
  if (!apiKey) return [];
  const model = env("CEREBRAS_MODEL") || "llama3.1-8b";
  return [
    compatEntry({
      id: "cerebras",
      name: "cerebras",
      baseURL: "https://api.cerebras.ai/v1",
      apiKey,
      model,
    }),
  ];
}

function mistralEntries(): ProviderEntry[] {
  const apiKey = env("MISTRAL_API_KEY");
  if (!apiKey) return [];
  const model = env("MISTRAL_MODEL") || "mistral-small-latest";
  return [
    compatEntry({
      id: "mistral",
      name: "mistral",
      baseURL: "https://api.mistral.ai/v1",
      apiKey,
      model,
    }),
  ];
}

function githubModelsEntries(): ProviderEntry[] {
  const apiKey = env("GITHUB_MODELS_TOKEN") || env("GITHUB_TOKEN");
  if (!apiKey) return [];
  const model = env("GITHUB_MODELS_MODEL") || "gpt-4.1-mini";
  return [
    compatEntry({
      id: "githubmodels",
      name: "github-models",
      baseURL: "https://models.inference.ai.azure.com",
      apiKey,
      model,
    }),
  ];
}

function cohereEntries(): ProviderEntry[] {
  const apiKey = env("COHERE_API_KEY");
  if (!apiKey) return [];
  // Cohere v2 exposes an OpenAI-compatible chat completions endpoint at
  // `/compatibility/v1`. We use it so the same OpenAI shape works.
  const model = env("COHERE_MODEL") || "command-r-plus";
  return [
    compatEntry({
      id: "cohere",
      name: "cohere",
      baseURL: "https://api.cohere.com/compatibility/v1",
      apiKey,
      model,
    }),
  ];
}

function nvidiaEntries(): ProviderEntry[] {
  const apiKey = env("NVIDIA_NIM_API_KEY") || env("NVIDIA_API_KEY");
  if (!apiKey) return [];
  const model =
    env("NVIDIA_NIM_MODEL") || "meta/llama-3.1-405b-instruct";
  return [
    compatEntry({
      id: "nvidia",
      name: "nvidia-nim",
      baseURL: "https://integrate.api.nvidia.com/v1",
      apiKey,
      model,
    }),
  ];
}

function siliconflowEntries(): ProviderEntry[] {
  const apiKey = env("SILICONFLOW_API_KEY");
  if (!apiKey) return [];
  const model = env("SILICONFLOW_MODEL") || "Qwen/Qwen3-8B";
  return [
    compatEntry({
      id: "siliconflow",
      name: "siliconflow",
      baseURL: "https://api.siliconflow.cn/v1",
      apiKey,
      model,
    }),
  ];
}

function ovhcloudEntries(): ProviderEntry[] {
  // OVHcloud offers a permanent anonymous tier (2 RPM/IP/model) with no
  // API key. We register it even when no key is set so it can act as a
  // last-resort fallback.
  const apiKey = env("OVHCLOUD_API_KEY");
  const model =
    env("OVHCLOUD_MODEL") || "Meta-Llama-3_3-70B-Instruct";
  return [
    compatEntry({
      id: "ovhcloud",
      name: apiKey ? "ovhcloud" : "ovhcloud-anon",
      baseURL: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
      apiKey,
      model,
    }),
  ];
}

function llm7Entries(): ProviderEntry[] {
  // LLM7 works anonymously too. Pass key if present for higher RPM.
  const apiKey = env("LLM7_API_KEY");
  const model = env("LLM7_MODEL") || "gpt-4o-mini";
  return [
    compatEntry({
      id: "llm7",
      name: apiKey ? "llm7" : "llm7-anon",
      baseURL: "https://api.llm7.io/v1",
      apiKey,
      model,
    }),
  ];
}

const BUILDERS: Record<ProviderId, () => ProviderEntry[]> = {
  gemini: geminiEntries,
  groq: groqEntries,
  openrouter: openrouterEntries,
  cerebras: cerebrasEntries,
  mistral: mistralEntries,
  githubmodels: githubModelsEntries,
  cohere: cohereEntries,
  nvidia: nvidiaEntries,
  siliconflow: siliconflowEntries,
  ovhcloud: ovhcloudEntries,
  llm7: llm7Entries,
};

function resolveOrder(): ProviderId[] {
  const raw = parseList(env("LLM_FALLBACK_ORDER")).map((s) =>
    s.toLowerCase(),
  ) as ProviderId[];
  if (raw.length === 0) return DEFAULT_ORDER;
  const allowed = new Set<ProviderId>(DEFAULT_ORDER);
  const filtered = raw.filter((id): id is ProviderId => allowed.has(id));
  // Append any default providers not explicitly listed so we never lose
  // a configured fallback.
  for (const id of DEFAULT_ORDER) {
    if (!filtered.includes(id)) filtered.push(id);
  }
  return filtered;
}

let cached: { entries: ProviderEntry[]; envFingerprint: string } | null = null;

function envFingerprint(): string {
  // Cheap way to bust the cache when relevant envs change in dev.
  const keys = [
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "GEMINI_API_KEY",
    "GEMINI_API_KEYS",
    "GEMINI_MODEL",
    "GROQ_API_KEY",
    "GROQ_MODEL",
    "OPENROUTER_API_KEY",
    "OPENROUTER_MODEL",
    "CEREBRAS_API_KEY",
    "CEREBRAS_MODEL",
    "MISTRAL_API_KEY",
    "MISTRAL_MODEL",
    "GITHUB_MODELS_TOKEN",
    "GITHUB_TOKEN",
    "GITHUB_MODELS_MODEL",
    "COHERE_API_KEY",
    "COHERE_MODEL",
    "NVIDIA_NIM_API_KEY",
    "NVIDIA_API_KEY",
    "NVIDIA_NIM_MODEL",
    "SILICONFLOW_API_KEY",
    "SILICONFLOW_MODEL",
    "OVHCLOUD_API_KEY",
    "OVHCLOUD_MODEL",
    "LLM7_API_KEY",
    "LLM7_MODEL",
    "LLM_FALLBACK_ORDER",
    "LLM_DISABLE_ANONYMOUS_FALLBACKS",
  ];
  return keys.map((k) => `${k}=${process.env[k] ?? ""}`).join("|");
}

/** Resolve all configured providers in fallback order. */
export function resolveProviderChain(): ProviderEntry[] {
  const fp = envFingerprint();
  if (cached && cached.envFingerprint === fp) return cached.entries;

  const order = resolveOrder();
  const out: ProviderEntry[] = [];
  for (const id of order) {
    const built = BUILDERS[id]?.() ?? [];
    out.push(...built);
  }

  // Allow opting out of the no-key anonymous fallbacks if the operator
  // wants stricter, predictable behavior.
  const disableAnon = env("LLM_DISABLE_ANONYMOUS_FALLBACKS") === "1";
  const filtered = disableAnon
    ? out.filter((e) => !e.label.endsWith("-anon"))
    : out;

  cached = { entries: filtered, envFingerprint: fp };
  return filtered;
}
