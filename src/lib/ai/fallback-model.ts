import type {
  LanguageModelV3,
  LanguageModelV3CallOptions,
  LanguageModelV3GenerateResult,
  LanguageModelV3StreamPart,
  LanguageModelV3StreamResult,
} from "@ai-sdk/provider";

import {
  resolveProviderChain,
  type ProviderEntry,
} from "@/lib/ai/providers";

/**
 * Wraps an ordered chain of language models and automatically falls
 * back to the next provider on any failure. The goal is "never fail":
 * every free-tier provider configured in `providers.ts` gets a shot
 * before we surface an error.
 *
 * Behavior:
 *  - `doGenerate`: try each in order until one resolves, accumulating errors.
 *  - `doStream`: try each provider; if `doStream` rejects, try the next.
 *    If the stream opens but immediately emits an `error` part before any
 *    real content, we treat it as a failure and fall through. Once any
 *    real chunk has been forwarded to the caller we stop being able to
 *    switch providers (HTTP response is already in flight) — at that
 *    point a mid-stream error is surfaced as-is.
 *
 * Errors that occur are logged to `console.warn` so you can spot which
 * providers are degrading without crashing the request.
 */

const ERROR_PRELUDE_BUFFER = 4;

function describeError(e: unknown): string {
  if (e instanceof Error) return e.message;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}

class AllProvidersFailedError extends Error {
  readonly attempts: { provider: string; error: string }[];

  constructor(attempts: { provider: string; error: string }[]) {
    const summary = attempts
      .map((a) => `  - ${a.provider}: ${a.error}`)
      .join("\n");
    super(
      `All ${attempts.length} LLM provider(s) failed. Attempts:\n${summary}\n` +
        `Add another free API key (Groq, OpenRouter, Cerebras, etc.) to .env.local.`,
    );
    this.name = "AllProvidersFailedError";
    this.attempts = attempts;
  }
}

class FallbackLanguageModel implements LanguageModelV3 {
  readonly specificationVersion = "v3" as const;
  readonly provider = "charify-fallback";
  readonly modelId = "fallback-chain";
  readonly supportedUrls: Record<string, RegExp[]> = {};

  private resolveChain: () => ProviderEntry[];

  constructor(resolveChain: () => ProviderEntry[]) {
    this.resolveChain = resolveChain;
  }

  private chain(): ProviderEntry[] {
    const c = this.resolveChain();
    if (c.length === 0) {
      throw new Error(
        "No LLM providers are configured. Set at least one of: " +
          "GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, CEREBRAS_API_KEY, " +
          "MISTRAL_API_KEY, GITHUB_MODELS_TOKEN, COHERE_API_KEY, NVIDIA_NIM_API_KEY, " +
          "SILICONFLOW_API_KEY (or rely on the OVHcloud/LLM7 anonymous tiers).",
      );
    }
    return c;
  }

  async doGenerate(
    options: LanguageModelV3CallOptions,
  ): Promise<LanguageModelV3GenerateResult> {
    const chain = this.chain();
    const attempts: { provider: string; error: string }[] = [];

    for (const entry of chain) {
      try {
        const result = await entry.model.doGenerate(options);
        if (attempts.length > 0) {
          console.warn(
            `[llm-fallback] recovered via ${entry.label} after ${attempts.length} failure(s).`,
          );
        }
        return result;
      } catch (e) {
        const msg = describeError(e);
        attempts.push({ provider: entry.label, error: msg });
        console.warn(
          `[llm-fallback] ${entry.label} failed (doGenerate): ${msg}`,
        );
      }
    }

    throw new AllProvidersFailedError(attempts);
  }

  async doStream(
    options: LanguageModelV3CallOptions,
  ): Promise<LanguageModelV3StreamResult> {
    const chain = this.chain();
    const attempts: { provider: string; error: string }[] = [];

    for (let i = 0; i < chain.length; i++) {
      const entry = chain[i];
      const isLast = i === chain.length - 1;
      try {
        const streamResult = await entry.model.doStream(options);

        const probe = await probeStream(streamResult.stream);

        if (probe.kind === "ok") {
          if (attempts.length > 0) {
            console.warn(
              `[llm-fallback] recovered via ${entry.label} after ${attempts.length} failure(s).`,
            );
          }
          return {
            ...streamResult,
            stream: probe.stream,
          };
        }

        // probe failed with an early error part — log and try the next.
        attempts.push({
          provider: entry.label,
          error: describeError(probe.error),
        });
        console.warn(
          `[llm-fallback] ${entry.label} failed (early stream error): ${describeError(probe.error)}`,
        );
      } catch (e) {
        const msg = describeError(e);
        attempts.push({ provider: entry.label, error: msg });
        console.warn(
          `[llm-fallback] ${entry.label} failed (doStream): ${msg}`,
        );
        if (isLast) {
          // fall through to AllProvidersFailedError below
        }
      }
    }

    throw new AllProvidersFailedError(attempts);
  }
}

type ProbeResult =
  | { kind: "ok"; stream: ReadableStream<LanguageModelV3StreamPart> }
  | { kind: "error"; error: unknown };

/**
 * Read the first few chunks of a provider stream to decide whether the
 * provider actually started producing output. If the very first
 * meaningful chunk is an `error` part (most upstream auth/quota errors
 * come through this way for some providers), we surface that as a
 * failure so the caller can move on to the next provider.
 *
 * On success we return a new stream that re-emits the buffered chunks
 * followed by the rest of the upstream stream.
 */
async function probeStream(
  source: ReadableStream<LanguageModelV3StreamPart>,
): Promise<ProbeResult> {
  const reader = source.getReader();
  const buffered: LanguageModelV3StreamPart[] = [];

  try {
    while (buffered.length < ERROR_PRELUDE_BUFFER) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value.type === "error") {
        try {
          reader.releaseLock();
        } catch {
          // ignore
        }
        try {
          await source.cancel();
        } catch {
          // ignore
        }
        return { kind: "error", error: value.error };
      }
      buffered.push(value);
      // Once we have any real text/reasoning/tool content, commit.
      if (
        value.type === "text-delta" ||
        value.type === "reasoning-delta" ||
        value.type === "tool-input-delta" ||
        value.type === "tool-call" ||
        value.type === "tool-result"
      ) {
        break;
      }
    }
  } catch (e) {
    try {
      reader.releaseLock();
    } catch {
      // ignore
    }
    return { kind: "error", error: e };
  }

  // Build a new stream that re-emits buffered chunks then drains the rest.
  const stream = new ReadableStream<LanguageModelV3StreamPart>({
    start(controller) {
      for (const part of buffered) controller.enqueue(part);
    },
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          try {
            reader.releaseLock();
          } catch {
            // ignore
          }
          return;
        }
        controller.enqueue(value);
      } catch (e) {
        controller.error(e);
      }
    },
    async cancel(reason) {
      try {
        await reader.cancel(reason);
      } catch {
        // ignore
      }
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    },
  });

  return { kind: "ok", stream };
}

let cached: FallbackLanguageModel | null = null;

/**
 * Returns a `LanguageModelV3` that automatically tries every configured
 * free LLM provider in order on failure. Use this anywhere you would
 * have used a single provider model (e.g. `generateText({ model })`,
 * `streamText({ model })`).
 */
export function getFallbackLanguageModel(): LanguageModelV3 {
  if (!cached) {
    cached = new FallbackLanguageModel(resolveProviderChain);
  }
  return cached;
}

/** Useful for diagnostics endpoints. */
export function describeProviderChain(): { label: string }[] {
  return resolveProviderChain().map((e) => ({ label: e.label }));
}
