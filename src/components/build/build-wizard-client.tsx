"use client";

import {
  ArrowLeft,
  CheckCircle2,
  MessagesSquare,
  SkipForward,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  updateCharacter,
  type CharacterRow,
} from "@/app/_actions/character";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CHARACTER_QUESTIONS,
  getNextQuestionId,
  type CharacterQuestion,
} from "@/lib/character/questions";
import {
  archetypeValues,
  mbtiValues,
  relationshipWithUserValues,
  senseOfHumorValues,
  speakingStyleValues,
  vocabularyLevelValues,
} from "@/lib/character/schema";
import type { PartialCharacterData } from "@/lib/character/schema";
import { buildPatchForQuestion } from "@/lib/character/wizard-answers";
import { useBuildChatStore } from "@/lib/build-chat/store";

import { CharacterMascot } from "./character-mascot";
import { LiveCharacterSheet } from "./live-character-sheet";

type BuildWizardClientProps = {
  character: CharacterRow;
};

type EnumOption = { value: string; label: string };

const ENUM_OPTIONS_BY_FIELD: Record<string, EnumOption[]> = {
  "identity.archetype": archetypeValues.map((v) => ({ value: v, label: v })),
  "voice.speaking_style": speakingStyleValues.map((v) => ({ value: v, label: v })),
  "voice.vocabulary_level": vocabularyLevelValues.map((v) => ({
    value: v,
    label: v,
  })),
  "personality.mbti": mbtiValues.map((v) => ({ value: v, label: v })),
  "personality.sense_of_humor.preset": senseOfHumorValues.map((v) => ({
    value: v,
    label: v,
  })),
  "relationships.relationship_with_user": relationshipWithUserValues.map((v) => ({
    value: v,
    label: v,
  })),
};

const ENUM_PLACEHOLDERS: Record<string, string> = {
  "identity.archetype": "Choose an archetype",
  "voice.speaking_style": "How do they speak?",
  "voice.vocabulary_level": "Word-choice level",
  "personality.mbti": "Pick a type",
  "personality.sense_of_humor.preset": "Pick a humor style",
  "relationships.relationship_with_user": "Their relationship to the user",
};

type WizardQuestionFormProps = {
  q: CharacterQuestion;
  pending: boolean;
  onPersist: (patch: PartialCharacterData, fieldPathForPulse: string) => void;
};

function WizardQuestionForm({ q, pending, onPersist }: WizardQuestionFormProps) {
  const [textValue, setTextValue] = useState("");
  const [enumValue, setEnumValue] = useState("");

  const enumOptions = ENUM_OPTIONS_BY_FIELD[q.fieldPath];
  const isSelect = q.input === "select" && Boolean(enumOptions);
  const isMultiText = q.input === "multi_text";
  const isTextarea = q.input === "textarea";

  function submitTextOrTextarea() {
    if (isSelect) return;
    const patch = buildPatchForQuestion(q, textValue);
    if (!patch) {
      if (q.fieldPath === "identity.age") {
        toast.error(
          "Enter a positive number for age, or a word like \u201cageless\u201d.",
        );
        return;
      }
      toast.error("Enter a valid answer.");
      return;
    }
    onPersist(patch, q.fieldPath);
    setTextValue("");
  }

  function submitEnum() {
    const patch = buildPatchForQuestion(q, enumValue);
    if (!patch) {
      toast.error("Choose an option.");
      return;
    }
    onPersist(patch, q.fieldPath);
    setEnumValue("");
  }

  if (isSelect && enumOptions) {
    return (
      <div className="flex flex-col gap-3">
        <Select value={enumValue} onValueChange={setEnumValue}>
          <SelectTrigger className="w-full max-w-md">
            <SelectValue
              placeholder={ENUM_PLACEHOLDERS[q.fieldPath] ?? "Choose one"}
            />
          </SelectTrigger>
          <SelectContent>
            {enumOptions.map((o) => (
              <SelectItem key={o.value} value={o.value} className="capitalize">
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          onClick={submitEnum}
          disabled={pending || !enumValue}
        >
          Save and continue
        </Button>
      </div>
    );
  }

  if (isTextarea || isMultiText) {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submitTextOrTextarea();
        }}
      >
        <Textarea
          value={textValue}
          onChange={(e) => setTextValue(e.target.value)}
          rows={isMultiText ? 3 : 5}
          disabled={pending}
          className="resize-none"
          placeholder={
            isMultiText ? "Comma- or newline-separated…" : undefined
          }
        />
        <Button type="submit" disabled={pending || !textValue.trim()}>
          Save and continue
        </Button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submitTextOrTextarea();
      }}
    >
      <Input
        value={textValue}
        onChange={(e) => setTextValue(e.target.value)}
        disabled={pending}
        placeholder={
          q.fieldPath === "identity.age"
            ? "e.g. 28 or \"ageless\""
            : undefined
        }
      />
      <Button type="submit" disabled={pending || !textValue.trim()}>
        Save and continue
      </Button>
    </form>
  );
}

