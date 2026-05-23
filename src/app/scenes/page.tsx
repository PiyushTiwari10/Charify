import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Library, MessagesSquare, Sparkles, Users, Wand2 } from "lucide-react";

import { listMyCharacters } from "@/app/_actions/character";
import { listMyScenes } from "@/app/_actions/scene";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { DeleteSceneButton } from "@/components/scenes/delete-scene-button";
import { NewSceneDialog } from "@/components/scenes/new-scene-dialog";
import { MIN_CAST } from "@/lib/scene/schema";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default async function ScenesPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const [characters, scenes] = await Promise.all([
    listMyCharacters(),
    listMyScenes(),
  ]);

  const canCreate = characters.length >= MIN_CAST;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
      <Card className="mb-8 overflow-hidden">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5">
              <Users className="size-3" />
              Scenes
            </Badge>
            <span className="text-xs text-muted-foreground">
              Watch your characters talk to each other
            </span>
          </div>
          <CardTitle className="mt-2 text-2xl sm:text-3xl">
            Cast a scene
          </CardTitle>
          <CardDescription>
            Pick two or three characters from your library, set the situation
            (or don&apos;t), and let them improvise. You watch.
          </CardDescription>
          <CardAction>
            {canCreate ? (
              <NewSceneDialog characters={characters} />
            ) : (
              <Button asChild size="sm" variant="secondary" className="gap-1.5">
                <Link href="/library" prefetch={false}>
                  <Library className="size-3.5" />
                  Build {MIN_CAST - characters.length} more
                </Link>
              </Button>
            )}
          </CardAction>
        </CardHeader>
      </Card>

      {scenes.length === 0 ? (
        <Card className="mx-auto max-w-xl">
          <CardHeader className="items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Sparkles className="size-5" />
            </span>
            <CardTitle className="text-lg">No scenes yet</CardTitle>
            <CardDescription className="max-w-md">
              {canCreate
                ? "Cast two or three of your characters and watch them improvise. One of them opens; the others take turns."
                : `You need at least ${MIN_CAST} characters in your library to start a scene.`}
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center pt-2">
            {canCreate ? (
              <NewSceneDialog
                characters={characters}
                triggerLabel="Start your first scene"
                size="lg"
              />
            ) : (
              <Button asChild size="lg" className="gap-1.5">
                <Link href="/library" prefetch={false}>
                  <Wand2 className="size-4" />
                  Go to library
                </Link>
              </Button>
            )}
          </CardFooter>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {scenes.map((s) => (
            <li key={s.id}>
              <Card className="group flex h-full flex-col transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-foreground/15">
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <AvatarGroup>
                      {s.cast_preview.map((c) => (
                        <Avatar key={c.id} className="ring-2 ring-background">
                          <AvatarImage src={c.cover_image_url ?? undefined} alt="" />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                            {initialsFromName(c.name)}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                    </AvatarGroup>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="truncate text-base leading-tight">
                        {s.title}
                      </CardTitle>
                      <CardDescription className="mt-1 text-xs">
                        {s.cast_preview.map((c) => c.name).join(" · ")}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 pb-3 text-xs text-muted-foreground">
                  <p>
                    {s.message_count === 0
                      ? "Not started yet"
                      : `${s.message_count} ${s.message_count === 1 ? "line" : "lines"} so far`}
                  </p>
                  <Separator className="my-3" />
                  <p className="text-[10px] uppercase tracking-wider">
                    Updated{" "}
                    {new Date(s.updated_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </CardContent>
                <CardFooter className="gap-2 border-t pt-4">
                  <Button asChild size="sm" variant="default" className="flex-1 gap-1.5">
                    <Link href={`/scenes/${s.id}`} prefetch={false}>
                      <MessagesSquare className="size-3.5" />
                      Open
                    </Link>
                  </Button>
                  <DeleteSceneButton sceneId={s.id} sceneTitle={s.title} />
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
