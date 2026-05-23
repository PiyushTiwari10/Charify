"use client";

import { Float, Sphere, Sparkles } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { useBuildChatStore, type FocusSection } from "@/lib/build-chat/store";
import { cn } from "@/lib/utils";

/**
 * MASCOT — a stylized 3D companion that reacts when the user fills a field.
 *
 * Three signals drive the visuals:
 *   • mood    — base personality colour + idle face (one of 7)
 *   • variant — one-shot reaction animation kicked off by `pulseTick`
 *   • caption — speech-bubble line shown for ~3 seconds after each pulse
 *
 * Every question in the wizard maps to its own (mood, variant, caption)
 * triple so consecutive answers feel different. The same question always
 * triggers the same reaction so the feedback is learnable.
 */

type Mood =
  | "idle"
  | "curious"
  | "happy"
  | "thinking"
  | "expressive"
  | "wise"
  | "warm";

type Variant = "bounce" | "nod" | "wink" | "spin" | "wave";

type Reaction = { mood: Mood; variant: Variant; caption: string };

/** Per-question reaction lookup. Keyed by question.fieldPath (== what the
 *  wizard pushes to `pulsePaths`). Order roughly mirrors the wizard. */
const FIELD_PATH_REACTIONS: Record<string, Reaction> = {
  // Identity
  "identity.name": { mood: "curious", variant: "bounce", caption: "A name! Pleased to meet them." },
  "identity.archetype": { mood: "wise", variant: "nod", caption: "Archetype set — that anchors a lot." },
  "identity.species": { mood: "curious", variant: "wink", caption: "Species locked in." },
  "identity.age": { mood: "thinking", variant: "nod", caption: "Age filed away." },
  "identity.gender": { mood: "happy", variant: "wave", caption: "Got it." },
  "identity.pronouns": { mood: "warm", variant: "wave", caption: "I'll remember those." },
  "identity.nicknames": { mood: "happy", variant: "spin", caption: "Nicknames are spice." },

  // Personality
  "personality.mbti": { mood: "thinking", variant: "nod", caption: "Type filed." },
  "personality.core_values": { mood: "wise", variant: "bounce", caption: "Values shape every choice." },
  "personality.strengths": { mood: "happy", variant: "bounce", caption: "Strengths logged." },
  "personality.flaws": { mood: "thinking", variant: "nod", caption: "Flaws make them human." },
  "personality.fears": { mood: "wise", variant: "wink", caption: "Fear drives drama." },
  "personality.desires": { mood: "expressive", variant: "bounce", caption: "What they want — got it." },
  "personality.quirks_mannerisms": { mood: "happy", variant: "spin", caption: "Quirks make them real." },
  "personality.sense_of_humor.preset": { mood: "expressive", variant: "wink", caption: "Comedy settings tuned." },

  // Voice
  "voice.speaking_style": { mood: "expressive", variant: "wave", caption: "Voice style locked." },
  "voice.vocabulary_level": { mood: "thinking", variant: "nod", caption: "Vocab range noted." },
  "voice.accent_dialect": { mood: "curious", variant: "wink", caption: "Accent acquired." },
  "voice.catchphrases": { mood: "expressive", variant: "spin", caption: "Catchphrases loaded." },
  "voice.sample_dialogue": { mood: "expressive", variant: "bounce", caption: "Now I can hear them." },

  // Physical
  "physical.hair": { mood: "happy", variant: "wave", caption: "Hair styled." },
  "physical.eyes": { mood: "curious", variant: "wink", caption: "Eyes are the window." },

  // Backstory
  "backstory.occupation": { mood: "wise", variant: "nod", caption: "Day job noted." },
  "backstory.setting_era": { mood: "wise", variant: "bounce", caption: "World built around them." },
  "backstory.origin": { mood: "wise", variant: "nod", caption: "Origin captured." },
  "backstory.key_life_events": { mood: "wise", variant: "spin", caption: "Events shape them." },

  // Relationships
  "relationships.relationship_with_user": { mood: "warm", variant: "wave", caption: "Connection established." },
};

