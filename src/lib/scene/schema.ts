import { z } from "zod";

/**
 * A single line in a scene transcript. `speakerId` is the character UUID who
 * said the line — the cast roster lives on the scene row.
 */
export const sceneMessageSchema = z.object({
  id: z.string(),
  speakerId: z.string().uuid(),
  text: z.string(),
  createdAt: z.string(),
});

export type SceneMessage = z.infer<typeof sceneMessageSchema>;

export const sceneMessagesSchema = z.array(sceneMessageSchema);

export const MIN_CAST = 2;
export const MAX_CAST = 3;
export const SITUATION_MAX = 600;
export const TITLE_MAX = 80;

export function safeParseSceneMessages(
  raw: unknown,
): SceneMessage[] {
  const parsed = sceneMessagesSchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}
