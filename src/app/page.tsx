import { auth } from "@clerk/nextjs/server";
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Construction,
  MessagesSquare,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";
import Link from "next/link";

import {
  BlobOrb,
  DotGrid,
  MicWaves,
  SceneTranscript,
  SparkleTrail,
  StepConnector,
  WaveDivider,
} from "@/components/decorations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Just a few questions",
    description:
      "We ask, you answer. Skip anything you don't feel like. No long forms.",
  },
  {
    icon: Bot,
    title: "A little buddy",
    description:
      "A small 3D friend sits next to you and reacts as you go. Makes it feel less like paperwork.",
  },
  {
    icon: MessagesSquare,
    title: "Talk to them",
    description:
      "Once they're done, chat with them. They sound like themselves. The story picks up next time you open it.",
  },
  {
    icon: Users,
    title: "Put them together",
    description:
      "Got more than one character? Pick two or three and watch them talk. You don't have to say a thing.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Start a character",
    body:
      "Give them a name. That's it. We take it from there.",
  },
  {
    n: "02",
    title: "Answer a few things",
    body:
      "Who they are, how they talk, where they come from. Skip what doesn't fit.",
  },
  {
    n: "03",
    title: "Talk to them",
    body:
      "Open the chat. They reply in their own voice. Come back tomorrow and you pick up where you left off.",
  },
];

/**
 * Build a CTA href that:
 *   • routes signed-in users straight to the protected page, and
 *   • bounces signed-out users through Clerk's sign-in flow, returning to
 *     the original page after auth.
 *
 * Without this, clicking a "go to /library" link while signed out would
 * trigger Clerk's middleware mid-RSC-fetch, producing a "Failed to fetch
 * RSC payload" console error and a slow full-page fallback navigation.
 */
function gatedHref(target: string, isSignedIn: boolean): string {
  if (isSignedIn) return target;
  return `/sign-in?redirect_url=${encodeURIComponent(target)}`;
}

