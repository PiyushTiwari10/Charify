"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Loader2,
  Pencil,
  SendHorizontal,
  Sparkles,
  Square,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import type { CharacterRow } from "@/app/_actions/character";
import { saveChatSessionMessages } from "@/app/_actions/chat-session";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type CharacterPlayClientProps = {
  character: CharacterRow;
  initialMessages?: UIMessage[];
};

function collectMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function TypingIndicator({
  label,
  portrait,
}: {
  label: string;
  portrait?: string | null;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-end gap-2.5"
    >
      <Avatar size="sm" className="ring-2 ring-primary/15">
        {portrait ? <AvatarImage src={portrait} alt="" /> : null}
        <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
          {initialsFromName(label)}
        </AvatarFallback>
      </Avatar>
      <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border/60 bg-muted/40 px-4 py-3 shadow-sm dark:bg-muted/25">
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
        <span className="sr-only">{label} is typing</span>
      </div>
    </motion.div>
  );
}

export function CharacterPlayClient({
  character,
  initialMessages,
}: CharacterPlayClientProps) {
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/character-chat",
        prepareSendMessagesRequest: ({
          messages,
          id,
          trigger,
          messageId,
          body: mergedBody,
        }) => ({
          body: {
            ...(mergedBody ?? {}),
            messages,
            id,
            trigger,
            messageId,
            characterId: character.id,
          },
        }),
      }),
    [character.id],
  );

  const { messages, sendMessage, status, stop } = useChat({
    id: `play-${character.id}`,
    transport,
    messages: initialMessages,
    onFinish: ({ messages: finalMessages, isAbort, isError }) => {
      if (isAbort || isError) return;
      void saveChatSessionMessages(
        character.id,
        finalMessages as unknown[],
      ).catch((err) => {
        console.error("Failed to persist chat session", err);
      });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      if (
        lower.includes("quota") ||
        lower.includes("rate") ||
        lower.includes("429") ||
        lower.includes("resource_exhausted") ||
        lower.includes("exceeded your current")
      ) {
        toast.error(
          "Gemini quota or rate limit hit. Check usage at aistudio.google.com, or set GEMINI_MODEL to a smaller model (e.g. gemini-2.5-flash-lite).",
          { duration: 9000 },
        );
      } else if (
        lower.includes("does not have permission") ||
        lower.includes("no credits") ||
        lower.includes("403") ||
        lower.includes("permission_denied")
      ) {
        toast.error(
          "Gemini denied access. Make sure the Generative Language API is enabled for your project and the key has access to the chosen model.",
          { duration: 10000 },
        );
      } else if (
        lower.includes("api key not valid") ||
        lower.includes("invalid api key") ||
        lower.includes("invalid argument") ||
        (lower.includes("400") &&
          (lower.includes("api key") || lower.includes("google")))
      ) {
        toast.error(
          "Gemini rejected the API key. Use a key from aistudio.google.com/app/apikey in GEMINI_API_KEY, restart pnpm dev, and avoid pasting quotes or extra spaces.",
          { duration: 10000 },
        );
      } else if (
        lower.includes("high demand") ||
        lower.includes("503") ||
        lower.includes("unavailable") ||
        lower.includes("maxretries")
      ) {
        toast.error(
          "The model is temporarily unavailable. Wait and retry, or change GEMINI_MODEL in .env.local.",
          { duration: 8000 },
        );
      } else if (
        lower.includes("gemini_api_key") ||
        lower.includes("google_generative_ai_api_key") ||
        lower.includes("missing gemini")
      ) {
        toast.error(
          "Add GEMINI_API_KEY to .env.local (see https://aistudio.google.com/app/apikey).",
          { duration: 8000 },
        );
      } else {
        toast.error(msg.length > 180 ? `${msg.slice(0, 180)}…` : msg);
      }
    },
  });

  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";
  const bottomRef = useRef<HTMLDivElement>(null);

  const name = character.data.identity.name?.trim() || "Unnamed character";
  const archetype = character.data.identity.archetype;
  const speakingStyle = character.data.voice.speaking_style;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  function sendFromInput() {
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    void sendMessage({ text: trimmed });
    setInput("");
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendFromInput();
  }

  const portrait = character.cover_image_url ?? undefined;

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] flex-1 flex-col bg-gradient-to-b from-background via-muted/15 to-background">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-4 pt-4 sm:px-4 sm:pb-6 sm:pt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1.5" asChild>
                    <Link href="/library">
                      <ArrowLeft className="size-3.5" />
                      Library
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Back to your library</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5"
                    asChild
                  >
                    <Link href={`/build/${character.id}/chat`}>
                      <Pencil className="size-3.5" />
                      Edit
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Refine this character&apos;s sheet</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="flex items-center gap-2">
            {busy ? (
              <Badge variant="warning" className="gap-1">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-amber-500" />
                </span>
                {status === "submitted" ? "Thinking" : "Streaming"}
              </Badge>
            ) : null}
            {busy ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => stop()}
              >
                <Square className="size-3.5" />
                Stop
              </Button>
            ) : null}
          </div>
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
              <Avatar size="lg" className="ring-2 ring-background shadow-md">
                <AvatarImage src={portrait} alt="" />
                <AvatarFallback className="bg-primary/15 text-sm font-semibold text-primary">
                  {initialsFromName(name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
                  {name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {archetype ? (
                    <Badge variant="secondary" className="capitalize">
                      {archetype.replace(/-/g, " ")}
                    </Badge>
                  ) : null}
                  {speakingStyle ? (
                    <Badge variant="muted" className="capitalize">
                      {speakingStyle} voice
                    </Badge>
                  ) : null}
                  {!archetype && !speakingStyle ? (
                    <span className="text-xs text-muted-foreground">
                      In-character roleplay
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
                <Sparkles className="size-5" aria-hidden />
              </div>
            </div>
          </header>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5">
            {messages.length === 0 ? (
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
                  Start a scene with {name}
                </p>
                <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                  They reply in first person using your saved profile. Try a
                  greeting, a situation, or a question.
                </p>
              </motion.div>
            ) : null}

            <AnimatePresence initial={false} mode="popLayout">
              {messages.map((message) => {
                const text = collectMessageText(message);
                const isUser = message.role === "user";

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
                      isUser ? "flex-row-reverse" : "flex-row",
                    )}
                  >
                    <Avatar
                      size="sm"
                      className={cn(
                        "mt-0.5 ring-2 ring-background shadow-sm",
                        isUser ? "ring-primary/20" : "ring-primary/15",
                      )}
                    >
                      {!isUser && portrait ? (
                        <AvatarImage src={portrait} alt="" />
                      ) : null}
                      <AvatarFallback
                        className={cn(
                          "text-[10px] font-medium",
                          isUser
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {isUser ? (
                          <UserRound className="size-3.5" />
                        ) : (
                          initialsFromName(name)
                        )}
                      </AvatarFallback>
                    </Avatar>

                    <div
                      className={cn(
                        "flex max-w-[min(85%,28rem)] flex-col gap-1",
                        isUser ? "items-end" : "items-start",
                      )}
                    >
                      <span className="px-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {isUser ? "You" : name}
                      </span>
                      <div
                        className={cn(
                          "relative rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm sm:px-4 sm:py-3 sm:text-[15px]",
                          isUser
                            ? "rounded-br-md bg-primary text-primary-foreground"
                            : "rounded-bl-md border border-border/50 bg-muted/55 text-foreground dark:bg-muted/35",
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{text}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {status === "submitted" ? (
              <TypingIndicator label={name} portrait={portrait} />
            ) : null}
            <div ref={bottomRef} className="h-px shrink-0" aria-hidden />
          </div>

          <form
            onSubmit={onSubmit}
            className="shrink-0 border-t border-border/60 bg-muted/20 p-3 sm:p-4 dark:bg-muted/10"
          >
            <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-background p-1.5 shadow-inner dark:border-border/50 dark:bg-background/80 sm:flex-row sm:items-end">
              <Textarea
                value={input}
                onChange={(ev) => setInput(ev.target.value)}
                placeholder={`Message ${name}…`}
                rows={2}
                disabled={busy}
                className="min-h-[4.5rem] flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 sm:min-h-[3.25rem]"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendFromInput();
                  }
                }}
              />
              <div className="flex shrink-0 justify-end gap-2 sm:flex-col sm:pb-0.5">
                <Button
                  type="submit"
                  size="icon"
                  disabled={busy || !input.trim()}
                  className="size-10 rounded-xl sm:size-11"
                  aria-label="Send message"
                >
                  {busy ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : (
                    <SendHorizontal className="size-5" />
                  )}
                </Button>
              </div>
            </div>
            <p className="mt-2 px-1 text-center text-[10px] text-muted-foreground sm:text-left">
              Enter to send · Shift+Enter for a new line
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
