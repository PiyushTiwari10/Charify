"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  defaultCharacter,
  safeParseCharacterData,
  type CharacterData,
} from "@/lib/character/schema";
import {
  MAX_CAST,
  MIN_CAST,
  SITUATION_MAX,
  TITLE_MAX,
  safeParseSceneMessages,
  type SceneMessage,
} from "@/lib/scene/schema";
import { createServiceClient } from "@/lib/supabase/service";

export type SceneCastMember = {
  id: string;
  data: CharacterData;
  cover_image_url: string | null;
};

export type SceneRow = {
  id: string;
  owner_id: string;
  title: string;
  situation: string | null;
  cast_ids: string[];
  messages: SceneMessage[];
  created_at: string;
  updated_at: string;
};

export type SceneWithCast = SceneRow & {
  cast: SceneCastMember[];
};

export type SceneListItem = {
  id: string;
  title: string;
  cast_ids: string[];
  cast_preview: Array<{
    id: string;
    name: string;
    cover_image_url: string | null;
  }>;
  message_count: number;
  updated_at: string;
};

async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
}

function parseCharData(raw: unknown): CharacterData {
  const parsed = safeParseCharacterData(raw);
  return parsed.success ? parsed.data : defaultCharacter();
}

function fallbackTitle(cast: SceneCastMember[]): string {
  const names = cast
    .map((c) => c.data.identity.name?.trim())
    .filter((n): n is string => Boolean(n));
  if (names.length === 0) return "Untitled scene";
  if (names.length === 1) return `${names[0]} alone`;
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]}, ${names[1]} & ${names[2]}`;
}

async function loadCast(
  userId: string,
  castIds: string[],
): Promise<SceneCastMember[]> {
  if (castIds.length === 0) return [];

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("characters")
    .select("id, data, cover_image_url, owner_id")
    .in("id", castIds);

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []).filter((r) => r.owner_id === userId);
  if (rows.length !== castIds.length) {
    throw new Error("One or more characters not found");
  }

  // Preserve the requested order.
  const byId = new Map(
    rows.map((r) => [
      r.id as string,
      {
        id: r.id as string,
        data: parseCharData(r.data),
        cover_image_url: (r.cover_image_url as string | null) ?? null,
      },
    ]),
  );

  return castIds
    .map((id) => byId.get(id))
    .filter((m): m is SceneCastMember => Boolean(m));
}

export async function createScene(input: {
  castIds: string[];
  starterId: string;
  title?: string;
  situation?: string;
}): Promise<void> {
  const userId = await requireUserId();

  const castIds = input.castIds.filter(
    (id, idx, arr) => arr.indexOf(id) === idx,
  );

  if (castIds.length < MIN_CAST || castIds.length > MAX_CAST) {
    throw new Error(`Pick ${MIN_CAST} or ${MAX_CAST} characters`);
  }
  if (!castIds.includes(input.starterId)) {
    throw new Error("Starter must be one of the cast");
  }

  // Reorder so the starter is first — the room uses cast_ids[0] as "speaks next".
  const ordered = [
    input.starterId,
    ...castIds.filter((id) => id !== input.starterId),
  ];

  const cast = await loadCast(userId, ordered);

  const title = input.title?.trim()
    ? input.title.trim().slice(0, TITLE_MAX)
    : fallbackTitle(cast);
  const situation = input.situation?.trim()
    ? input.situation.trim().slice(0, SITUATION_MAX)
    : null;

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("scenes")
    .insert({
      owner_id: userId,
      title,
      situation,
      cast_ids: ordered,
      messages: [],
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message ?? "Could not create scene");
  }

  revalidatePath("/scenes");
  redirect(`/scenes/${data.id}`);
}

export async function listMyScenes(): Promise<SceneListItem[]> {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { data: scenes, error } = await supabase
    .from("scenes")
    .select("id, title, cast_ids, messages, updated_at")
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = scenes ?? [];
  if (rows.length === 0) return [];

  const allIds = Array.from(
    new Set(
      rows.flatMap((r) => (Array.isArray(r.cast_ids) ? (r.cast_ids as string[]) : [])),
    ),
  );

  const { data: chars } = await supabase
    .from("characters")
    .select("id, data, cover_image_url, owner_id")
    .in("id", allIds.length ? allIds : ["00000000-0000-0000-0000-000000000000"]);

  const charById = new Map<
    string,
    { name: string; cover_image_url: string | null }
  >();
  for (const c of chars ?? []) {
    if (c.owner_id !== userId) continue;
    const parsed = safeParseCharacterData(c.data);
    const name = (parsed.success ? parsed.data : defaultCharacter()).identity
      .name?.trim();
    charById.set(c.id as string, {
      name: name || "Untitled",
      cover_image_url: (c.cover_image_url as string | null) ?? null,
    });
  }

  return rows.map((r) => {
    const ids = (r.cast_ids as string[]) ?? [];
    const messages = safeParseSceneMessages(r.messages);
    return {
      id: r.id as string,
      title: (r.title as string) || "Untitled scene",
      cast_ids: ids,
      cast_preview: ids.slice(0, 3).map((id) => ({
        id,
        name: charById.get(id)?.name ?? "Deleted character",
        cover_image_url: charById.get(id)?.cover_image_url ?? null,
      })),
      message_count: messages.length,
      updated_at: (r.updated_at as string) ?? new Date().toISOString(),
    };
  });
}

export async function getScene(id: string): Promise<SceneWithCast | null> {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("scenes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data || data.owner_id !== userId) {
    return null;
  }

  const cast = await loadCast(userId, (data.cast_ids as string[]) ?? []);

  return {
    id: data.id as string,
    owner_id: data.owner_id as string,
    title: (data.title as string) || "Untitled scene",
    situation: (data.situation as string | null) ?? null,
    cast_ids: (data.cast_ids as string[]) ?? [],
    messages: safeParseSceneMessages(data.messages),
    created_at: (data.created_at as string) ?? new Date().toISOString(),
    updated_at: (data.updated_at as string) ?? new Date().toISOString(),
    cast,
  };
}

export async function deleteScene(id: string): Promise<void> {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("scenes")
    .delete()
    .eq("id", id)
    .eq("owner_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/scenes");
}

/**
 * Append a single message to a scene transcript. Used by the scene-chat
 * route after it generates the next character's line.
 */
export async function appendSceneMessage(
  sceneId: string,
  message: SceneMessage,
): Promise<SceneMessage[]> {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { data: row, error: fetchErr } = await supabase
    .from("scenes")
    .select("id, owner_id, messages, cast_ids")
    .eq("id", sceneId)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(fetchErr.message);
  }
  if (!row || row.owner_id !== userId) {
    throw new Error("Not found");
  }

  const castIds = (row.cast_ids as string[]) ?? [];
  if (!castIds.includes(message.speakerId)) {
    throw new Error("Speaker is not part of this scene");
  }

  const current = safeParseSceneMessages(row.messages);
  const next = [...current, message];

  const { error: updateErr } = await supabase
    .from("scenes")
    .update({ messages: next, updated_at: new Date().toISOString() })
    .eq("id", sceneId);

  if (updateErr) {
    throw new Error(updateErr.message);
  }

  revalidatePath(`/scenes/${sceneId}`);
  return next;
}
