"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Heart,
  Loader2,
  MapPin,
  MessagesSquare,
  Mic,
  PencilLine,
  Plus,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  createCharacter,
  createCharacterFromPrompt,
} from "@/app/_actions/character";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { VoiceDictation } from "@/components/library/voice-dictation";
import { cn } from "@/lib/utils";

type Mode = "pick" | "questions" | "prompt" | "voice";

type NewCharacterDialogProps = {
  triggerLabel?: string;
  triggerVariant?: "default" | "secondary" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
  className?: string;
};

const PROMPT_EXAMPLES = [
  "A retired pirate captain who runs a tea shop in a sleepy port town. Gruff but secretly soft. Lost an eye in a storm she refuses to talk about.",
  "Lena, 17, goth witch who works at a vinyl store. Speaks in song lyrics. Best friend is a ghost that only she can see.",
  "An ancient stone golem awakened in a museum at night. Polite, confused, fascinated by escalators. Voice like distant thunder.",
];

const PROMPT_MIN = 8;
const PROMPT_MAX = 4000;

/**
 * Items the LLM extraction can pick up from a free-form description.
 * Mirrors the sections the guided wizard walks users through, so the
 * "Write it out" / "Say it out loud" flows produce the same depth of
 * profile as the question-by-question flow when users follow this list.
 *
 * Phrased loosely on purpose — users should feel free to skip what
 * doesn't fit. Extraction already handles missing fields.
 */
const DESCRIPTION_CHECKLIST: Array<{
  icon: typeof User;
  label: string;
  hint: string;
}> = [
  {
    icon: User,
    label: "Who they are",
    hint:
      "Name, what kind of person they are (hero, mentor, rebel, trickster…), age, pronouns, species.",
  },
  {
    icon: Heart,
    label: "How they feel",
    hint:
      "Core values, flaws, fears, desires, quirky habits, sense of humor.",
  },
  {
    icon: MessagesSquare,
    label: "How they sound",
    hint:
      "Speaking style (formal, blunt, poetic…), accent, favourite phrases, even a sample line they'd say.",
  },
  {
    icon: Sparkles,
    label: "What they look like",
    hint:
      "Hair, eyes, skin, build, what they wear, accessories. This also shapes their 3D avatar.",
  },
  {
    icon: MapPin,
    label: "Where they come from",
    hint:
      "Occupation, setting or era, origin, a couple of key life events.",
  },
  {
    icon: Users,
    label: "What they are to you",
    hint:
      "Friend, mentor, partner, rival, sibling, stranger — sets the tone of every chat.",
  },
];

