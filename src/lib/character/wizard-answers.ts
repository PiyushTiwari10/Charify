import type { CharacterQuestion } from "./questions";
import type { PartialCharacterData } from "./schema";
import {
  archetypeValues,
  mbtiValues,
  relationshipWithUserValues,
  senseOfHumorValues,
  speakingStyleValues,
  vocabularyLevelValues,
  type Archetype,
  type SpeakingStyle,
} from "./schema";

export function parseAgeInput(raw: string): number | "ageless" | null {
  const t = raw.trim().toLowerCase();
  if (!t) return null;
  if (
    t === "ageless" ||
    t === "immortal" ||
    t === "timeless" ||
    t === "unknown"
  ) {
    return "ageless";
  }
  const n = Number.parseInt(t, 10);
  if (!Number.isNaN(n) && n >= 0 && n <= 50000) {
    return n;
  }
  return null;
}

function isArchetype(v: string): v is Archetype {
  return (archetypeValues as readonly string[]).includes(v);
}

function isSpeakingStyle(v: string): v is SpeakingStyle {
  return (speakingStyleValues as readonly string[]).includes(v);
}

function isMbti(v: string): v is (typeof mbtiValues)[number] {
  return (mbtiValues as readonly string[]).includes(v.toUpperCase());
}

function isVocabularyLevel(v: string): v is (typeof vocabularyLevelValues)[number] {
  return (vocabularyLevelValues as readonly string[]).includes(v);
}

function isSenseOfHumor(v: string): v is (typeof senseOfHumorValues)[number] {
  return (senseOfHumorValues as readonly string[]).includes(v);
}

function isRelationshipWithUser(
  v: string,
): v is (typeof relationshipWithUserValues)[number] {
  return (relationshipWithUserValues as readonly string[]).includes(v);
}

/**
 * Parse a comma- and/or newline-separated string into a deduped, trimmed list.
 * Empty entries are dropped; result is capped at `max`.
 */
export function parseMultiText(raw: string, max = 10): string[] {
  const parts = raw
    .split(/[\n,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const key = p.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
    if (out.length >= max) break;
  }
  return out;
}

/** Parse newline-separated bullets (also tolerates leading "- " or "* "). */
function parseLineList(raw: string, max = 10): string[] {
  const parts = raw
    .split(/\n+/)
    .map((p) => p.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
  return parts.slice(0, max);
}

/** Map a wizard answer string into a partial profile patch (voice sample step is handled in UI). */
export function buildPatchForQuestion(
  q: CharacterQuestion,
  value: string,
): PartialCharacterData | null {
  const v = value.trim();
  if (q.id !== "voice_sample" && !v) {
    return null;
  }

  switch (q.fieldPath) {
    case "identity.name":
      return { identity: { name: v } };
    case "identity.archetype": {
      if (!isArchetype(v)) return null;
      return { identity: { archetype: v } };
    }
    case "identity.species":
      return { identity: { species: v } };
    case "identity.age": {
      const age = parseAgeInput(v);
      if (age === null) return null;
      return { identity: { age } };
    }
    case "identity.gender":
      return { identity: { gender: v } };
    case "identity.pronouns":
      return { identity: { pronouns: v } };
    case "identity.nicknames": {
      const list = parseMultiText(v, 5);
      if (!list.length) return null;
      return { identity: { nicknames: list } };
    }

    case "personality.mbti": {
      const upper = v.toUpperCase();
      if (!isMbti(upper)) return null;
      return { personality: { mbti: upper as (typeof mbtiValues)[number] } };
    }
    case "personality.core_values": {
      const list = parseMultiText(v, 5);
      if (!list.length) return null;
      return { personality: { core_values: list } };
    }
    case "personality.strengths": {
      const list = parseMultiText(v, 8);
      if (!list.length) return null;
      return { personality: { strengths: list } };
    }
    case "personality.flaws": {
      const list = parseMultiText(v, 8);
      if (!list.length) return null;
      return { personality: { flaws: list } };
    }
    case "personality.fears": {
      const list = parseMultiText(v, 8);
      if (!list.length) return null;
      return { personality: { fears: list } };
    }
    case "personality.desires": {
      const list = parseMultiText(v, 8);
      if (!list.length) return null;
      return { personality: { desires: list } };
    }
    case "personality.quirks_mannerisms": {
      const list = parseMultiText(v, 8);
      if (!list.length) return null;
      return { personality: { quirks_mannerisms: list } };
    }
    case "personality.sense_of_humor.preset": {
      if (!isSenseOfHumor(v)) return null;
      return { personality: { sense_of_humor: { preset: v } } };
    }

    case "voice.speaking_style": {
      if (!isSpeakingStyle(v)) return null;
      return { voice: { speaking_style: v } };
    }
    case "voice.vocabulary_level": {
      if (!isVocabularyLevel(v)) return null;
      return { voice: { vocabulary_level: v } };
    }
    case "voice.accent_dialect":
      return { voice: { accent_dialect: v } };
    case "voice.catchphrases": {
      const list = parseMultiText(v, 8);
      if (!list.length) return null;
      return { voice: { catchphrases: list } };
    }
    case "voice.sample_dialogue":
      return { voice: { sample_dialogue: v } };

    case "physical.hair":
      return { physical: { hair: { style: v } } };
    case "physical.eyes":
      return { physical: { eyes: { color: v } } };

    case "backstory.occupation":
      return { backstory: { occupation: v } };
    case "backstory.setting_era":
      return { backstory: { setting_era: v } };
    case "backstory.origin":
      return { backstory: { origin: v } };
    case "backstory.key_life_events": {
      const list = parseLineList(v, 10);
      if (!list.length) return null;
      return { backstory: { key_life_events: list } };
    }

    case "relationships.relationship_with_user": {
      if (!isRelationshipWithUser(v)) return null;
      return { relationships: { relationship_with_user: v } };
    }

    default:
      return null;
  }
}
