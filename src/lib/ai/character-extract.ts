import { generateObject } from "ai";
import { z } from "zod";

import {
  archetypeValues,
  mbtiValues,
  relationshipWithUserValues,
  senseOfHumorValues,
  speakingStyleValues,
  vocabularyLevelValues,
  type PartialCharacterData,
} from "@/lib/character/schema";

import {
  CHARACTER_LLM_MAX_RETRIES,
  getCharacterLlmModel,
} from "./gemini-model";

/**
 * Looser version of `characterDataSchema` used purely for AI extraction.
 *
 * Everything is optional, unions are flattened, and arrays default to empty.
 * After extraction we map the result into a `PartialCharacterData` and let
 * `persistCharacterPatch` merge it onto a `defaultCharacter()` so the strict
 * Zod schema still validates the final row.
 */
const extractionSchema = z.object({
  identity: z
    .object({
      name: z.string().optional(),
      nicknames: z.array(z.string()).optional(),
      age: z.string().optional(),
      gender: z.string().optional(),
      pronouns: z.string().optional(),
      species: z.string().optional(),
      archetype: z.enum(archetypeValues).optional(),
    })
    .optional(),
  physical: z
    .object({
      height: z.string().optional(),
      build: z.string().optional(),
      hair_color: z.string().optional(),
      hair_length: z.string().optional(),
      hair_style: z.string().optional(),
      hair_texture: z.string().optional(),
      eye_color: z.string().optional(),
      eye_shape: z.string().optional(),
      skin_tone: z.string().optional(),
      skin_features: z.string().optional(),
      face_shape: z.string().optional(),
      distinguishing_features: z.string().optional(),
      typical_outfit: z.string().optional(),
      accessories: z.array(z.string()).optional(),
      vibe_keywords: z.array(z.string()).optional(),
    })
    .optional(),
  personality: z
    .object({
      mbti: z.enum(mbtiValues).optional(),
      core_values: z.array(z.string()).optional(),
      strengths: z.array(z.string()).optional(),
      flaws: z.array(z.string()).optional(),
      fears: z.array(z.string()).optional(),
      desires: z.array(z.string()).optional(),
      quirks_mannerisms: z.array(z.string()).optional(),
      sense_of_humor_preset: z.enum(senseOfHumorValues).optional(),
      sense_of_humor_detail: z.string().optional(),
    })
    .optional(),
  voice: z
    .object({
      speaking_style: z.enum(speakingStyleValues).optional(),
      vocabulary_level: z.enum(vocabularyLevelValues).optional(),
      catchphrases: z.array(z.string()).optional(),
      accent_dialect: z.string().optional(),
      sample_dialogue: z.string().optional(),
    })
    .optional(),
  backstory: z
    .object({
      origin: z.string().optional(),
      family: z.string().optional(),
      key_life_events: z.array(z.string()).optional(),
      occupation: z.string().optional(),
      setting_era: z.string().optional(),
      secret: z.string().optional(),
    })
    .optional(),
  relationships: z
    .object({
      relationship_with_user: z.enum(relationshipWithUserValues).optional(),
      important_people: z
        .array(
          z.object({
            name: z.string(),
            role: z.string(),
            relationship: z.string(),
          }),
        )
        .optional(),
      boundaries: z.array(z.string()).optional(),
    })
    .optional(),
});

type ExtractedCharacter = z.infer<typeof extractionSchema>;

const EXTRACTION_SYSTEM_PROMPT = `You read a user's free-form description of a fictional character and pull a structured profile out of it.

RULES
1. ONLY fill fields the user said or strongly implied. Leave everything else undefined.
2. Don't invent core facts (name, species, occupation) that aren't in the description.
3. For traits the user described in their own words, you can light-paraphrase into the closest enum value when one fits naturally. Otherwise leave the enum field undefined.
4. Arrays: only include items the user listed. Never pad arrays with filler.
5. age: a plain string like "32" or "early 40s" or "ageless".
6. Treat the description as source of truth; don't argue with it.

ENUM HINTS
- archetype: hero, mentor, trickster, lover, shadow, sage, explorer, rebel, caregiver, ruler, creator, innocent
- mbti: the standard 16 types
- speaking_style: formal, casual, poetic, blunt, cryptic, warm, terse
- vocabulary_level: simple, average, sophisticated, archaic
- sense_of_humor_preset: dry, goofy, dark, wholesome, sarcastic, none, other
- relationship_with_user: friend, mentor, partner, rival, stranger, sibling, parental, mysterious

OUTPUT: a JSON object matching the schema. Empty / missing fields are fine and expected.`;

