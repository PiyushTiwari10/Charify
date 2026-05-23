import { generateText, type ModelMessage } from "ai";

import { buildCharacterPersonaSystemPrompt } from "@/lib/ai/prompts/character-persona";
import {
  CHARACTER_LLM_MAX_RETRIES,
  getCharacterLlmModel,
} from "@/lib/ai/gemini-model";
import type { CharacterData } from "@/lib/character/schema";

export type CharacterReplyInput = {
  character: CharacterData;
  messages: ModelMessage[];
};

/**
 * Plain-text, non-streaming reply from the character — used by the voice
 * call loop (transcript -> reply -> TTS). The streaming variant is in
 * `/api/character-chat/route.ts` and is preserved for the text UI.
 *
 * Sentences are kept compact and prose-only (no Markdown) so the TTS layer
 * can speak the reply verbatim.
 */
export async function generateCharacterReply(
  input: CharacterReplyInput,
): Promise<string> {
  const system = buildCharacterPersonaSystemPrompt(input.character);
  const result = await generateText({
    model: getCharacterLlmModel(),
    maxRetries: CHARACTER_LLM_MAX_RETRIES,
    system,
    messages: input.messages,
  });
  return result.text.trim();
}
