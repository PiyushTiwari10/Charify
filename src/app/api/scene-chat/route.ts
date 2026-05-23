import { auth } from "@clerk/nextjs/server";
import { generateText, type ModelMessage } from "ai";
import { NextResponse } from "next/server";

import {
  CHARACTER_LLM_MAX_RETRIES,
  getCharacterLlmModel,
} from "@/lib/ai/gemini-model";
import { buildScenePersonaSystemPrompt } from "@/lib/ai/prompts/scene-persona";
import {
  defaultCharacter,
  safeParseCharacterData,
  type CharacterData,
} from "@/lib/character/schema";
import { safeParseSceneMessages, type SceneMessage } from "@/lib/scene/schema";
import { appendSceneMessage } from "@/app/_actions/scene";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Pick the speaker for the next turn — strict round-robin in the order the
 * cast was selected. `cast_ids[0]` is the starter, so:
 *   - if no messages yet: starter speaks
 *   - else: whoever comes after the most recent speaker in the cast list
 */
function pickNextSpeaker(
  castIds: string[],
  messages: SceneMessage[],
): string | null {
  if (castIds.length === 0) return null;
  if (messages.length === 0) return castIds[0];
  const last = messages[messages.length - 1];
  const lastIdx = castIds.indexOf(last.speakerId);
  if (lastIdx === -1) return castIds[0];
  return castIds[(lastIdx + 1) % castIds.length];
}

type SceneRowMinimal = {
  id: string;
  owner_id: string;
  situation: string | null;
  cast_ids: string[];
  messages: SceneMessage[];
};

type CharacterRowMinimal = {
  id: string;
  owner_id: string;
  data: CharacterData;
};

async function loadSceneAndCast(
  sceneId: string,
  userId: string,
): Promise<{
  scene: SceneRowMinimal;
  characters: Map<string, CharacterRowMinimal>;
} | null> {
  const supabase = createServiceClient();
  const { data: sceneRow, error: sceneErr } = await supabase
    .from("scenes")
    .select("id, owner_id, situation, cast_ids, messages")
    .eq("id", sceneId)
    .maybeSingle();

  if (sceneErr || !sceneRow || sceneRow.owner_id !== userId) {
    return null;
  }

  const castIds = (sceneRow.cast_ids as string[]) ?? [];
  if (castIds.length === 0) return null;

  const { data: charRows, error: charErr } = await supabase
    .from("characters")
    .select("id, owner_id, data")
    .in("id", castIds);

  if (charErr) return null;

  const characters = new Map<string, CharacterRowMinimal>();
  for (const r of charRows ?? []) {
    if (r.owner_id !== userId) continue;
    const parsed = safeParseCharacterData(r.data);
    characters.set(r.id as string, {
      id: r.id as string,
      owner_id: r.owner_id as string,
      data: parsed.success ? parsed.data : defaultCharacter(),
    });
  }

  if (characters.size !== castIds.length) return null;

  return {
    scene: {
      id: sceneRow.id as string,
      owner_id: sceneRow.owner_id as string,
      situation: (sceneRow.situation as string | null) ?? null,
      cast_ids: castIds,
      messages: safeParseSceneMessages(sceneRow.messages),
    },
    characters,
  };
}

/**
 * Build the model history seen by the next speaker. From their POV:
 *   - their own past lines = assistant
 *   - everyone else's lines = user, prefixed with "Speaker name:" so the
 *     model can attribute who said what.
 */
function buildModelHistory(
  speakerId: string,
  messages: SceneMessage[],
  characters: Map<string, CharacterRowMinimal>,
): ModelMessage[] {
  return messages.map((m): ModelMessage => {
    const isSelf = m.speakerId === speakerId;
    if (isSelf) {
      return { role: "assistant", content: m.text };
    }
    const speakerName =
      characters.get(m.speakerId)?.data.identity.name?.trim() || "Someone";
    return { role: "user", content: `${speakerName}: ${m.text}` };
  });
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    sceneId?: string;
  };

  const sceneId = body.sceneId;
  if (!sceneId || typeof sceneId !== "string") {
    return NextResponse.json(
      { error: "sceneId required" },
      { status: 400 },
    );
  }

  const loaded = await loadSceneAndCast(sceneId, userId);
  if (!loaded) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const { scene, characters } = loaded;

  const speakerId = pickNextSpeaker(scene.cast_ids, scene.messages);
  if (!speakerId) {
    return NextResponse.json({ error: "Empty cast" }, { status: 400 });
  }
  const speaker = characters.get(speakerId);
  if (!speaker) {
    return NextResponse.json(
      { error: "Speaker missing from cast" },
      { status: 400 },
    );
  }

  const others = scene.cast_ids
    .filter((id) => id !== speakerId)
    .map((id) => characters.get(id))
    .filter((c): c is CharacterRowMinimal => Boolean(c));

  const isOpening = scene.messages.length === 0;

  const system = buildScenePersonaSystemPrompt({
    speaker: { id: speaker.id, data: speaker.data },
    others: others.map((c) => ({ id: c.id, data: c.data })),
    situation: scene.situation,
    isOpening,
  });

  const history = buildModelHistory(speakerId, scene.messages, characters);

  // When opening, prime the model with a clear instruction in the user channel
  // so it knows to deliver the first line (no prior history to react to).
  const messages: ModelMessage[] = isOpening
    ? [
        {
          role: "user",
          content:
            "[Scene starts. You speak first — open the moment with a single in-character line.]",
        },
      ]
    : history;

  try {
    const result = await generateText({
      model: getCharacterLlmModel(),
      maxRetries: CHARACTER_LLM_MAX_RETRIES,
      system,
      messages,
    });

    const text = result.text.trim();
    if (!text) {
      return NextResponse.json(
        { error: "Empty reply from the model" },
        { status: 502 },
      );
    }

    const newMessage: SceneMessage = {
      id: crypto.randomUUID(),
      speakerId,
      text,
      createdAt: new Date().toISOString(),
    };

    const allMessages = await appendSceneMessage(sceneId, newMessage);

    return NextResponse.json({
      message: newMessage,
      messages: allMessages,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not generate the next line";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