export function BuildWizardClient({ character }: BuildWizardClientProps) {
  const router = useRouter();
  const hydrate = useBuildChatStore((s) => s.hydrate);
  const data = useBuildChatStore((s) => s.data);
  const applyPatch = useBuildChatStore((s) => s.applyPatch);
  const setFocusSection = useBuildChatStore((s) => s.setFocusSection);
  const pulsePaths = useBuildChatStore((s) => s.pulsePaths);
  const skippedQuestionIds = useBuildChatStore((s) => s.skippedQuestionIds);
  const skipQuestion = useBuildChatStore((s) => s.skipQuestion);

  useEffect(() => {
    hydrate(character.data);
  }, [character.id, character.updated_at, character.data, hydrate]);

  const nextId = useMemo(
    () => getNextQuestionId(data, skippedQuestionIds),
    [data, skippedQuestionIds],
  );
  const q = nextId
    ? CHARACTER_QUESTIONS.find((x) => x.id === nextId) ?? null
    : null;

  useEffect(() => {
    if (!nextId) {
      return;
    }
    const step = CHARACTER_QUESTIONS.find((x) => x.id === nextId);
    if (step) {
      setFocusSection(step.section);
    }
  }, [nextId, setFocusSection]);

  const [pending, startTransition] = useTransition();

  const persistPatch = useCallback(
    (patch: PartialCharacterData, fieldPathForPulse: string) => {
      startTransition(async () => {
        try {
          await updateCharacter(character.id, patch);
          applyPatch(patch);
          pulsePaths([fieldPathForPulse]);
          router.refresh();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Could not save");
        }
      });
    },
    [applyPatch, character.id, pulsePaths, router],
  );

  const name = data.identity.name?.trim() || "Untitled character";
  const stepIndex = q ? CHARACTER_QUESTIONS.findIndex((x) => x.id === q.id) : -1;
  const totalSteps = CHARACTER_QUESTIONS.length;
  const progressPct = q
    ? Math.round((stepIndex / totalSteps) * 100)
    : 100;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Button variant="ghost" size="sm" asChild className="-ml-1.5 gap-1.5 text-muted-foreground hover:text-foreground">
            <Link href="/library">
              <ArrowLeft className="size-3.5" />
              Library
            </Link>
          </Button>
          <h1 className="mt-2 truncate text-2xl font-semibold tracking-tight sm:text-3xl">
            {name}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Answer each guided question. Your profile saves as you go — skip any
            step you don&apos;t want to fill.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="default" size="sm" className="gap-1.5">
            <Link href={`/build/${character.id}/play`}>
              <MessagesSquare className="size-3.5" />
              Chat with character
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
        <Card className="flex flex-col">
          <CardHeader className="border-b pb-4">
            {q ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline" className="gap-1.5 font-mono">
                    Step {stepIndex + 1} / {totalSteps}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {progressPct}% complete
                  </span>
                </div>
                <Progress value={progressPct} className="mt-1" />
                <CardTitle className="mt-3 text-lg leading-tight">
                  {q.label}
                </CardTitle>
                {q.helper ? (
                  <CardDescription className="text-sm leading-relaxed">
                    {q.helper}
                  </CardDescription>
                ) : null}
              </>
            ) : (
              <>
                <Badge variant="success" className="gap-1.5 w-fit">
                  <CheckCircle2 className="size-3" />
                  All steps complete
                </Badge>
                <CardTitle className="mt-2 text-lg">
                  Ready to roleplay
                </CardTitle>
                <CardDescription>
                  This character has answers (or skips) for every guided step.
                  Keep refining details in the sheet, or jump into chat.
                </CardDescription>
              </>
            )}
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4 pt-5">
            {!q ? (
              <div className="flex flex-wrap gap-2">
                <Button asChild className="gap-1.5">
                  <Link href={`/build/${character.id}/play`}>
                    <MessagesSquare className="size-4" />
                    Chat with character
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/library">Back to library</Link>
                </Button>
              </div>
            ) : (
              <>
                <WizardQuestionForm
                  key={q.id}
                  q={q}
                  pending={pending}
                  onPersist={persistPatch}
                />
                <div className="mt-auto flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-muted-foreground"
                    disabled={pending}
                    onClick={() => skipQuestion(q.id)}
                  >
                    <SkipForward className="size-3.5" />
                    Skip this step
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <CharacterMascot />
        </div>

        <div>
          <LiveCharacterSheet slug={character.slug} />
        </div>
      </div>
    </main>
  );
}
