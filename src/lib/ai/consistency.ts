import { generateText } from "ai";

import {
  CHARACTER_LLM_MAX_RETRIES,
  getCharacterLlmModel,
} from "@/lib/ai/gemini-model";
import type { CharacterData } from "@/lib/character/schema";

/**
 * Short, user-facing consistency notes (contradictions or missing links in the profile).
 */
export async function analyzeConsistency(data: CharacterData): Promise<string[]> {
  const { text } = await generateText({
    model: getCharacterLlmModel(),
    maxRetries: CHARACTER_LLM_MAX_RETRIES,
    prompt: `You review a fictional character profile for internal consistency.
Return ONLY a JSON array of short strings (max 6 items). Each string is one suggestion for the author (contradiction, missing detail, tone mismatch, etc.). If nothing stands out, return [].

Profile JSON:
${JSON.stringify(data, null, 2)}
`,
  });

  const raw = text.trim();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
  } catch {
    const lines = raw
      .split("\n")
      .map((l) => l.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);
    return lines.slice(0, 6);
  }
}
