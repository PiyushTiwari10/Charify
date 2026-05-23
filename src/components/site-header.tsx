import Link from "next/link";

import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Library, Sparkles, Users } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export async function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-md supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2 transition-opacity hover:opacity-90"
          >
            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm ring-1 ring-foreground/10">
              <Sparkles className="size-3.5" aria-hidden />
            </span>
            <span className="text-base font-semibold tracking-tight">
              Charify
            </span>
          </Link>
          <Show when="signed-in">
            <Separator
              orientation="vertical"
              className="hidden h-5 sm:block"
            />
            <nav className="hidden items-center gap-1 sm:flex">
              <Button asChild variant="ghost" size="sm" className="gap-1.5">
                <Link href="/library" prefetch={false}>
                  <Library className="size-3.5" />
                  Library
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="gap-1.5">
                <Link href="/scenes" prefetch={false}>
                  <Users className="size-3.5" />
                  Scenes
                </Link>
              </Button>
            </nav>
          </Show>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Show when="signed-out">
            <SignInButton mode="modal">
              <Button type="button" variant="ghost" size="sm">
                Sign in
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button type="button" size="sm">
                Get started
              </Button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-8 ring-1 ring-foreground/10",
                },
              }}
            />
          </Show>
        </div>
      </div>
    </header>
  );
}
