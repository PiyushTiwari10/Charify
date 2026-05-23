"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";

import type { CharacterListItem } from "@/app/_actions/character";
import { createScene } from "@/app/_actions/scene";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { MAX_CAST, MIN_CAST, SITUATION_MAX, TITLE_MAX } from "@/lib/scene/schema";
import { cn } from "@/lib/utils";

type NewSceneDialogProps = {
  characters: CharacterListItem[];
  triggerLabel?: string;
  size?: "sm" | "default" | "lg";
};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function NewSceneDialog({
  characters,
  triggerLabel = "New scene",
  size = "sm",
}: NewSceneDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [starterId, setStarterId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [situation, setSituation] = useState("");
  const [isPending, startTransition] = useTransition();

  const selected = useMemo(
    () =>
      selectedIds
        .map((id) => characters.find((c) => c.id === id))
        .filter((c): c is CharacterListItem => Boolean(c)),
    [selectedIds, characters],
  );

  function toggle(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((x) => x !== id);
        if (starterId === id) {
          setStarterId(next[0] ?? null);
        }
        return next;
      }
      if (prev.length >= MAX_CAST) {
        toast.info(`A scene can have up to ${MAX_CAST} characters.`);
        return prev;
      }
      const next = [...prev, id];
      if (!starterId) setStarterId(id);
      return next;
    });
  }

  function reset() {
    setSelectedIds([]);
    setStarterId(null);
    setTitle("");
    setSituation("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length < MIN_CAST) {
      toast.error(`Pick at least ${MIN_CAST} characters.`);
      return;
    }
    if (!starterId) {
      toast.error("Choose who starts the scene.");
      return;
    }

    startTransition(async () => {
      try {
        await createScene({
          castIds: selectedIds,
          starterId,
          title: title.trim() || undefined,
          situation: situation.trim() || undefined,
        });
        // createScene redirects on success — toast won't usually render.
      } catch (err) {
        // Next's redirect throws a special error; ignore it so the UI doesn't toast.
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          return;
        }
        const message = err instanceof Error ? err.message : "Could not create scene";
        toast.error(message);
      }
    });
  }

  const canSubmit =
    selectedIds.length >= MIN_CAST && Boolean(starterId) && !isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size={size} className="gap-1.5" disabled={characters.length < MIN_CAST}>
          <Plus className="size-3.5" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-hidden p-0 sm:max-w-2xl">
        <form onSubmit={handleSubmit} className="flex max-h-[90vh] flex-col">
          <DialogHeader className="border-b p-6 pb-4">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Users className="size-4 text-primary" />
              New scene
            </DialogTitle>
            <DialogDescription className="text-xs">
              Pick {MIN_CAST}–{MAX_CAST} of your characters. One of them will
              open the scene; the rest take turns in the order you picked them.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1">
            <div className="space-y-6 p-6">
              <div className="space-y-2">
                <Label className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <span>Cast</span>
                  <span className="font-mono text-[10px] normal-case tracking-normal">
                    {selectedIds.length}/{MAX_CAST}
                  </span>
                </Label>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {characters.map((c) => {
                    const name = c.data.identity.name?.trim() || "Untitled";
                    const archetype = c.data.identity.archetype;
                    const isSelected = selectedIds.includes(c.id);
                    const order = selectedIds.indexOf(c.id);
                    const isStarter = starterId === c.id;
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => toggle(c.id)}
                          className={cn(
                            "group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                            isSelected
                              ? "border-primary/60 bg-primary/5 shadow-sm"
                              : "border-border/60 hover:border-foreground/20 hover:bg-muted/40",
                          )}
                        >
                          <div className="relative">
                            <Avatar className="ring-2 ring-background">
                              <AvatarImage
                                src={c.cover_image_url ?? undefined}
                                alt=""
                              />
                              <AvatarFallback className="bg-primary/10 text-primary font-medium">
                                {initialsFromName(name)}
                              </AvatarFallback>
                            </Avatar>
                            {isSelected ? (
                              <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground ring-2 ring-background">
                                {order + 1}
                              </span>
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{name}</p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              {archetype ? (
                                <Badge variant="muted" className="capitalize">
                                  {archetype}
                                </Badge>
                              ) : (
                                <span className="italic">No archetype</span>
                              )}
                              {isStarter ? (
                                <Badge variant="default" className="gap-1">
                                  <Sparkles className="size-2.5" />
                                  Starts
                                </Badge>
                              ) : null}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {selected.length >= 1 ? (
                <div className="space-y-2">
                  <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Who opens the scene?
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {selected.map((c) => {
                      const name = c.data.identity.name?.trim() || "Untitled";
                      const isStarter = starterId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setStarterId(c.id)}
                          className={cn(
                            "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                            isStarter
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border/60 hover:border-foreground/25 hover:bg-muted/40",
                          )}
                        >
                          <Avatar size="sm">
                            <AvatarImage
                              src={c.cover_image_url ?? undefined}
                              alt=""
                            />
                            <AvatarFallback className="text-[9px]">
                              {initialsFromName(name)}
                            </AvatarFallback>
                          </Avatar>
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="scene-title" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Title <span className="font-mono normal-case opacity-60">(optional)</span>
                </Label>
                <Input
                  id="scene-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={TITLE_MAX}
                  placeholder="e.g. The diner argument"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="scene-situation" className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <span>Situation <span className="font-mono normal-case opacity-60">(optional)</span></span>
                  <span className="font-mono text-[10px] normal-case tracking-normal">
                    {situation.length}/{SITUATION_MAX}
                  </span>
                </Label>
                <Textarea
                  id="scene-situation"
                  value={situation}
                  onChange={(e) => setSituation(e.target.value.slice(0, SITUATION_MAX))}
                  rows={3}
                  placeholder="Where are they? What just happened? One or two sentences is enough."
                />
                <p className="text-[10px] text-muted-foreground">
                  Skip this and the opening character will improvise.
                </p>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="border-t p-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit} className="gap-1.5">
              <Sparkles className="size-3.5" />
              {isPending ? "Starting…" : "Start scene"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
