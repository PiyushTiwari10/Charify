"use client";

import {
  CheckCircle2,
  CircleSlash,
  HeartHandshake,
  ScrollText,
  UserSquare,
  Wand2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useBuildChatStore } from "@/lib/build-chat/store";
import { CHARACTER_QUESTIONS, getNextQuestionId } from "@/lib/character/questions";
import { cn } from "@/lib/utils";

type LiveCharacterSheetProps = {
  slug: string;
};

function fieldPulsing(
  pulseTick: number,
  lastPulsed: string[],
  path: string,
): boolean {
  if (!lastPulsed.includes(path)) {
    return false;
  }
  return pulseTick > 0;
}

export function LiveCharacterSheet({ slug }: LiveCharacterSheetProps) {
  const data = useBuildChatStore((s) => s.data);
  const focusSection = useBuildChatStore((s) => s.focusSection);
  const pulseTick = useBuildChatStore((s) => s.pulseTick);
  const lastPulsedPaths = useBuildChatStore((s) => s.lastPulsedPaths);

  const nextQ = getNextQuestionId(data);
  const total = CHARACTER_QUESTIONS.length;
  const filled = CHARACTER_QUESTIONS.filter((q) => {
    const parts = q.fieldPath.split(".");
    let cur: unknown = data as unknown;
    for (const p of parts) {
      if (cur == null || typeof cur !== "object") {
        return false;
      }
      cur = (cur as Record<string, unknown>)[p];
    }
    if (cur === undefined || cur === null || cur === "") {
      return false;
    }
    if (Array.isArray(cur)) {
      return cur.length > 0;
    }
    if (typeof cur === "object") {
      return Object.keys(cur as object).length > 0;
    }
    return true;
  }).length;

  const progressPct = Math.round((filled / total) * 100);

  const sectionClass = (section: string) =>
    cn(
      "transition-all",
      focusSection === section &&
        "ring-2 ring-primary/50 ring-offset-2 ring-offset-background shadow-md",
    );

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Wand2 className="size-4 text-primary" />
              Live character sheet
            </CardTitle>
            <Badge variant="outline" className="font-mono text-[10px]">
              {slug}
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Watch fields fill in as you answer questions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Profile completion</span>
            <span className="font-medium tabular-nums">
              {filled} / {total}
            </span>
          </div>
          <Progress value={progressPct} />
          {nextQ ? (
            <p className="text-xs text-muted-foreground">
              Next empty step:{" "}
              <span className="font-medium text-foreground">
                {CHARACTER_QUESTIONS.find((q) => q.id === nextQ)?.label ?? nextQ}
              </span>
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-3.5" />
              All guided steps have values.
            </p>
          )}
        </CardContent>
      </Card>

      <Section
        icon={<UserSquare className="size-4" />}
        title="Identity"
        className={sectionClass("identity")}
      >
        <Row
          label="Name"
          value={data.identity.name}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "identity.name")}
        />
        <Row
          label="Archetype"
          value={data.identity.archetype}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "identity.archetype")}
          capitalize
        />
        <Row
          label="Species"
          value={data.identity.species}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "identity.species")}
        />
        <Row
          label="Pronouns"
          value={data.identity.pronouns}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "identity.pronouns")}
        />
        <Row
          label="Nicknames"
          value={
            data.identity.nicknames?.length
              ? data.identity.nicknames.join(", ")
              : ""
          }
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "identity.nicknames",
          )}
        />
      </Section>

      <Section
        icon={<Wand2 className="size-4" />}
        title="Personality"
        className={sectionClass("personality")}
      >
        <Row
          label="MBTI"
          value={data.personality.mbti}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "personality.mbti")}
        />
        <Row
          label="Core values"
          value={data.personality.core_values?.join(", ") || ""}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "personality.core_values",
          )}
        />
        <Row
          label="Flaws"
          value={data.personality.flaws?.join(", ") || ""}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "personality.flaws")}
        />
        <Row
          label="Fears"
          value={data.personality.fears?.join(", ") || ""}
          pulsing={fieldPulsing(pulseTick, lastPulsedPaths, "personality.fears")}
        />
        <Row
          label="Quirks"
          value={data.personality.quirks_mannerisms?.join(", ") || ""}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "personality.quirks_mannerisms",
          )}
        />
        <Row
          label="Humor"
          value={data.personality.sense_of_humor?.preset}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "personality.sense_of_humor.preset",
          )}
          capitalize
        />
      </Section>

      <Section
        icon={<HeartHandshake className="size-4" />}
        title="Voice"
        description="The single biggest signal — write a few real lines in their voice."
        className={sectionClass("voice")}
      >
        <Row
          label="Speaking style"
          value={data.voice.speaking_style}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "voice.speaking_style",
          )}
          capitalize
        />
        <Row
          label="Vocabulary"
          value={data.voice.vocabulary_level}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "voice.vocabulary_level",
          )}
          capitalize
        />
        <Row
          label="Accent"
          value={data.voice.accent_dialect}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "voice.accent_dialect",
          )}
        />
        <Row
          label="Catchphrases"
          value={data.voice.catchphrases?.join(" · ") || ""}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "voice.catchphrases",
          )}
        />

        {data.voice.sample_dialogue ? (
          <div
            className={cn(
              "mt-2 rounded-md border bg-muted/40 p-3 text-xs",
              fieldPulsing(
                pulseTick,
                lastPulsedPaths,
                "voice.sample_dialogue",
              ) && "animate-pulse",
            )}
          >
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Sample dialogue
            </p>
            <p className="whitespace-pre-wrap font-mono leading-relaxed">
              {data.voice.sample_dialogue}
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">
            No sample dialogue yet — add 2–4 lines for accurate mimicry.
          </p>
        )}
      </Section>

      <Section
        icon={<UserSquare className="size-4" />}
        title="Physical"
        className={sectionClass("physical")}
      >
        <Block label="Hair" value={JSON.stringify(data.physical.hair)} />
        <Block label="Eyes" value={JSON.stringify(data.physical.eyes)} />
      </Section>

      <Section
        icon={<ScrollText className="size-4" />}
        title="Backstory"
        className={sectionClass("backstory")}
      >
        <Row
          label="Occupation"
          value={data.backstory.occupation}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "backstory.occupation",
          )}
        />
        <Row
          label="Setting / era"
          value={data.backstory.setting_era}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "backstory.setting_era",
          )}
        />
        {data.backstory.origin ? (
          <div className="pt-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Origin
            </p>
            <p
              className={cn(
                "mt-0.5 whitespace-pre-wrap text-sm",
                fieldPulsing(pulseTick, lastPulsedPaths, "backstory.origin") &&
                  "animate-pulse",
              )}
            >
              {data.backstory.origin}
            </p>
          </div>
        ) : null}
        {data.backstory.key_life_events?.length ? (
          <div className="pt-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Key life events
            </p>
            <ul
              className={cn(
                "mt-1 list-disc space-y-0.5 pl-4 text-sm",
                fieldPulsing(
                  pulseTick,
                  lastPulsedPaths,
                  "backstory.key_life_events",
                ) && "animate-pulse",
              )}
            >
              {data.backstory.key_life_events.map((evt, i) => (
                <li key={`${i}-${evt}`}>{evt}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </Section>

      <Section
        icon={<HeartHandshake className="size-4" />}
        title="Relationships"
        className={sectionClass("relationships")}
      >
        <Row
          label="To the user"
          value={data.relationships.relationship_with_user}
          pulsing={fieldPulsing(
            pulseTick,
            lastPulsedPaths,
            "relationships.relationship_with_user",
          )}
          capitalize
        />
      </Section>
    </div>
  );
}

function Section({
  icon,
  title,
  description,
  className,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card size="sm" className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{icon}</span>
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className="text-[11px] leading-relaxed">
            {description}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-1.5 text-sm">{children}</CardContent>
    </Card>
  );
}

function Row({
  label,
  value,
  pulsing,
  capitalize,
}: {
  label: string;
  value?: string | number | null;
  pulsing?: boolean;
  capitalize?: boolean;
}) {
  const empty = value === undefined || value === null || value === "";
  return (
    <div className="flex items-baseline gap-2">
      <span className="w-24 shrink-0 text-xs text-muted-foreground">
        {label}
      </span>
      {empty ? (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground/70">
          <CircleSlash className="size-3" />
          <span className="italic">empty</span>
        </span>
      ) : (
        <span
          className={cn(
            "font-medium",
            capitalize && "capitalize",
            pulsing && "animate-pulse text-primary",
          )}
        >
          {String(value).replace(/-/g, " ")}
        </span>
      )}
    </div>
  );
}

function Block({ label, value }: { label: string; value: string }) {
  const empty = value === "{}" || value === "" || value === "null";
  return (
    <div className="flex items-baseline gap-2 text-xs">
      <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
      {empty ? (
        <span className="italic text-muted-foreground/70">empty</span>
      ) : (
        <span className="font-mono break-words">{value}</span>
      )}
    </div>
  );
}
