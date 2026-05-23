import type { UIMessage } from "ai";
import { redirect } from "next/navigation";

import { getCharacter } from "@/app/_actions/character";
import { getChatSessionForCharacter } from "@/app/_actions/chat-session";
import { CharacterPlayClient } from "@/components/build/character-play-client";

type PlayPageProps = { params: Promise<{ id: string }> };

export default async function CharacterPlayPage({ params }: PlayPageProps) {
  const { id } = await params;
  const character = await getCharacter(id);
  if (!character) {
    redirect("/library");
  }

  const session = await getChatSessionForCharacter(character.id);
  const initialMessages = (
    Array.isArray(session?.messages) ? session.messages : []
  ) as UIMessage[];

  return (
    <CharacterPlayClient
      character={character}
      initialMessages={initialMessages}
    />
  );
}
