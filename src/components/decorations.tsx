"use client";

import { cn } from "@/lib/utils";

/**
 * A library of decorative SVG components used throughout the site.
 * Every component accepts a `className` so callers can place / size them
 * via Tailwind. All shapes are pure CSS-color (currentColor or muted) so
 * they adapt to light + dark themes automatically.
 */

type SvgProps = React.SVGProps<SVGSVGElement>;

/** Soft floating blob — great for hero corners. */
export function BlobOrb({ className, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-primary/40", className)}
      {...rest}
    >
      <defs>
        <radialGradient id="blob-grad" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="60%" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M44.3,-58.1C56.4,-49.6,64.5,-34.6,68.3,-19.2C72.1,-3.7,71.6,12.2,65,25.7C58.3,39.2,45.6,50.2,31.4,57.3C17.2,64.5,1.5,67.8,-13.7,65.5C-28.9,63.2,-43.5,55.3,-53.3,43.4C-63.1,31.4,-68.1,15.4,-68.4,-0.6C-68.6,-16.6,-64.1,-32.4,-54.5,-42.4C-44.8,-52.4,-30.1,-56.7,-15.8,-62.3C-1.5,-68,12.4,-75,25.7,-72.7C39,-70.4,51.8,-58.8,44.3,-58.1Z"
        transform="translate(100 100)"
        fill="url(#blob-grad)"
      />
    </svg>
  );
}

/** Soft dotted grid that fades to nothing at the edges. */
export function DotGrid({ className, ...rest }: SvgProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-foreground/15", className)}
      {...rest}
    >
      <defs>
        <pattern id="dot-grid" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="1.2" r="1.2" fill="currentColor" />
        </pattern>
        <radialGradient id="dot-fade" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="black" stopOpacity="1" />
          <stop offset="100%" stopColor="black" stopOpacity="0" />
        </radialGradient>
        <mask id="dot-mask">
          <rect width="100%" height="100%" fill="url(#dot-fade)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#dot-grid)" mask="url(#dot-mask)" />
    </svg>
  );
}

/** A wave-shaped divider you can rotate / flip for section transitions. */
export function WaveDivider({ className, flip = false, ...rest }: SvgProps & { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-muted-foreground/15", flip && "scale-y-[-1]", className)}
      {...rest}
    >
      <path
        d="M0,40 C300,120 900,-40 1200,40 L1200,100 L0,100 Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** A trail of sparkle stars — animatable via Tailwind. */
export function SparkleTrail({ className, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 120 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-primary/60", className)}
      {...rest}
    >
      <g fill="currentColor">
        <path d="M10 20 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 z" opacity="0.9" />
        <path d="M55 12 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 z" opacity="0.7" />
        <path d="M95 26 l1 -3 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1 z" opacity="0.6" />
      </g>
    </svg>
  );
}

/** Animated mic SVG with sound rings for the "Coming soon" voice block. */
export function MicWaves({ className, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-primary", className)}
      {...rest}
    >
      <defs>
        <linearGradient id="mic-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.95" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.6" />
        </linearGradient>
      </defs>

      <circle cx="100" cy="100" r="62" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2">
        <animate attributeName="r" values="60;75;60" dur="3.4s" repeatCount="indefinite" />
        <animate attributeName="stroke-opacity" values="0.22;0.04;0.22" dur="3.4s" repeatCount="indefinite" />
      </circle>
      <circle cx="100" cy="100" r="48" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2">
        <animate attributeName="r" values="46;58;46" dur="2.6s" repeatCount="indefinite" />
        <animate attributeName="stroke-opacity" values="0.3;0.08;0.3" dur="2.6s" repeatCount="indefinite" />
      </circle>

      <rect x="86" y="62" width="28" height="56" rx="14" fill="url(#mic-grad)" />
      <path d="M72 102 a28 28 0 0 0 56 0" fill="none" stroke="currentColor" strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" />
      <line x1="100" y1="130" x2="100" y2="146" stroke="currentColor" strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" />
      <line x1="86" y1="146" x2="114" y2="146" stroke="currentColor" strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Stepwise connector arrow used between "How it works" cards. */
export function StepConnector({ className, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 200 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-muted-foreground/40", className)}
      {...rest}
    >
      <path
        d="M5 20 C 60 5, 140 35, 195 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="4 5"
      />
      <path d="M185 14 L 195 20 L 185 26" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Stylised three-character transcript — used for the Scenes section on the
 * landing page. Three speech bubbles trade lines down the panel with subtle
 * pulse + typing dots so it reads as "characters in conversation".
 */
export function SceneTranscript({ className, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-primary", className)}
      {...rest}
    >
      <defs>
        <linearGradient id="scene-bubble-a" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.95" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="scene-bubble-b" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.7" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* Bubble 1 — left, character A */}
      <g>
        <circle cx="28" cy="46" r="11" fill="url(#scene-bubble-a)" />
        <rect
          x="46"
          y="32"
          rx="11"
          ry="11"
          width="118"
          height="28"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeOpacity="0.32"
        />
        <rect x="58" y="42" width="68" height="3" rx="1.5" fill="currentColor" fillOpacity="0.55" />
        <rect x="58" y="49" width="44" height="3" rx="1.5" fill="currentColor" fillOpacity="0.38" />
      </g>

      {/* Bubble 2 — right, character B */}
      <g>
        <circle cx="172" cy="100" r="11" fill="url(#scene-bubble-b)" />
        <rect
          x="36"
          y="86"
          rx="11"
          ry="11"
          width="118"
          height="28"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="currentColor"
          strokeOpacity="0.22"
        />
        <rect x="50" y="96" width="84" height="3" rx="1.5" fill="currentColor" fillOpacity="0.42" />
        <rect x="50" y="103" width="58" height="3" rx="1.5" fill="currentColor" fillOpacity="0.28" />
      </g>

      {/* Bubble 3 — left, character C (typing — pulses) */}
      <g>
        <circle cx="28" cy="154" r="11" fill="url(#scene-bubble-a)" opacity="0.85" />
        <rect
          x="46"
          y="140"
          rx="11"
          ry="11"
          width="78"
          height="28"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeOpacity="0.32"
        />
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={64 + i * 12}
            cy="154"
            r="3"
            fill="currentColor"
            fillOpacity="0.55"
          >
            <animate
              attributeName="cy"
              values="154;150;154"
              dur="1.1s"
              repeatCount="indefinite"
              begin={`${i * 0.16}s`}
            />
            <animate
              attributeName="fill-opacity"
              values="0.55;1;0.55"
              dur="1.1s"
              repeatCount="indefinite"
              begin={`${i * 0.16}s`}
            />
          </circle>
        ))}
      </g>
    </svg>
  );
}

/** Small geometric mascot shown when the 3D scene fails (fallback). */
export function MascotFallback({ className, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("text-primary", className)}
      {...rest}
    >
      <defs>
        <radialGradient id="mf-body" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="115" rx="62" ry="58" fill="url(#mf-body)" />
      <circle cx="80" cy="105" r="7" fill="#0a0a0a" />
      <circle cx="120" cy="105" r="7" fill="#0a0a0a" />
      <circle cx="82" cy="103" r="2" fill="#fff" />
      <circle cx="122" cy="103" r="2" fill="#fff" />
      <path d="M86 132 q14 10 28 0" fill="none" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
