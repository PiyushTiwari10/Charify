import { createServiceClient } from "@/lib/supabase/service";

import { mergeCharacterData } from "./merge";
import {
  characterDataSchema,
  defaultCharacter,
  safeParseCharacterData,
  type CharacterData,
  type PartialCharacterData,
} from "./schema";

function parseRowData(raw: unknown): CharacterData {
  const parsed = safeParseCharacterData(raw);
  return parsed.success ? parsed.data : defaultCharacter();
}

/** Persist merged character data (service client + ownership). No revalidation. */
export async function persistCharacterPatch(
  userId: string,
  characterId: string,
  patch: PartialCharacterData,
): Promise<{ data: CharacterData }> {
  const supabase = createServiceClient();

  const { data: row, error: fetchError } = await supabase
    .from("characters")
    .select("id, owner_id, data")
    .eq("id", characterId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message);
  }
  if (!row || row.owner_id !== userId) {
    throw new Error("Not found");
  }

  const current = parseRowData(row.data);
  const merged = mergeCharacterData(current, patch);
  characterDataSchema.parse(merged);

  const { error } = await supabase
    .from("characters")
    .update({
      data: merged,
      updated_at: new Date().toISOString(),
    })
    .eq("id", characterId)
    .eq("owner_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  return { data: merged };
}
