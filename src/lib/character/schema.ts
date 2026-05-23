import { z } from "zod";

/** §4 archetypes */
export const archetypeValues = [
  "hero",
  "mentor",
  "trickster",
  "lover",
  "shadow",
  "sage",
  "explorer",
  "rebel",
  "caregiver",
  "ruler",
  "creator",
  "innocent",
] as const;

export type Archetype = (typeof archetypeValues)[number];

export const mbtiValues = [
  "INTJ",
  "INTP",
  "ENTJ",
  "ENTP",
  "INFJ",
  "INFP",
  "ENFJ",
  "ENFP",
  "ISTJ",
  "ISFJ",
  "ESTJ",
  "ESFJ",
  "ISTP",
  "ISFP",
  "ESTP",
  "ESFP",
] as const;

export const speakingStyleValues = [
  "formal",
  "casual",
  "poetic",
  "blunt",
  "cryptic",
  "warm",
  "terse",
] as const;

export type SpeakingStyle = (typeof speakingStyleValues)[number];

export const vocabularyLevelValues = [
  "simple",
  "average",
  "sophisticated",
  "archaic",
] as const;

export const senseOfHumorValues = [
  "dry",
  "goofy",
  "dark",
  "wholesome",
  "sarcastic",
  "none",
  "other",
] as const;

export const relationshipWithUserValues = [
  "friend",
  "mentor",
  "partner",
  "rival",
  "stranger",
  "sibling",
  "parental",
  "mysterious",
] as const;

const importantPersonSchema = z.object({
  name: z.string(),
  role: z.string(),
  relationship: z.string(),
});

const hairSchema = z.object({
  color: z.string().optional(),
  length: z.string().optional(),
  style: z.string().optional(),
  texture: z.string().optional(),
});

const eyesSchema = z.object({
  color: z.string().optional(),
  shape: z.string().optional(),
});

const skinSchema = z.object({
  tone: z.string().optional(),
  features: z.string().optional(),
});

const bigFiveSchema = z.object({
  openness: z.number().min(0).max(100).optional(),
  conscientiousness: z.number().min(0).max(100).optional(),
  extraversion: z.number().min(0).max(100).optional(),
  agreeableness: z.number().min(0).max(100).optional(),
  neuroticism: z.number().min(0).max(100).optional(),
});

export const identitySchema = z.object({
  name: z.string(),
  nicknames: z.array(z.string()).optional(),
  age: z.union([z.number(), z.literal("ageless")]).optional(),
  gender: z.string().optional(),
  pronouns: z.string().optional(),
  species: z.string().optional(),
  archetype: z.enum(archetypeValues).optional(),
});

export const physicalSchema = z.object({
  height: z.string().optional(),
  build: z.string().optional(),
  hair: hairSchema.optional(),
  eyes: eyesSchema.optional(),
  skin: skinSchema.optional(),
  face_shape: z.string().optional(),
  distinguishing_features: z.string().optional(),
  typical_outfit: z.string().optional(),
  accessories: z.array(z.string()).optional(),
  vibe_keywords: z.array(z.string()).optional(),
});

export const personalitySchema = z.object({
  mbti: z.enum(mbtiValues).optional(),
  big_five: bigFiveSchema.optional(),
  core_values: z.array(z.string()).max(5).optional(),
  strengths: z.array(z.string()).optional(),
  flaws: z.array(z.string()).optional(),
  fears: z.array(z.string()).optional(),
  desires: z.array(z.string()).optional(),
  quirks_mannerisms: z.array(z.string()).optional(),
  sense_of_humor: z
    .object({
      preset: z.enum(senseOfHumorValues).optional(),
      detail: z.string().optional(),
    })
    .optional(),
});

export const voiceSectionSchema = z.object({
  speaking_style: z.enum(speakingStyleValues).optional(),
  vocabulary_level: z.enum(vocabularyLevelValues).optional(),
  catchphrases: z.array(z.string()).optional(),
  accent_dialect: z.string().optional(),
  sample_dialogue: z.string().optional(),
});

export const backstorySchema = z.object({
  origin: z.string().optional(),
  family: z.string().optional(),
  key_life_events: z.array(z.string()).optional(),
  occupation: z.string().optional(),
  setting_era: z.string().optional(),
  secret: z.string().optional(),
});

export const relationshipsSchema = z.object({
  relationship_with_user: z.enum(relationshipWithUserValues).optional(),
  important_people: z.array(importantPersonSchema).optional(),
  boundaries: z.array(z.string()).optional(),
});

/** Full profile stored in `characters.data` (jsonb). */
export const characterDataSchema = z.object({
  identity: identitySchema,
  physical: physicalSchema,
  personality: personalitySchema,
  voice: voiceSectionSchema,
  backstory: backstorySchema,
  relationships: relationshipsSchema,
});

export type CharacterData = z.infer<typeof characterDataSchema>;
export type PartialCharacterData = {
  identity?: Partial<CharacterData["identity"]>;
  physical?: Partial<CharacterData["physical"]>;
  personality?: Partial<CharacterData["personality"]>;
  voice?: Partial<CharacterData["voice"]>;
  backstory?: Partial<CharacterData["backstory"]>;
  relationships?: Partial<CharacterData["relationships"]>;
};

/** Alias for plan wording */
export const CharacterSchema = characterDataSchema;
export type Character = CharacterData;
export type PartialCharacter = PartialCharacterData;

export const sectionSchemas = {
  identity: identitySchema,
  physical: physicalSchema,
  personality: personalitySchema,
  voice: voiceSectionSchema,
  backstory: backstorySchema,
  relationships: relationshipsSchema,
} as const;

export function defaultCharacter(): CharacterData {
  return {
    identity: {
      name: "",
      nicknames: [],
    },
    physical: {
      accessories: [],
      vibe_keywords: [],
    },
    personality: {
      core_values: [],
      strengths: [],
      flaws: [],
      fears: [],
      desires: [],
      quirks_mannerisms: [],
    },
    voice: {
      catchphrases: [],
    },
    backstory: {
      key_life_events: [],
    },
    relationships: {
      important_people: [],
      boundaries: [],
    },
  };
}

/** Safe parse for DB / tool payloads */
export function parseCharacterData(raw: unknown): CharacterData {
  return characterDataSchema.parse(raw);
}

export function safeParseCharacterData(
  raw: unknown,
): { success: true; data: CharacterData } | { success: false; error: z.ZodError } {
  const r = characterDataSchema.safeParse(raw);
  if (r.success) return { success: true, data: r.data };
  return { success: false, error: r.error };
}
