import type { CharacterData } from "./schema";

export type QuestionInputKind =
  | "text"
  | "textarea"
  | "voice_upload"
  | "multi_text"
  | "select";

export type CharacterQuestion = {
  id: string;
  section: keyof Pick<
    CharacterData,
    | "identity"
    | "physical"
    | "personality"
    | "voice"
    | "backstory"
    | "relationships"
  >;
  fieldPath: string;
  label: string;
  helper?: string;
  input: QuestionInputKind;
};

/**
 * Ordered steps for the build wizard (one question at a time).
 * Order matters — voice + personality come early because they drive how
 * the character actually talks. Backstory/setting follow.
 * Keep ids stable for analytics.
 */
export const CHARACTER_QUESTIONS: CharacterQuestion[] = [
  {
    id: "identity.name",
    section: "identity",
    fieldPath: "identity.name",
    label: "What is this character's name?",
    helper: "Full name or the name they go by.",
    input: "text",
  },
  {
    id: "identity.archetype",
    section: "identity",
    fieldPath: "identity.archetype",
    label: "Which archetype fits them best?",
    input: "select",
  },
  {
    id: "identity.species",
    section: "identity",
    fieldPath: "identity.species",
    label: "Species or kind (e.g. human, elf, android)?",
    input: "text",
  },
  {
    id: "identity.age",
    section: "identity",
    fieldPath: "identity.age",
    label: "How old are they (or ageless)?",
    input: "text",
  },
  {
    id: "identity.gender",
    section: "identity",
    fieldPath: "identity.gender",
    label: "Gender identity?",
    input: "text",
  },
  {
    id: "identity.pronouns",
    section: "identity",
    fieldPath: "identity.pronouns",
    label: "Pronouns?",
    input: "text",
  },
  {
    id: "identity.nicknames",
    section: "identity",
    fieldPath: "identity.nicknames",
    label: "Nicknames or aliases?",
    helper: "Comma- or newline-separated. Up to 5.",
    input: "multi_text",
  },

  {
    id: "personality.mbti",
    section: "personality",
    fieldPath: "personality.mbti",
    label: "MBTI type (optional but very helpful)",
    input: "select",
  },
  {
    id: "personality.core_values",
    section: "personality",
    fieldPath: "personality.core_values",
    label: "What do they value most? (up to 5)",
    helper: "e.g. loyalty, honesty, freedom — comma-separated.",
    input: "multi_text",
  },
  {
    id: "personality.flaws",
    section: "personality",
    fieldPath: "personality.flaws",
    label: "Their flaws or weaknesses?",
    helper: "Comma-separated. Flaws make them feel real.",
    input: "multi_text",
  },
  {
    id: "personality.fears",
    section: "personality",
    fieldPath: "personality.fears",
    label: "What do they fear?",
    helper: "Comma-separated.",
    input: "multi_text",
  },
  {
    id: "personality.quirks_mannerisms",
    section: "personality",
    fieldPath: "personality.quirks_mannerisms",
    label: "Quirks, tics, or mannerisms?",
    helper:
      "Things they do or say often — fidgets, verbal tics, gestures. These leak into dialogue.",
    input: "multi_text",
  },
  {
    id: "personality.sense_of_humor",
    section: "personality",
    fieldPath: "personality.sense_of_humor.preset",
    label: "Their sense of humor?",
    input: "select",
  },

  {
    id: "voice.speaking_style",
    section: "voice",
    fieldPath: "voice.speaking_style",
    label: "How do they speak (formal, casual, poetic…)?",
    input: "select",
  },
  {
    id: "voice.vocabulary_level",
    section: "voice",
    fieldPath: "voice.vocabulary_level",
    label: "Vocabulary level?",
    helper: "How simple or sophisticated their word choice is.",
    input: "select",
  },
  {
    id: "voice.accent_dialect",
    section: "voice",
    fieldPath: "voice.accent_dialect",
    label: "Accent or dialect?",
    helper:
      "e.g. \"southern US drawl\", \"clipped British RP\", \"slangy NYC\". Affects spelling and contractions in their dialogue.",
    input: "text",
  },
  {
    id: "voice.catchphrases",
    section: "voice",
    fieldPath: "voice.catchphrases",
    label: "Catchphrases or favourite expressions?",
    helper: "Comma-separated. Will be sprinkled into dialogue (not overused).",
    input: "multi_text",
  },
  {
    id: "voice.sample_dialogue",
    section: "voice",
    fieldPath: "voice.sample_dialogue",
    label: "Write 2–4 sample lines in their voice",
    helper:
      "Most important step for matching their style. Write them exactly as they would speak — punctuation, slang, ellipses, short or long sentences. The model uses this as the canonical reference.",
    input: "textarea",
  },

  {
    id: "physical.hair",
    section: "physical",
    fieldPath: "physical.hair",
    label: "Describe their hair (color, length, style).",
    input: "textarea",
  },
  {
    id: "physical.eyes",
    section: "physical",
    fieldPath: "physical.eyes",
    label: "Describe their eyes.",
    input: "textarea",
  },

  {
    id: "backstory.occupation",
    section: "backstory",
    fieldPath: "backstory.occupation",
    label: "Occupation or role?",
    input: "text",
  },
  {
    id: "backstory.setting_era",
    section: "backstory",
    fieldPath: "backstory.setting_era",
    label: "Setting or era they live in?",
    helper: "e.g. \"1920s Paris\", \"near-future Tokyo\", \"high fantasy kingdom\".",
    input: "text",
  },
  {
    id: "backstory.origin",
    section: "backstory",
    fieldPath: "backstory.origin",
    label: "Where do they come from?",
    input: "textarea",
  },
  {
    id: "backstory.key_life_events",
    section: "backstory",
    fieldPath: "backstory.key_life_events",
    label: "Key life events (one per line)",
    helper: "2–6 short bullets. Newline-separated.",
    input: "textarea",
  },

  {
    id: "relationships.relationship_with_user",
    section: "relationships",
    fieldPath: "relationships.relationship_with_user",
    label: "What are they to the user?",
    helper: "This shapes the register of every reply.",
    input: "select",
  },
];

function getAtPath(obj: unknown, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null || v === "") return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === "object") {
    return Object.keys(v as object).length === 0;
  }
  return false;
}

/**
 * Next question id whose field is still "empty" in a minimal sense.
 * `skippedIds` (session-only) are skipped over so users aren't stuck on
 * questions they don't want to answer.
 */
export function getNextQuestionId(
  data: CharacterData,
  skippedIds: readonly string[] = [],
): string | null {
  const skipped = new Set(skippedIds);
  for (const q of CHARACTER_QUESTIONS) {
    if (skipped.has(q.id)) continue;
    const v = getAtPath(data, q.fieldPath);
    if (isEmptyValue(v)) return q.id;
  }
  return null;
}

/** Whether this question's field currently has a non-empty value. */
export function isQuestionFilled(
  data: CharacterData,
  q: CharacterQuestion,
): boolean {
  return !isEmptyValue(getAtPath(data, q.fieldPath));
}
