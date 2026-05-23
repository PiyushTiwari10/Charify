import type { LanguageModelV3 } from "@ai-sdk/provider";

import { getFallbackLanguageModel } from "@/lib/ai/fallback-model";

/**
 * Historically this module wrapped a single Google Gemini provider. It
 * now returns a fallback `LanguageModelV3` that prefers Gemini but
 * automatically retries against every other free LLM provider that has
 * been configured (Groq, OpenRouter, Cerebras, Mistral, GitHub Models,
 * Cohere, NVIDIA NIM, SiliconFlow, OVHcloud, LLM7) before giving up.
 *
 * See `src/lib/ai/providers.ts` for the list / env vars and
 * `src/lib/ai/fallback-model.ts` for how the chain is consumed.
 *
 * The exported name is preserved so existing call sites
 * (`getCharacterLlmModel`) continue to work unchanged.
 */

/** Chat / text model for character roleplay and consistency checks. */
export function getCharacterLlmModel(): LanguageModelV3 {
  return getFallbackLanguageModel();
}

/**
 * The fallback model performs cross-provider retries on its own — keep
 * the AI SDK's per-call retry low so we don't multiply attempts.
 */
export const CHARACTER_LLM_MAX_RETRIES = 0;

/**
 * Kept for backwards compatibility with the previous single-provider
 * code. The actual model id varies per provider now.
 */
export function getGeminiModelId(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}
