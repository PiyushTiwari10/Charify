import { SignUp } from "@clerk/nextjs";
import { Sparkles } from "lucide-react";
import Link from "next/link";

export default function SignUpPage() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-12 sm:py-16">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight transition-opacity hover:opacity-80"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm ring-1 ring-foreground/10">
            <Sparkles className="size-3.5" aria-hidden />
          </span>
          Charify
        </Link>
        <p className="max-w-sm text-sm text-muted-foreground">
          Create an account to start shaping characters with voice, story, and
          structure.
        </p>
      </div>
      <SignUp
        routing="path"
        path="/sign-up"
        appearance={{
          elements: {
            card: "shadow-xl ring-1 ring-foreground/10 rounded-xl",
          },
        }}
      />
    </main>
  );
}
