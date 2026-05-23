import type { CharacterData, PartialCharacterData } from "./schema";

function mergeLoose<T extends Record<string, unknown>>(
  base: T,
  patch: Partial<T> | undefined,
): T {
  if (!patch) return base;
  return { ...base, ...patch };
}

/** Deep-merge a partial profile into existing `CharacterData` (section-wise). */
export function mergeCharacterData(
  base: CharacterData,
  patch: PartialCharacterData,
): CharacterData {
  return {
    identity: mergeLoose(base.identity, patch.identity),
    physical: {
      ...mergeLoose(base.physical, patch.physical),
      hair: mergeLoose(
        base.physical.hair ?? {},
        patch.physical?.hair as Record<string, unknown> | undefined,
      ),
      eyes: mergeLoose(
        base.physical.eyes ?? {},
        patch.physical?.eyes as Record<string, unknown> | undefined,
      ),
      skin: mergeLoose(
        base.physical.skin ?? {},
        patch.physical?.skin as Record<string, unknown> | undefined,
      ),
    },
    personality: {
      ...mergeLoose(base.personality, patch.personality),
      big_five: mergeLoose(
        base.personality.big_five ?? {},
        patch.personality?.big_five as Record<string, unknown> | undefined,
      ),
      sense_of_humor: mergeLoose(
        base.personality.sense_of_humor ?? {},
        patch.personality?.sense_of_humor as Record<string, unknown> | undefined,
      ),
    },
    voice: mergeLoose(base.voice, patch.voice),
    backstory: mergeLoose(base.backstory, patch.backstory),
    relationships: mergeLoose(base.relationships, patch.relationships),
  };
}