/** Fallback when a pulsed path isn't explicitly mapped (rare). */
const SECTION_FALLBACK: Record<FocusSection, Reaction> = {
  identity: { mood: "curious", variant: "bounce", caption: "Identity saved." },
  physical: { mood: "happy", variant: "wave", caption: "Appearance saved." },
  personality: { mood: "thinking", variant: "nod", caption: "Mind noted." },
  voice: { mood: "expressive", variant: "bounce", caption: "Voice tuned." },
  backstory: { mood: "wise", variant: "nod", caption: "Backstory grows." },
  relationships: { mood: "warm", variant: "wave", caption: "Bond captured." },
};

const IDLE_REACTION: Reaction = {
  mood: "idle",
  variant: "bounce",
  caption: "Ready when you are…",
};

const MOOD_TINT: Record<Mood, string> = {
  idle: "#7dd3fc",
  curious: "#a78bfa",
  happy: "#facc15",
  thinking: "#60a5fa",
  expressive: "#fb7185",
  wise: "#34d399",
  warm: "#f472b6",
};

function pathToSection(path: string): FocusSection | null {
  const head = path.split(".")[0] as FocusSection | undefined;
  if (!head) return null;
  if (
    head === "identity" ||
    head === "physical" ||
    head === "personality" ||
    head === "voice" ||
    head === "backstory" ||
    head === "relationships"
  ) {
    return head;
  }
  return null;
}

function resolveReaction(path: string | undefined): Reaction | null {
  if (!path) return null;
  if (FIELD_PATH_REACTIONS[path]) return FIELD_PATH_REACTIONS[path];
  // Also match prefix matches (e.g. "physical.hair.style" → "physical.hair")
  for (const key of Object.keys(FIELD_PATH_REACTIONS)) {
    if (path === key || path.startsWith(`${key}.`)) {
      return FIELD_PATH_REACTIONS[key];
    }
  }
  const section = pathToSection(path);
  if (section) return SECTION_FALLBACK[section];
  return null;
}

type MascotMeshProps = {
  mood: Mood;
  variant: Variant;
  /** Bumped to retrigger the reaction animation. */
  reactionKey: number;
};

