"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { extractCharacterFromPrompt } from "@/lib/ai/character-extract";
import { mergeCharacterData } from "@/lib/character/merge";
import {
  defaultCharacter,
  safeParseCharacterData,
  type CharacterData,
  type PartialCharacterData,
} from "@/lib/character/schema";
import { persistCharacterPatch } from "@/lib/character/persist-patch";
import { generateSlug } from "@/lib/slug";
import { createServiceClient } from "@/lib/supabase/service";

const PROMPT_MIN_CHARS = 8;
const PROMPT_MAX_CHARS = 4000;

export type CharacterListItem = {
  id: string;
  slug: string;
  cover_image_url: string | null;
  updated_at: string;
  data: CharacterData;
};

export type CharacterRow = {
  id: string;
  slug: string;
  owner_id: string;
  visibility: string;
  data: CharacterData;
  cover_image_url: string | null;
  gallery: string[] | null;
  forked_from: string | null;
  created_at: string;
  updated_at: string;
};

function parseRowData(raw: unknown): CharacterData {
  const parsed = safeParseCharacterData(raw);
  return parsed.success ? parsed.data : defaultCharacter();
}

async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
}

async function insertCharacter(
  userId: string,
  data: CharacterData,
): Promise<string> {
  const supabase = createServiceClient();
  const nameHint = data.identity.name?.trim() || "character";
  let lastMessage = "Could not create character";

  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = generateSlug(nameHint);
    const { data: row, error } = await supabase
      .from("characters")
      .insert({
        slug,
        owner_id: userId,
        data,
      })
      .select("id")
      .maybeSingle();

    if (error && error.code !== "23505") {
      throw new Error(error.message);
    }
    if (row?.id) {
      return row.id as string;
    }
    lastMessage = error?.message ?? lastMessage;
  }

  throw new Error(lastMessage);
}

/** Create blank character and open guided chat (default flow). */
export async function createCharacter() {
  const userId = await requireUserId();
  const id = await insertCharacter(userId, defaultCharacter());

  revalidatePath("/library");
  redirect(`/build/${id}/chat`);
}

/**
 * Create a character pre-filled from a free-form text description (typed
 * prompt or browser-dictated voice). User lands straight in the chat with
 * their character — they already described who this person is, no need to
 * re-ask through the wizard. They can hit Edit on the library card to come
 * back through the sheet later; `getNextQuestionId` will only surface
 * fields the extraction didn't fill.
 */
export async function createCharacterFromPrompt(prompt: string) {
  const userId = await requireUserId();

  const text = prompt.trim();
  if (text.length < PROMPT_MIN_CHARS) {
    throw new Error("Tell us a little more about them first.");
  }
  if (text.length > PROMPT_MAX_CHARS) {
    throw new Error(
      `That's a long one — please keep it under ${PROMPT_MAX_CHARS} characters.`,
    );
  }

  const { patch } = await extractCharacterFromPrompt(text);
  const merged = mergeCharacterData(defaultCharacter(), patch);

  const id = await insertCharacter(userId, merged);
  revalidatePath("/library");
  redirect(`/build/${id}/play`);
}

export async function updateCharacter(id: string, patch: PartialCharacterData) {
  const userId = await requireUserId();
  await persistCharacterPatch(userId, id, patch);

  revalidatePath("/library");
  revalidatePath(`/build/${id}/chat`);
  revalidatePath(`/build/${id}`);
}

export async function deleteCharacter(characterId: string) {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("characters")
    .delete()
    .eq("id", characterId)
    .eq("owner_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/library");
}

export async function getCharacter(id: string): Promise<CharacterRow | null> {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("characters")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  if (data.owner_id !== userId) {
    return null;
  }

  return {
    ...(data as Omit<CharacterRow, "data">),
    data: parseRowData(data.data),
  };
}

export async function listMyCharacters(): Promise<CharacterListItem[]> {
  const userId = await requireUserId();
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("characters")
    .select("id, slug, data, cover_image_url, updated_at")
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    cover_image_url: row.cover_image_url,
    updated_at: row.updated_at,
    data: parseRowData(row.data),
  }));
}
