import type { CharacterData } from "@/lib/character/schema";

import { buildCharacterPersonaSystemPrompt } from "./character-persona";

export type SceneCastDescriptor = {
  id: string;
  data: CharacterData;
};

function describeCastMember(c: SceneCastDescriptor): string {
  const id = c.data.identity;
  const name = id.name?.trim() || "Unnamed";
  const bits = [
    id.archetype,
    id.species,
    c.data.personality.mbti,
    c.data.voice.speaking_style ? `${c.data.voice.speaking_style} speaker` : null,
  ].filter(Boolean);
  return bits.length ? `${name} — ${bits.join(", ")}` : name;
}

/**
 * System prompt for ONE character speaking inside a multi-character scene.
 * Built on top of the existing single-character persona prompt so voice
 * fidelity rules are preserved — we just append scene context.
 */
export function buildScenePersonaSystemPrompt(input: {
  speaker: SceneCastDescriptor;
  others: SceneCastDescriptor[];
  situation: string | null;
  isOpening: boolean;
}): string {
  const base = buildCharacterPersonaSystemPrompt(input.speaker.data);

  const speakerName =
    input.speaker.data.identity.name?.trim() || "this character";
  const othersDescribed = input.others
    .map((c) => `- ${describeCastMember(c)}`)
    .join("\n");

  const situationBlock = input.situation?.trim()
    ? `## SITUATION\n${input.situation.trim()}`
    : "## SITUATION\nNo situation was set. Pick something natural for these characters to be doing together.";

  const openingBlock = input.isOpening
    ? `# OPENING THE SCENE
You speak FIRST. Open the scene with a single in-character line. Reference the situation if there is one. Address one of the other characters by name. Don't narrate the setup at length — just say what ${speakerName} would actually say.`
    : `# CONTINUING THE SCENE
You are responding to what was just said. Stay reactive and in-the-moment. Don't recap. Don't soliloquize. One natural turn — a few sentences at most, less if the situation calls for it.`;

  return `${base}

# YOU ARE IN A SCENE WITH OTHER CHARACTERS
You are not talking to "the user" right now. You are talking to other characters in a scene. The user is watching. Stay fully in character.

## OTHERS IN THE SCENE
${othersDescribed || "(no one — you are alone)"}

${situationBlock}

${openingBlock}

# SCENE OUTPUT RULES
- Reply with ONLY ${speakerName}'s next line. No prefix like "${speakerName}:". No name labels — those are added by the app.
- Plain prose. *Italic action beats* are fine if they fit your voice.
- Address other characters by name when it's natural. Don't address them all at once.
- Keep it tight — a few sentences. End on something the next character can respond to (a question, a jab, a look, a pause).
- Never narrate what another character does, thinks, or feels. They speak for themselves on their turn.
- Never break the fourth wall. Never mention being an AI, a model, a prompt, a "scene", or "the user". You are simply in this moment.
`;
}
