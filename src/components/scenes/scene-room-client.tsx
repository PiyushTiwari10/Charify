"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Loader2,
  Pause,
  Play,
  Sparkles,
  StepForward,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import type { SceneWithCast } from "@/app/_actions/scene";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SceneMessage } from "@/lib/scene/schema";
import { cn } from "@/lib/utils";

type SceneRoomClientProps = {
  scene: SceneWithCast;
};

const AUTOPLAY_MAX_TURNS = 8;

/**
 * Read-time delay between auto-played turns. We pause AFTER a message
 * arrives and BEFORE requesting the next one, so the user has time to
 * read whatever was just said. Longer lines get a longer pause; clamped
 * to a sensible window. The LLM call itself adds another ~1–3s on top.
 */
const AUTOPLAY_MIN_READ_MS = 2500;
const AUTOPLAY_MAX_READ_MS = 6500;
const AUTOPLAY_MS_PER_CHAR = 30;

function readDelayForMessage(text: string | undefined): number {
  if (!text) return AUTOPLAY_MIN_READ_MS;
  const raw = text.length * AUTOPLAY_MS_PER_CHAR;
  return Math.max(AUTOPLAY_MIN_READ_MS, Math.min(AUTOPLAY_MAX_READ_MS, raw));
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** A stable colour-pair per cast member, used for chat bubbles. */
const BUBBLE_TINTS = [
  "border-sky-500/30 bg-sky-500/10 dark:bg-sky-500/15",
  "border-violet-500/30 bg-violet-500/10 dark:bg-violet-500/15",
  "border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15",
];

const RING_TINTS = [
  "ring-sky-500/35",
  "ring-violet-500/35",
  "ring-amber-500/35",
];

export function SceneRoomClient({ scene }: SceneRoomClientProps) {
  const [messages, setMessages] = useState<SceneMessage[]>(scene.messages);
  const [isPending, setIsPending] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const autoplayCountRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const castById = useMemo(() => {
    const m = new Map<
      string,
      { name: string; cover_image_url: string | null; index: number }
    >();
    scene.cast.forEach((c, i) => {
      m.set(c.id, {
        name: c.data.identity.name?.trim() || "Untitled",
        cover_image_url: c.cover_image_url,
        index: i,
      });
    });
    return m;
  }, [scene.cast]);

  const nextSpeakerId = useMemo(() => {
    if (scene.cast_ids.length === 0) return null;
    if (messages.length === 0) return scene.cast_ids[0];
    const lastId = messages[messages.length - 1]?.speakerId;
    const idx = scene.cast_ids.indexOf(lastId ?? "");
    if (idx === -1) return scene.cast_ids[0];
    return scene.cast_ids[(idx + 1) % scene.cast_ids.length];
  }, [messages, scene.cast_ids]);

  const nextSpeaker = nextSpeakerId ? castById.get(nextSpeakerId) : null;

  const requestNextTurn = useCallback(async () => {
    setIsPending(true);
    try {
      const res = await fetch("/api/scene-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sceneId: scene.id }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || `Failed (${res.status})`);
      }
      const json = (await res.json()) as {
        message: SceneMessage;
        messages: SceneMessage[];
      };
      setMessages(json.messages);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not generate the next line";
      const lower = msg.toLowerCase();
      if (
        lower.includes("quota") ||
        lower.includes("rate") ||
        lower.includes("429") ||
        lower.includes("resource_exhausted")
      ) {
        toast.error(
          "Gemini quota or rate limit hit. Try again in a minute, or switch GEMINI_MODEL to gemini-2.5-flash-lite.",
          { duration: 8000 },
        );
      } else {
        toast.error(msg.length > 180 ? `${msg.slice(0, 180)}…` : msg);
      }
      setAutoplay(false);
      return false;
    } finally {
      setIsPending(false);
    }
  }, [scene.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isPending]);

  useEffect(() => {
    if (!autoplay) {
      autoplayCountRef.current = 0;
      return;
    }
    if (isPending) return;
    if (autoplayCountRef.current >= AUTOPLAY_MAX_TURNS) {
      setAutoplay(false);
      toast.info(
        `Paused after ${AUTOPLAY_MAX_TURNS} auto-turns. Tap play to keep going.`,
      );
      return;
    }
    let cancelled = false;
    const lastMessageText = messages[messages.length - 1]?.text;
    const delay = readDelayForMessage(lastMessageText);
    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      autoplayCountRef.current += 1;
      const ok = await requestNextTurn();
      if (!ok && !cancelled) {
        setAutoplay(false);
      }
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [autoplay, isPending, messages, requestNextTurn]);

  const isEmpty = messages.length === 0;

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] flex-1 flex-col bg-gradient-to-b from-background via-muted/15 to-background">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-4 pt-4 sm:px-4 sm:pb-6 sm:pt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
          <Button variant="ghost" size="sm" className="gap-1.5" asChild>
            <Link href="/scenes">
              <ArrowLeft className="size-3.5" />
              Scenes
            </Link>
          </Button>
          {isPending ? (
            <Badge variant="warning" className="gap-1">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-amber-500" />
              </span>
              {nextSpeaker?.name ?? "Someone"} is thinking
            </Badge>
          ) : null}
        </div>

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/80",
            "bg-card/80 shadow-[0_1px_0_0_rgba(0,0,0,0.04),0_24px_48px_-12px_rgba(0,0,0,0.08)]",
            "dark:border-border/60 dark:bg-card/40 dark:shadow-[0_1px_0_0_rgba(255,255,255,0.06),0_24px_48px_-12px_rgba(0,0,0,0.4)]",
          )}
        >
          <header className="shrink-0 border-b border-border/60 bg-gradient-to-r from-muted/50 via-transparent to-muted/30 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                <Users className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
                  {scene.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {scene.cast.map((c, i) => {
                    const name = c.data.identity.name?.trim() || "Untitled";
                    return (
                      <Badge
                        key={c.id}
                        variant="muted"
                        className={cn(
                          "gap-1.5",
                          i === 0 ? "ring-1 ring-primary/40" : null,
                        )}
                      >
                        <Avatar size="sm" className="-ml-1">
                          <AvatarImage src={c.cover_image_url ?? undefined} alt="" />
                          <AvatarFallback className="text-[9px]">
                            {initialsFromName(name)}
                          </AvatarFallback>
                        </Avatar>
                        {name}
                        {i === 0 ? (
                          <span className="text-[9px] uppercase tracking-wider text-primary">
                            opener
                          </span>
                        ) : null}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </div>
            {scene.situation ? (
              <p className="mt-3 rounded-md border border-dashed border-border/60 bg-background/40 px-3 py-2 text-xs italic leading-relaxed text-muted-foreground">
                {scene.situation}
              </p>
            ) : null}
          </header>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5">
            {isEmpty ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center"
              >
                <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground">
                  <Sparkles className="size-7" />
                </div>
                <p className="max-w-sm text-sm font-medium text-foreground">
                  Ready when you are
                </p>
                <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                  {nextSpeaker
                    ? `Tap “${nextSpeaker.name} speaks” to open the scene.`
                    : "Start the scene to see them improvise."}
                </p>
              </motion.div>
            ) : null}

            <AnimatePresence initial={false} mode="popLayout">
              {messages.map((message) => {
                const speaker = castById.get(message.speakerId);
                const name = speaker?.name ?? "Unknown";
                const idx = speaker?.index ?? 0;
                const bubble = BUBBLE_TINTS[idx % BUBBLE_TINTS.length];
                const ring = RING_TINTS[idx % RING_TINTS.length];
                // Even-indexed cast members sit on the left, odd on the
                // right — gives a clear two-sided dialogue feel without
                // needing the user to track names alone.
                const isLeft = idx % 2 === 0;

                return (
                  <motion.div
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className={cn(
                      "flex gap-2.5 sm:gap-3",
                      isLeft ? "flex-row" : "flex-row-reverse",
                    )}
                  >
                    <Avatar
                      size="sm"
                      className={cn(
                        "mt-0.5 ring-2 ring-background shadow-sm",
                        ring,
                      )}
                    >
                      {speaker?.cover_image_url ? (
                        <AvatarImage src={speaker.cover_image_url} alt="" />
                      ) : null}
                      <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
                        {initialsFromName(name)}
                      </AvatarFallback>
                    </Avatar>
                    <div
                      className={cn(
                        "flex max-w-[min(85%,30rem)] flex-col gap-1",
                        isLeft ? "items-start" : "items-end",
                      )}
                    >
                      <span className="px-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {name}
                      </span>
                      <div
                        className={cn(
                          "relative rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed shadow-sm sm:px-4 sm:py-3 sm:text-[15px]",
                          isLeft ? "rounded-bl-md" : "rounded-br-md",
                          bubble,
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words text-foreground">
                          {message.text}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {isPending ? (
              (() => {
                const idx = nextSpeaker?.index ?? 0;
                const isLeft = idx % 2 === 0;
                const ring = RING_TINTS[idx % RING_TINTS.length];
                return (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex items-end gap-2.5",
                      isLeft ? "flex-row" : "flex-row-reverse",
                    )}
                  >
                    <Avatar
                      size="sm"
                      className={cn("ring-2 ring-background shadow-sm", ring)}
                    >
                      {nextSpeaker?.cover_image_url ? (
                        <AvatarImage src={nextSpeaker.cover_image_url} alt="" />
                      ) : null}
                      <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
                        {initialsFromName(nextSpeaker?.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                    <div
                      className={cn(
                        "flex items-center gap-2 rounded-2xl border border-border/60 bg-muted/40 px-4 py-3 shadow-sm dark:bg-muted/25",
                        isLeft ? "rounded-bl-md" : "rounded-br-md",
                      )}
                    >
                      <span className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            className="size-2 rounded-full bg-muted-foreground/45"
                            animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                            transition={{
                              duration: 0.55,
                              repeat: Infinity,
                              delay: i * 0.12,
                              ease: "easeInOut",
                            }}
                          />
                        ))}
                      </span>
                    </div>
                  </motion.div>
                );
              })()
            ) : null}
            <div ref={bottomRef} className="h-px shrink-0" aria-hidden />
          </div>

          <div className="shrink-0 border-t border-border/60 bg-muted/20 p-3 sm:p-4 dark:bg-muted/10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 text-xs text-muted-foreground">
                {nextSpeaker ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Avatar size="sm" className="ring-2 ring-background">
                      {nextSpeaker.cover_image_url ? (
                        <AvatarImage src={nextSpeaker.cover_image_url} alt="" />
                      ) : null}
                      <AvatarFallback className="text-[9px]">
                        {initialsFromName(nextSpeaker.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">
                      <span className="font-medium text-foreground">{nextSpeaker.name}</span> speaks next
                    </span>
                  </span>
                ) : (
                  <span>Cast is empty</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant={autoplay ? "secondary" : "outline"}
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setAutoplay((v) => !v)}
                        disabled={!nextSpeaker}
                      >
                        {autoplay ? (
                          <Pause className="size-3.5" />
                        ) : (
                          <Play className="size-3.5" />
                        )}
                        {autoplay ? "Pause" : "Auto"}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      Auto-play the next {AUTOPLAY_MAX_TURNS} turns, then pause
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => void requestNextTurn()}
                  disabled={isPending || !nextSpeaker}
                >
                  {isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <StepForward className="size-3.5" />
                  )}
                  {isEmpty
                    ? `${nextSpeaker?.name ?? "Someone"} opens`
                    : "Next turn"}
                </Button>
              </div>
            </div>
            <Separator className="my-3" />
            <p className="text-center text-[10px] text-muted-foreground sm:text-left">
              Turns rotate in the order you picked the cast. You can pause any time.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
