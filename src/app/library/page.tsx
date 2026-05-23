import { auth, currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  MessagesSquare,
  Pencil,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";

import { listMyCharacters } from "@/app/_actions/character";
import { NewCharacterDialog } from "@/components/library/new-character-dialog";
import {
  Avatar,
  AvatarFallback,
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
import { DeleteCharacterButton } from "@/components/library/delete-character-button";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default async function LibraryPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const characters = await listMyCharacters();

  const user = await currentUser();
  const label =
    user?.firstName ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "there";

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
      <Card className="mb-8 overflow-hidden">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5">
              <Sparkles className="size-3" />
              Your studio
            </Badge>
            <span className="text-xs text-muted-foreground">
              Signed in as {label}
            </span>
          </div>
          <CardTitle className="mt-2 text-2xl sm:text-3xl">
            Your library
          </CardTitle>
          <CardDescription>
            Every character you create lives here. Pick up where you left off
            or start something new.
          </CardDescription>
          <CardAction>
            <div className="flex flex-wrap items-center gap-2">
              {characters.length >= 2 ? (
                <Button asChild size="sm" variant="secondary" className="gap-1.5">
                  <Link href="/scenes" prefetch={false}>
                    <Users className="size-3.5" />
                    Scenes
                  </Link>
                </Button>
              ) : null}
              <NewCharacterDialog />
            </div>
          </CardAction>
        </CardHeader>
      </Card>

      {characters.length === 0 ? (
        <Card className="mx-auto max-w-xl">
          <CardHeader className="items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Wand2 className="size-5" />
            </span>
            <CardTitle className="text-lg">No characters yet</CardTitle>
            <CardDescription className="max-w-md">
              Make your first one. Answer a few quick questions, type a short
              description, or just talk it out — whichever you prefer.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center pt-2">
            <NewCharacterDialog
              triggerLabel="Make your first character"
              size="lg"
            />
          </CardFooter>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((c) => {
            const name =
              c.data.identity.name?.trim() || "Untitled character";
            const archetype = c.data.identity.archetype;
            const speakingStyle = c.data.voice.speaking_style;

            return (
              <li key={c.id}>
                <Card className="group flex h-full flex-col transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-foreground/15">
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <Avatar size="lg" className="ring-2 ring-background shadow-sm">
                        <AvatarImage
                          src={c.cover_image_url ?? undefined}
                          alt=""
                        />
                        <AvatarFallback className="bg-primary/10 text-primary font-medium">
                          {initialsFromName(name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="truncate text-base leading-tight">
                          {name}
                        </CardTitle>
                        <CardDescription className="mt-1 flex flex-wrap items-center gap-1.5">
                          {archetype ? (
                            <Badge variant="secondary" className="capitalize">
                              {archetype.replace(/-/g, " ")}
                            </Badge>
                          ) : (
                            <Badge variant="muted">No archetype</Badge>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 pb-3 text-xs text-muted-foreground">
                    {speakingStyle ? (
                      <p className="line-clamp-2">
                        <span className="capitalize">{speakingStyle}</span>{" "}
                        speaking style
                        {c.data.voice.vocabulary_level
                          ? ` · ${c.data.voice.vocabulary_level} vocabulary`
                          : ""}
                      </p>
                    ) : (
                      <p className="italic">Voice profile pending</p>
                    )}
                    <Separator className="my-3" />
                    <p className="text-[10px] uppercase tracking-wider">
                      Updated{" "}
                      {new Date(c.updated_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </CardContent>
                  <CardFooter className="flex-wrap gap-2 border-t pt-4">
                    <Button asChild size="sm" variant="default" className="flex-1 gap-1.5">
                      <Link href={`/build/${c.id}/play`} prefetch={false}>
                        <MessagesSquare className="size-3.5" />
                        Chat
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="secondary" className="flex-1 gap-1.5">
                      <Link href={`/build/${c.id}/chat`} prefetch={false}>
                        <Pencil className="size-3.5" />
                        Edit
                      </Link>
                    </Button>
                    <DeleteCharacterButton
                      characterId={c.id}
                      characterName={name}
                    />
                  </CardFooter>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
