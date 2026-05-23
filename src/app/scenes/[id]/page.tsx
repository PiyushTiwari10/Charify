import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";

import { getScene } from "@/app/_actions/scene";
import { SceneRoomClient } from "@/components/scenes/scene-room-client";

type ScenePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ScenePage({ params }: ScenePageProps) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const scene = await getScene(id);
  if (!scene) {
    notFound();
  }

  return <SceneRoomClient scene={scene} />;
}
