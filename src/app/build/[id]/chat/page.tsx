import { redirect } from "next/navigation";

import { getCharacter } from "@/app/_actions/character";
import { BuildWizardClient } from "@/components/build/build-wizard-client";

type BuildChatPageProps = { params: Promise<{ id: string }> };

export default async function BuildChatPage({ params }: BuildChatPageProps) {
  const { id } = await params;
  const character = await getCharacter(id);
  if (!character) {
    redirect("/library");
  }

  return <BuildWizardClient character={character} />;
}
