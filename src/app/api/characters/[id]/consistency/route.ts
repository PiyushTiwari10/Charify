import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { analyzeConsistency } from "@/lib/ai/consistency";
import {
  defaultCharacter,
  safeParseCharacterData,
  type CharacterData,
} from "@/lib/character/schema";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const characterId = (await ctx.params).id;
  const supabase = createServiceClient();

  const { data: row, error } = await supabase
    .from("characters")
    .select("data, owner_id")
    .eq("id", characterId)
    .maybeSingle();

  if (error || !row || row.owner_id !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const parsed = safeParseCharacterData(row.data);
  const data: CharacterData = parsed.success ? parsed.data : defaultCharacter();

  try {
    const suggestions = await analyzeConsistency(data);
    return NextResponse.json({ suggestions });
  } catch (e) {
    console.error("analyzeConsistency", e);
    return NextResponse.json(
      { error: "Consistency check failed" },
      { status: 500 },
    );
  }
}