export default async function Home() {
  const { userId } = await auth();
  const isSignedIn = Boolean(userId);
  const libraryHref = gatedHref("/library", isSignedIn);
  const scenesHref = gatedHref("/scenes", isSignedIn);

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      {/* Stronger hero-only accent layered on top of the site-wide bg.
       *  Kept very light in light mode so body copy stays crisp. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60vh] [background:radial-gradient(circle_at_top,color-mix(in_oklch,var(--primary)_3%,transparent)_0%,transparent_55%)] dark:[background:radial-gradient(circle_at_top,color-mix(in_oklch,var(--primary)_10%,transparent)_0%,transparent_55%)]"
        aria-hidden
      />

      {/* HERO */}
      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24">
        <Badge
          variant="outline"
          className="gap-1.5 border-foreground/15 px-3 py-1 text-xs font-medium tracking-wide uppercase"
        >
          <Sparkles className="size-3" />
          Build · Chat · Watch
        </Badge>

        <h1 className="mt-6 max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
          Make a character.
          <span className="bg-gradient-to-r from-primary to-foreground bg-clip-text text-transparent">
            {" "}Talk to them
          </span>
          .
        </h1>

        <p className="mt-5 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
          Answer a few easy questions. Get a character who sounds like
          themselves. Chat with them — or put two of them in a room and
          watch them talk.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="gap-1.5 group/button">
            <Link href={libraryHref} prefetch={false}>
              <Wand2 className="size-4" />
              Build your character
              <ArrowRight className="size-4 transition-transform group-hover/button:translate-x-0.5" />
            </Link>
          </Button>
          {!isSignedIn ? (
            <Button asChild size="lg" variant="ghost">
              <Link href="/sign-in" prefetch={false}>
                Sign in
              </Link>
            </Button>
          ) : null}
        </div>

        <SparkleTrail className="mt-10 h-8 w-40 opacity-80" aria-hidden />
      </section>

      {/* FEATURES */}
      <section className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title} size="sm" className="h-full">
              <CardHeader className="pb-2">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                  <Icon className="size-4" />
                </span>
                <CardTitle className="mt-3 text-base">{title}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {description}
                </CardDescription>
              </CardHeader>
              <CardContent className="hidden" />
            </Card>
          ))}
        </div>
      </section>

      <WaveDivider className="-mb-px h-10 w-full" aria-hidden />

      {/* HOW IT WORKS */}
      <section className="relative bg-muted/30 py-20">
        <DotGrid
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-0 h-[60%] w-full opacity-70"
          aria-hidden
        />
        <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6">
          <div className="flex flex-col items-center text-center">
            <Badge variant="secondary" className="gap-1.5 px-3 py-1">
              <Sparkles className="size-3" />
              How it works
            </Badge>
            <h2 className="mt-4 max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Three small steps. That&apos;s the whole thing.
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
              No long forms. No blank page. We ask, you answer, and your
              character shows up at the end.
            </p>
          </div>

          <div className="mt-12 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
            {STEPS.map((s, i) => (
              <div key={s.n} className="contents">
                <Card className="relative h-full overflow-hidden">
                  <span
                    className="pointer-events-none absolute right-3 top-2 text-5xl font-bold leading-none tracking-tight text-primary/15 dark:text-primary/20"
                    aria-hidden
                  >
                    {s.n}
                  </span>
                  <CardHeader>
                    <Badge variant="outline" className="w-fit font-mono text-[10px]">
                      Step {i + 1}
                    </Badge>
                    <CardTitle className="mt-2 text-lg">{s.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {s.body}
                    </CardDescription>
                  </CardHeader>
                </Card>
                {i < STEPS.length - 1 ? (
                  <StepConnector
                    className="hidden h-10 w-20 self-center sm:block"
                    aria-hidden
                  />
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <Button asChild size="lg" className="gap-1.5 group/button">
              <Link href={libraryHref} prefetch={false}>
                <Wand2 className="size-4" />
                Start building
                <ArrowRight className="size-4 transition-transform group-hover/button:translate-x-0.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <WaveDivider className="-mt-px h-10 w-full" flip aria-hidden />

      {/* SCENES — multi-character improv */}
      <section className="relative py-20">
        <BlobOrb
          className="pointer-events-none absolute -right-32 top-8 -z-10 size-96 text-primary/30 opacity-60"
          aria-hidden
        />
        <BlobOrb
          className="pointer-events-none absolute -left-24 bottom-0 -z-10 size-72 text-foreground/25 opacity-50"
          aria-hidden
        />

        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
            <div className="flex items-center justify-center lg:order-1">
              <div className="relative">
                <div className="absolute inset-0 -z-10 rounded-3xl bg-gradient-to-br from-primary/15 to-transparent blur-2xl" />
                <div className="relative aspect-square w-72 max-w-full overflow-hidden rounded-3xl border bg-card/60 p-4 shadow-sm backdrop-blur sm:w-80">
                  <DotGrid
                    className="pointer-events-none absolute inset-0 -z-10 opacity-50"
                    aria-hidden
                  />
                  <SceneTranscript className="size-full" aria-hidden />
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border bg-background/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground backdrop-blur">
                    scene · 3 characters · live
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:order-2">
              <Badge variant="success" className="gap-1.5 px-3 py-1">
                <Sparkles className="size-3" />
                New
              </Badge>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                Put them in a
                <span className="bg-gradient-to-r from-primary to-foreground bg-clip-text text-transparent">
                  {" "}room together
                </span>
                .
              </h2>
              <p className="mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
                Pick two or three of your characters. One of them starts.
                They take turns. You just watch.
              </p>

              <ol className="mt-6 space-y-3">
                {[
                  {
                    n: "01",
                    title: "Pick who's in it",
                    body:
                      "Two or three of your characters. Choose who speaks first.",
                  },
                  {
                    n: "02",
                    title: "Set the scene (or skip it)",
                    body:
                      "One line is enough — \"stuck in an elevator\", \"old friends bumping into each other\". Skip it and they'll figure it out.",
                  },
                  {
                    n: "03",
                    title: "Watch them go",
                    body:
                      "Go one line at a time, or hit Auto and let them run.",
                  },
                ].map((s) => (
                  <li key={s.n} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-[11px] font-semibold text-primary ring-1 ring-primary/15">
                      {s.n}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-snug text-foreground">
                        {s.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {s.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-7 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
                <Button asChild size="lg" className="gap-1.5 group/button">
                  <Link href={scenesHref} prefetch={false}>
                    <Users className="size-4" />
                    Open Scenes
                    <ArrowRight className="size-4 transition-transform group-hover/button:translate-x-0.5" />
                  </Link>
                </Button>
                <span className="text-xs text-muted-foreground">
                  You need at least two characters first.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VOICE COMING SOON */}
      <section className="relative py-20">
        <BlobOrb
          className="pointer-events-none absolute -left-32 top-10 -z-10 size-96 text-primary/30 opacity-60"
          aria-hidden
        />
        <BlobOrb
          className="pointer-events-none absolute -right-24 bottom-0 -z-10 size-80 text-foreground/30 opacity-50"
          aria-hidden
        />

        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
            <div className="order-2 lg:order-1">
              <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                <Construction className="size-3" />
                Coming soon
              </Badge>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                Soon you&apos;ll hear them too.
              </h2>
              <p className="mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
                We&apos;re adding voice. Upload a short clip and your character
                will speak with that voice — not some generic one. You&apos;ll
                be able to just call them and talk.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm">
                {[
                  "Upload or record a short clip (under a minute).",
                  "Pick the voice you want — yours, theirs, anyone's.",
                  "Open a call and just talk. They talk back.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 text-primary/70" />
                    <span className="text-muted-foreground">{line}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col items-start gap-2 text-xs sm:flex-row sm:items-center sm:gap-3">
                <Badge variant="warning" className="gap-1.5">
                  <Construction className="size-3" />
                  Still working on it
                </Badge>
                <span className="text-muted-foreground">
                  We&apos;ll let you know when it&apos;s ready.
                </span>
              </div>
            </div>

            <div className="order-1 flex items-center justify-center lg:order-2">
              <div className="relative">
                <div className="absolute inset-0 -z-10 rounded-3xl bg-gradient-to-br from-primary/15 to-transparent blur-2xl" />
                <div className="relative aspect-square w-72 max-w-full overflow-hidden rounded-3xl border bg-card/60 p-4 shadow-sm backdrop-blur sm:w-80">
                  <DotGrid
                    className="pointer-events-none absolute inset-0 -z-10 opacity-50"
                    aria-hidden
                  />
                  <MicWaves className="size-full" aria-hidden />
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border bg-background/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground backdrop-blur">
                    voice · coming soon
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative border-t bg-muted/20">
        <WaveDivider className="absolute inset-x-0 -top-px h-6 w-full opacity-50" aria-hidden />
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex size-5 items-center justify-center rounded-md bg-gradient-to-br from-primary to-primary/60 text-primary-foreground">
              <Sparkles className="size-3" />
            </span>
            Charify
          </span>
          <span className="inline-flex items-center gap-3">
            <Link
              href={libraryHref}
              prefetch={false}
              className="hover:text-foreground"
            >
              Library
            </Link>
            {!isSignedIn ? (
              <Link
                href="/sign-in"
                prefetch={false}
                className="hover:text-foreground"
              >
                Sign in
              </Link>
            ) : null}
          </span>
        </div>
      </footer>
    </main>
  );
}