function MascotMesh({ mood, variant, reactionKey }: MascotMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);

  // reactionStart is in seconds (relative to first frame); animation lasts ~1.2s.
  const reactionStart = useRef<number | null>(null);
  const elapsed = useRef(0);

  useEffect(() => {
    reactionStart.current = elapsed.current;
  }, [reactionKey]);

  const bodyColor = useMemo(() => new THREE.Color(MOOD_TINT[mood]), [mood]);

  useFrame((_, delta) => {
    elapsed.current += delta;
    const t = elapsed.current;
    if (!groupRef.current) return;

    // Idle drift — every mood floats and rotates a touch.
    const idleY = Math.sin(t * 0.6) * 0.18;
    const idleBob = Math.sin(t * 1.3) * 0.05;
    groupRef.current.rotation.x = 0;
    groupRef.current.rotation.y = idleY;
    groupRef.current.rotation.z = 0;
    groupRef.current.position.x = 0;
    groupRef.current.position.y = idleBob;

    // Variant-flavoured reaction overlay — lasts ~1.2s after reactionKey bump.
    if (reactionStart.current !== null) {
      const r = t - reactionStart.current;
      if (r < 1.2) {
        const decay = Math.exp(-r * 2.4);
        switch (variant) {
          case "bounce": {
            groupRef.current.position.y += Math.sin(r * 18) * 0.28 * decay;
            groupRef.current.rotation.z = Math.sin(r * 14) * 0.18 * decay;
            break;
          }
          case "nod": {
            // Head dips forward (positive x rotation) then settles.
            groupRef.current.rotation.x = Math.sin(r * 9) * 0.45 * decay;
            groupRef.current.position.y += -Math.abs(Math.sin(r * 9)) * 0.1 * decay;
            break;
          }
          case "wink": {
            // Tiny sway, eye work happens below.
            groupRef.current.rotation.z = Math.sin(r * 7) * 0.08 * decay;
            break;
          }
          case "spin": {
            // Full Y rotation in ~0.7s with ease-out.
            const phase = Math.min(1, r / 0.7);
            const eased = 1 - Math.pow(1 - phase, 3);
            groupRef.current.rotation.y = idleY + eased * Math.PI * 2;
            groupRef.current.position.y += Math.sin(r * 6) * 0.12 * decay;
            break;
          }
          case "wave": {
            // Side-to-side sway, like a friendly hello.
            groupRef.current.position.x = Math.sin(r * 11) * 0.35 * decay;
            groupRef.current.rotation.z = Math.cos(r * 11) * 0.22 * decay;
            break;
          }
        }
      } else {
        reactionStart.current = null;
      }
    }

    // Eye behaviour per mood + wink overlay.
    if (leftEyeRef.current && rightEyeRef.current) {
      let blinkL = 1;
      let blinkR = 1;
      const blinkPhase = (t * 0.35) % 4;
      if (blinkPhase > 3.85) {
        blinkL = 0.1;
        blinkR = 0.1;
      }
      let look = 0;
      if (mood === "thinking") {
        look = 0.04 + Math.sin(t * 0.9) * 0.05;
      } else if (mood === "curious") {
        look = Math.sin(t * 1.6) * 0.07;
      } else if (mood === "expressive") {
        blinkL = 0.9;
        blinkR = 0.9;
      } else if (mood === "warm") {
        const k = 0.55 + Math.sin(t * 1.4) * 0.1;
        blinkL = k;
        blinkR = k;
      }

      // Wink overlay: close the right eye briefly during the wink reaction.
      if (variant === "wink" && reactionStart.current !== null) {
        const r = t - reactionStart.current;
        if (r < 0.6) {
          const closed = r < 0.3 ? r / 0.3 : 1 - (r - 0.3) / 0.3;
          blinkR = Math.min(blinkR, 1 - closed * 0.95);
        }
      }

      leftEyeRef.current.scale.y = blinkL;
      rightEyeRef.current.scale.y = blinkR;
      leftEyeRef.current.position.y = 0.18 + look;
      rightEyeRef.current.position.y = 0.18 + look;
    }

    // Mouth movement
    if (mouthRef.current) {
      let openness = 1;
      if (mood === "expressive") {
        openness = 1 + Math.abs(Math.sin(t * 7)) * 1.3;
      } else if (mood === "happy") {
        openness = 1.4;
      } else if (mood === "wise") {
        openness = 0.6;
      } else if (mood === "thinking") {
        openness = 0.5 + Math.sin(t * 1.5) * 0.2;
      }
      mouthRef.current.scale.x = 1 + (mood === "warm" ? 0.3 : 0);
      mouthRef.current.scale.y = openness;
    }
  });

  return (
    <Float speed={1.4} rotationIntensity={0.2} floatIntensity={0.6}>
      <group ref={groupRef}>
        {/* Body */}
        <Sphere args={[1, 48, 48]}>
          <meshStandardMaterial
            color={bodyColor}
            roughness={0.35}
            metalness={0.05}
            emissive={bodyColor}
            emissiveIntensity={mood === "wise" ? 0.35 : 0.12}
          />
        </Sphere>

        {/* Soft outline halo */}
        <Sphere args={[1.06, 32, 32]}>
          <meshBasicMaterial color={bodyColor} transparent opacity={0.08} />
        </Sphere>

        {/* Eyes */}
        <mesh ref={leftEyeRef} position={[-0.32, 0.18, 0.85]}>
          <sphereGeometry args={[0.14, 24, 24]} />
          <meshStandardMaterial color="#0b0b0b" roughness={0.2} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.32, 0.18, 0.85]}>
          <sphereGeometry args={[0.14, 24, 24]} />
          <meshStandardMaterial color="#0b0b0b" roughness={0.2} />
        </mesh>

        {/* Eye highlights */}
        <mesh position={[-0.27, 0.22, 0.99]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="white" />
        </mesh>
        <mesh position={[0.37, 0.22, 0.99]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="white" />
        </mesh>

        {/* Mouth */}
        <mesh ref={mouthRef} position={[0, -0.18, 0.92]}>
          <sphereGeometry args={[0.12, 24, 12]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} />
        </mesh>

        {/* Antenna */}
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.35]} />
          <meshStandardMaterial color={bodyColor} />
        </mesh>
        <mesh position={[0, 1.28, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial
            color={bodyColor}
            emissive={bodyColor}
            emissiveIntensity={0.9}
          />
        </mesh>

        {/* Section-flavoured surroundings */}
        {mood === "warm" && (
          <Sparkles count={20} scale={[3, 2, 2]} size={3} speed={0.4} color="#f472b6" />
        )}
        {mood === "wise" && (
          <Sparkles count={28} scale={[3, 3, 3]} size={2} speed={0.2} color="#34d399" />
        )}
        {mood === "expressive" && (
          <Sparkles count={18} scale={[2.5, 1.5, 2]} size={2.5} speed={0.8} color="#fb7185" />
        )}
        {mood === "happy" && (
          <Sparkles count={14} scale={[2.5, 2, 2]} size={2.2} speed={0.6} color="#facc15" />
        )}
      </group>
    </Float>
  );
}

