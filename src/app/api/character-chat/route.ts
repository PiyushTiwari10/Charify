import { auth } from "@clerk/nextjs/server";
import {
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
  type UIMessage,
} from "ai";
import { NextResponse } from "next/server";

import { buildCharacterPersonaSystemPrompt } from "@/lib/ai/prompts/character-persona";
import {
  CHARACTER_LLM_MAX_RETRIES,
  getCharacterLlmModel,
} from "@/lib/ai/gemini-model";
import {
  defaultCharacter,
  safeParseCharacterData,
  type CharacterData,
} from "@/lib/character/schema";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    messages?: unknown;
    characterId?: string;
  };

  const characterId = body.characterId;
  if (!characterId || typeof characterId !== "string") {
    return NextResponse.json({ error: "characterId required" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data: row, error: rowError } = await supabase
    .from("characters")
    .select("data, owner_id")
    .eq("id", characterId)
    .maybeSingle();

  if (rowError || !row || row.owner_id !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const parsed = safeParseCharacterData(row.data);
  const character: CharacterData = parsed.success
    ? parsed.data
    : defaultCharacter();

  const validated = await safeValidateUIMessages({
    messages: body.messages,
  });

  if (!validated.success) {
    return NextResponse.json(
      { error: validated.error.message },
      { status: 400 },
    );
  }

  const messages = validated.data as UIMessage[];
  const modelMessages = await convertToModelMessages(messages);

  try {
    const result = streamText({
      model: getCharacterLlmModel(),
      maxRetries: CHARACTER_LLM_MAX_RETRIES,
      system: buildCharacterPersonaSystemPrompt(character),
      messages: modelMessages,
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not start the language model";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
