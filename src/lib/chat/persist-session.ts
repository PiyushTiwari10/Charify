import { createServiceClient } from "@/lib/supabase/service";

export type ChatSessionPersistedRow = {
  id: string;
  character_id: string;
  messages: unknown;
  updated_at: string;
};

/** Insert or update session row and return the row from the same query (no second fetch). */
export async function persistChatSessionMessages(
  userId: string,
  characterId: string,
  messages: unknown[],
): Promise<ChatSessionPersistedRow> {
  const supabase = createServiceClient();
  const { data: char, error: charErr } = await supabase
    .from("characters")
    .select("id")
    .eq("id", characterId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (charErr) {
    throw new Error(charErr.message);
  }
  if (!char) {
    throw new Error("Not found");
  }

  const now = new Date().toISOString();
  const { data: existing, error: findErr } = await supabase
    .from("chat_sessions")
    .select("id")
    .eq("character_id", characterId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (findErr) {
    throw new Error(findErr.message);
  }

  if (existing?.id) {
    const { data: updated, error } = await supabase
      .from("chat_sessions")
      .update({ messages, updated_at: now })
      .eq("id", existing.id)
      .select("id, character_id, messages, updated_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }
    if (!updated) {
      throw new Error("Chat session update returned no row");
    }
    return updated;
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("chat_sessions")
    .insert({ character_id: characterId, messages })
    .select("id, character_id, messages, updated_at")
    .single();

  if (insertErr) {
    throw new Error(insertErr.message);
  }
  if (!inserted) {
    throw new Error("Chat session insert returned no row");
  }
  return inserted;
}