type CharacterMascotProps = {
  className?: string;
};

export function CharacterMascot({ className }: CharacterMascotProps) {
  const pulseTick = useBuildChatStore((s) => s.pulseTick);
  const lastPulsedPaths = useBuildChatStore((s) => s.lastPulsedPaths);
  const focusSection = useBuildChatStore((s) => s.focusSection);

  // The active reaction:
  //   • after a pulse → the per-question reaction (mood + variant + caption)
  //   • else, the section-flavoured idle reaction with no caption
  //   • else, full idle.
  // We track the reaction in local state, set on each pulseTick change,
  // and gradually fade the caption out after ~3 seconds.
  const [reactionKey, setReactionKey] = useState(0);
  const [active, setActive] = useState<Reaction>(IDLE_REACTION);
  const [bubble, setBubble] = useState<string | null>(null);

  // External-trigger bridge: pulseTick lives in zustand, so syncing it into
  // local state inside an effect is the canonical pattern here.
  useEffect(() => {
    if (pulseTick <= 0) return;
    const path = lastPulsedPaths[lastPulsedPaths.length - 1];
    const resolved = resolveReaction(path) ?? IDLE_REACTION;
    // Intentional: sync mascot reaction with external wizard pulse counter.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(resolved);
    setReactionKey((k) => k + 1);
    setBubble(resolved.caption);

    const t = window.setTimeout(() => setBubble(null), 3000);
    return () => window.clearTimeout(t);
  }, [pulseTick, lastPulsedPaths]);

  // When focus moves to a new section (but no pulse yet), tint the mascot
  // to that section's mood so it feels anticipatory.
  const ambientMood: Mood = useMemo(() => {
    if (bubble) return active.mood;
    if (focusSection) return SECTION_FALLBACK[focusSection].mood;
    return active.mood;
  }, [bubble, active.mood, focusSection]);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border bg-gradient-to-b from-muted/40 to-background",
        className,
      )}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3 text-xs">
        <span className="rounded-full border bg-background/80 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground backdrop-blur">
          mascot · {ambientMood}
        </span>
        {bubble ? (
          <span className="max-w-[20ch] rounded-2xl rounded-br-sm border bg-background/90 px-2.5 py-1 text-right text-[11px] font-medium leading-snug shadow-sm backdrop-blur animate-in fade-in slide-in-from-right-2 duration-300">
            {bubble}
          </span>
        ) : null}
      </div>

      <div className="h-[320px] w-full sm:h-[360px]">
        <Canvas
          camera={{ position: [0, 0.3, 4], fov: 38 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[3, 4, 5]} intensity={1.1} />
          <directionalLight
            position={[-3, -2, -2]}
            intensity={0.25}
            color="#a0c4ff"
          />
          <MascotMesh
            mood={ambientMood}
            variant={active.variant}
            reactionKey={reactionKey}
          />
        </Canvas>
      </div>

      <div className="border-t bg-background/40 px-3 py-2 text-[11px] text-muted-foreground">
        Your live companion · reacts to each saved answer.
      </div>
    </div>
  );
}
