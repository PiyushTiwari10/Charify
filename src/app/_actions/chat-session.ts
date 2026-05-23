"use server";

import { auth } from "@clerk/nextjs/server";

import { persistChatSessionMessages } from "@/lib/chat/persist-session";
import { createServiceClient } from "@/lib/supabase/service";

async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
}

async function assertOwnsCharacter(
  userId: string,
  characterId: string,
): Promise<void> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("characters")
    .select("id")
    .eq("id", characterId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    throw new Error("Not found");
  }
}

export type ChatSessionRow = {
  id: string;
  character_id: string;
  messages: unknown[];
  updated_at: string;
};

export async function ensureChatSession(characterId: string): Promise<ChatSessionRow> {
  const existing = await getChatSessionForCharacter(characterId);
  if (existing) {
    return existing;
  }
  return saveChatSessionMessages(characterId, []);
}

export async function getChatSessionForCharacter(
  characterId: string,
): Promise<ChatSessionRow | null> {
  const userId = await requireUserId();
  await assertOwnsCharacter(userId, characterId);

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("chat_sessions")
    .select("id, character_id, messages, updated_at")
    .eq("character_id", characterId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;

  return {
    id: data.id,
    character_id: data.character_id,
    messages: Array.isArray(data.messages) ? data.messages : [],
    updated_at: data.updated_at,
  };
}

/** Upsert the latest UI messages JSON for this character's primary session. */
export async function saveChatSessionMessages(
  characterId: string,
  messages: unknown[],
): Promise<ChatSessionRow> {
  const userId = await requireUserId();
  await assertOwnsCharacter(userId, characterId);
  const row = await persistChatSessionMessages(userId, characterId, messages);
  return {
    id: row.id,
    character_id: row.character_id,
    messages: Array.isArray(row.messages) ? row.messages : [],
    updated_at: row.updated_at,
  };
}