/** Map the loose extracted shape back onto our canonical `PartialCharacterData`. */
function toPartialCharacter(e: ExtractedCharacter): PartialCharacterData {
  const ageRaw = e.identity?.age?.trim();
  const ageParsed: number | "ageless" | undefined = ageRaw
    ? ageRaw.toLowerCase() === "ageless"
      ? "ageless"
      : Number.isFinite(Number(ageRaw))
        ? Number(ageRaw)
        : undefined
    : undefined;

  const hair =
    e.physical?.hair_color ||
    e.physical?.hair_length ||
    e.physical?.hair_style ||
    e.physical?.hair_texture
      ? {
          color: e.physical?.hair_color,
          length: e.physical?.hair_length,
          style: e.physical?.hair_style,
          texture: e.physical?.hair_texture,
        }
      : undefined;

  const eyes =
    e.physical?.eye_color || e.physical?.eye_shape
      ? {
          color: e.physical?.eye_color,
          shape: e.physical?.eye_shape,
        }
      : undefined;

  const skin =
    e.physical?.skin_tone || e.physical?.skin_features
      ? {
          tone: e.physical?.skin_tone,
          features: e.physical?.skin_features,
        }
      : undefined;

  const sense_of_humor =
    e.personality?.sense_of_humor_preset || e.personality?.sense_of_humor_detail
      ? {
          preset: e.personality?.sense_of_humor_preset,
          detail: e.personality?.sense_of_humor_detail,
        }
      : undefined;

  return {
    identity: {
      name: e.identity?.name?.trim() || undefined,
      nicknames: e.identity?.nicknames,
      age: ageParsed,
      gender: e.identity?.gender,
      pronouns: e.identity?.pronouns,
      species: e.identity?.species,
      archetype: e.identity?.archetype,
    },
    physical: {
      height: e.physical?.height,
      build: e.physical?.build,
      hair,
      eyes,
      skin,
      face_shape: e.physical?.face_shape,
      distinguishing_features: e.physical?.distinguishing_features,
      typical_outfit: e.physical?.typical_outfit,
      accessories: e.physical?.accessories,
      vibe_keywords: e.physical?.vibe_keywords,
    },
    personality: {
      mbti: e.personality?.mbti,
      core_values: e.personality?.core_values,
      strengths: e.personality?.strengths,
      flaws: e.personality?.flaws,
      fears: e.personality?.fears,
      desires: e.personality?.desires,
      quirks_mannerisms: e.personality?.quirks_mannerisms,
      sense_of_humor,
    },
    voice: {
      speaking_style: e.voice?.speaking_style,
      vocabulary_level: e.voice?.vocabulary_level,
      catchphrases: e.voice?.catchphrases,
      accent_dialect: e.voice?.accent_dialect,
      sample_dialogue: e.voice?.sample_dialogue,
    },
    backstory: {
      origin: e.backstory?.origin,
      family: e.backstory?.family,
      key_life_events: e.backstory?.key_life_events,
      occupation: e.backstory?.occupation,
      setting_era: e.backstory?.setting_era,
      secret: e.backstory?.secret,
    },
    relationships: {
      relationship_with_user: e.relationships?.relationship_with_user,
      important_people: e.relationships?.important_people,
      boundaries: e.relationships?.boundaries,
    },
  };
}

export type ExtractionResult = {
  patch: PartialCharacterData;
  /** Free-form text the user provided (or transcribed from audio). Useful for review. */
  sourceText: string;
};

/**
 * Pull a structured `PartialCharacterData` out of a free-form text description.
 */
export async function extractCharacterFromPrompt(
  text: string,
): Promise<ExtractionResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Description is empty");
  }

  const result = await generateObject({
    model: getCharacterLlmModel(),
    maxRetries: CHARACTER_LLM_MAX_RETRIES,
    system: EXTRACTION_SYSTEM_PROMPT,
    schema: extractionSchema,
    prompt: trimmed,
  });

  return {
    patch: toPartialCharacter(result.object),
    sourceText: trimmed,
  };
}
