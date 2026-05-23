import { BlobOrb, DotGrid } from "@/components/decorations";

/**
 * Decorative full-viewport layer rendered behind every page.
 *
 * Lives in the root layout so the look is consistent across home, library,
 * build, chat, auth, etc. Pages can still stack their own hero decorations
 * on top — this just guarantees no page ever feels flat / blank.
 *
 * It's `fixed` so the gradient stays put while content scrolls, and uses
 * `pointer-events-none` so it never intercepts clicks. Everything inside
 * is `aria-hidden` since it carries no information.
 */
export function SiteBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden
    >
      {/* Soft primary halo from the top — keep it whisper-light in light
       *  mode so it doesn't mud the page (primary is near-black on light),
       *  then crank it up in dark mode where it reads as a soft glow. */}
      <div className="absolute inset-0 [background:radial-gradient(circle_at_top,color-mix(in_oklch,var(--primary)_4%,transparent)_0%,transparent_55%)] dark:[background:radial-gradient(circle_at_top,color-mix(in_oklch,var(--primary)_14%,transparent)_0%,transparent_55%)]" />

      {/* Subtle counter-halo from the bottom for depth on long pages. */}
      <div className="absolute inset-0 [background:radial-gradient(circle_at_bottom,color-mix(in_oklch,var(--foreground)_2%,transparent)_0%,transparent_45%)] dark:[background:radial-gradient(circle_at_bottom,color-mix(in_oklch,var(--foreground)_5%,transparent)_0%,transparent_45%)]" />

      {/* Faded dotted grid covering the top half — fades to nothing. */}
      <DotGrid className="absolute inset-x-0 top-0 h-[70vh] w-full opacity-30 dark:opacity-60" />

      {/* Two off-screen blobs, gentle and low-opacity so they don't fight
       *  with page content. Page-level decorations layer above these. */}
      <BlobOrb className="absolute -left-32 -top-32 size-[26rem] opacity-20 dark:opacity-40" />
      <BlobOrb className="absolute -right-40 top-1/3 size-[30rem] text-foreground/30 opacity-15 dark:opacity-30" />
      <BlobOrb className="absolute bottom-[-12rem] left-1/4 size-[22rem] opacity-10 dark:opacity-25" />
    </div>
  );
}