function DescriptionChecklist() {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
      <div className="mb-2 flex items-center gap-1.5">
        <Sparkles className="size-3 text-primary" />
        <p className="text-[11px] font-medium uppercase tracking-wider text-foreground">
          What to mention
        </p>
        <span className="text-[10px] text-muted-foreground">
          · skip what doesn&apos;t fit
        </span>
      </div>
      <ul className="space-y-1.5">
        {DESCRIPTION_CHECKLIST.map(({ icon: Icon, label, hint }) => (
          <li key={label} className="flex items-start gap-2">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon className="size-3" />
            </span>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">{label}</span>
              <span className="mx-1 text-muted-foreground/60">·</span>
              {hint}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function isRedirectError(err: unknown): boolean {
  return (
    !!err &&
    typeof err === "object" &&
    "digest" in err &&
    typeof (err as { digest?: unknown }).digest === "string" &&
    (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export function NewCharacterDialog({
  triggerLabel = "New character",
  triggerVariant = "default",
  size = "sm",
  className,
}: NewCharacterDialogProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("pick");
  const [prompt, setPrompt] = useState("");
  const [examplePicked, setExamplePicked] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setMode("pick");
    setPrompt("");
    setExamplePicked(null);
  }

  function handleClose(next: boolean) {
    if (isPending) return;
    setOpen(next);
    if (!next) {
      // Defer reset so the closing animation isn't jarring.
      window.setTimeout(reset, 150);
    }
  }

  function handleQuestionsFlow() {
    startTransition(async () => {
      try {
        await createCharacter();
      } catch (err) {
        if (isRedirectError(err)) return;
        const msg = err instanceof Error ? err.message : "Could not start";
        toast.error(msg);
      }
    });
  }

  function handlePromptSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (text.length < PROMPT_MIN) {
      toast.error("Tell us a little more about them first.");
      return;
    }
    startTransition(async () => {
      try {
        await createCharacterFromPrompt(text);
      } catch (err) {
        if (isRedirectError(err)) return;
        const msg = err instanceof Error ? err.message : "Could not create";
        toast.error(msg);
      }
    });
  }

  async function handleVoiceSubmit(transcript: string) {
    const text = transcript.trim();
    if (text.length < PROMPT_MIN) {
      toast.error("Say or type a little more first.");
      throw new Error("Too short");
    }
    try {
      await createCharacterFromPrompt(text);
    } catch (err) {
      if (isRedirectError(err)) return;
      const msg = err instanceof Error ? err.message : "Could not use that";
      toast.error(msg);
      throw err;
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size={size}
          variant={triggerVariant}
          className={cn("gap-1.5", className)}
        >
          <Plus className="size-3.5" />
          {triggerLabel}
        </Button>
      </DialogTrigger>

      <DialogContent
        showCloseButton={!isPending}
        className="max-h-[90vh] overflow-hidden p-0 sm:max-w-xl"
      >
        <div className="flex max-h-[90vh] flex-col">
          <DialogHeader className="border-b p-6 pb-4">
            {mode !== "pick" ? (
              <div className="mb-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-ml-2 h-7 gap-1.5 px-2 text-muted-foreground"
                  onClick={() => setMode("pick")}
                  disabled={isPending}
                >
                  <ArrowLeft className="size-3.5" />
                  Pick another way
                </Button>
              </div>
            ) : null}
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="size-4 text-primary" />
              {mode === "pick"
                ? "Make a character"
                : mode === "questions"
                  ? "Answer a few questions"
                  : mode === "prompt"
                    ? "Describe them in writing"
                    : "Describe them out loud"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {mode === "pick"
                ? "Three ways to start. Pick whichever feels easier."
                : mode === "questions"
                  ? "We'll walk you through it, one question at a time."
                  : mode === "prompt"
                    ? "Write a few sentences. We'll turn it into a character."
                    : "Tap the mic and talk. We'll type it out — you can fix anything before submitting."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {mode === "pick" ? (
              <ModePicker
                onPick={(next) => setMode(next)}
                onQuestions={handleQuestionsFlow}
                isPending={isPending}
              />
            ) : null}

            {mode === "prompt" ? (
              <form onSubmit={handlePromptSubmit} className="space-y-4">
                <DescriptionChecklist />
                <div className="space-y-2">
                  <Textarea
                    value={prompt}
                    onChange={(e) => {
                      setPrompt(e.target.value.slice(0, PROMPT_MAX));
                      setExamplePicked(null);
                    }}
                    rows={7}
                    placeholder="A retired pirate captain who runs a tea shop in a sleepy port town. Gruff but secretly soft…"
                    autoFocus
                    disabled={isPending}
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                    <span>min {PROMPT_MIN}</span>
                    <span>
                      {prompt.length}/{PROMPT_MAX}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Or try one of these
                  </p>
                  <div className="grid gap-2">
                    {PROMPT_EXAMPLES.map((ex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setPrompt(ex);
                          setExamplePicked(i);
                        }}
                        disabled={isPending}
                        className={cn(
                          "rounded-lg border p-3 text-left text-xs leading-relaxed transition-colors",
                          examplePicked === i
                            ? "border-primary/60 bg-primary/5"
                            : "border-border/60 hover:border-foreground/25 hover:bg-muted/40",
                        )}
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMode("pick")}
                    disabled={isPending}
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPending || prompt.trim().length < PROMPT_MIN}
                    className="gap-1.5"
                  >
                    {isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    {isPending ? "Reading…" : "Make the character"}
                  </Button>
                </div>
              </form>
            ) : null}

            {mode === "voice" ? (
              <div className="space-y-5">
                <DescriptionChecklist />
                <VoiceDictation
                  onSubmit={handleVoiceSubmit}
                  disabled={isPending}
                />
                <p className="text-center text-[10px] text-muted-foreground">
                  We&apos;ll show what we heard — fix anything that came out
                  wrong before submitting.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ModePicker({
  onPick,
  onQuestions,
  isPending,
}: {
  onPick: (mode: "prompt" | "voice") => void;
  onQuestions: () => void;
  isPending: boolean;
}) {
  const options = [
    {
      id: "questions" as const,
      icon: BookOpen,
      title: "Answer a few questions",
      body: "The easy way in. We ask, you answer. Skip anything that doesn't fit.",
      badge: "Original",
      onClick: onQuestions,
    },
    {
      id: "prompt" as const,
      icon: PencilLine,
      title: "Write it out",
      body: "Already have them in your head? Type a few sentences. We'll build the profile from that.",
      badge: "Fastest",
      onClick: () => onPick("prompt"),
    },
    {
      id: "voice" as const,
      icon: Mic,
      title: "Say it out loud",
      body: "Hit record and just talk. We'll listen, write it down, and turn it into a character.",
      badge: "New",
      onClick: () => onPick("voice"),
    },
  ];

  return (
    <ul className="grid gap-2.5">
      {options.map((opt) => {
        const Icon = opt.icon;
        return (
          <li key={opt.id}>
            <button
              type="button"
              onClick={opt.onClick}
              disabled={isPending}
              className={cn(
                "group/option flex w-full items-start gap-3 rounded-xl border border-border/70 p-4 text-left transition-all",
                "hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:border-border/70 disabled:hover:bg-transparent disabled:hover:shadow-none",
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-colors group-hover/option:bg-primary/15">
                {opt.id === "questions" && isPending ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Icon className="size-5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium leading-snug text-foreground">
                    {opt.title}
                  </p>
                  <Badge variant="muted" className="text-[9px]">
                    {opt.badge}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {opt.body}
                </p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover/option:translate-x-0.5 group-hover/option:text-foreground" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
