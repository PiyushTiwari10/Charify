"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  Loader2,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * Lightweight, narrowly-typed bindings for the Web Speech API. The standard
 * TS dom lib doesn't include these (still a Living Standard / Chromium ext).
 */
type SpeechRecognitionAlternative = { transcript: string };
type SpeechRecognitionResult = {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
};
type SpeechRecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
};
type SpeechRecognitionErrorEvent = { error: string; message?: string };
type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export const DICTATION_MAX_SECONDS = 120;
const MIN_CHARS_TO_SUBMIT = 8;

type DictationState = "idle" | "listening" | "stopped";

type VoiceDictationProps = {
  /** Called with the final transcript text. */
  onSubmit: (text: string) => Promise<void> | void;
  disabled?: boolean;
};

function formatDuration(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function VoiceDictation({ onSubmit, disabled = false }: VoiceDictationProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<DictationState>("idle");
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore — some browsers throw if stop() is called when not active
      }
    }
    stopTimer();
  }, [stopTimer]);

  useEffect(() => {
    return () => {
      stopListening();
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
    };
  }, [stopListening]);

  const startListening = useCallback(() => {
    if (disabled || isSubmitting) return;
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang =
      typeof navigator !== "undefined" && navigator.language
        ? navigator.language
        : "en-US";

    rec.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) finalChunk += transcript;
        else interimChunk += transcript;
      }
      if (finalChunk) {
        setText((prev) => {
          const trimmedPrev = prev.trimEnd();
          const piece = finalChunk.trim();
          if (!piece) return prev;
          if (!trimmedPrev) return piece;
          return `${trimmedPrev} ${piece}`;
        });
      }
      setInterim(interimChunk);
    };

    rec.onerror = (event) => {
      const err = event.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        toast.error(
          "Mic permission was blocked. Allow it in your browser settings, then try again.",
        );
        setState("idle");
      } else if (err === "no-speech") {
        // benign — recognition restarts on its own in continuous mode
      } else if (err === "audio-capture") {
        toast.error("No microphone found. Plug one in and try again.");
        setState("idle");
      } else if (err === "network") {
        toast.error(
          "Voice input needs an internet connection. Check your network and try again.",
        );
        setState("idle");
      } else {
        toast.error(`Voice input hiccup (${err}).`);
      }
    };

    rec.onend = () => {
      setInterim("");
      setState((prev) => (prev === "listening" ? "stopped" : prev));
      stopTimer();
    };

    try {
      rec.start();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Couldn't start the mic: ${msg}`);
      return;
    }

    recognitionRef.current = rec;
    startedAtRef.current = performance.now();
    setElapsed(0);
    setInterim("");
    setState("listening");

    timerRef.current = window.setInterval(() => {
      const seconds = (performance.now() - startedAtRef.current) / 1000;
      setElapsed(seconds);
      if (seconds >= DICTATION_MAX_SECONDS) {
        stopListening();
      }
    }, 100);
  }, [disabled, isSubmitting, stopListening, stopTimer]);

  const reset = useCallback(() => {
    stopListening();
    setText("");
    setInterim("");
    setElapsed(0);
    setState("idle");
  }, [stopListening]);

  const handleSubmit = useCallback(async () => {
    const finalText = text.trim();
    if (finalText.length < MIN_CHARS_TO_SUBMIT) {
      toast.error("Say or type a little more first.");
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit(finalText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not use that";
      toast.error(msg);
      setIsSubmitting(false);
    }
  }, [text, onSubmit]);

  // Initial detection state — render nothing until we've checked.
  if (supported === null) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">Voice input isn&apos;t supported here</p>
            <p className="mt-0.5 leading-relaxed">
              This browser doesn&apos;t expose a speech recognizer. Try Chrome,
              Edge, or Safari — or just type what you would have said below.
            </p>
          </div>
        </div>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 4000))}
          rows={6}
          placeholder="Type a description of your character here…"
          disabled={isSubmitting}
        />
        <div className="flex justify-end">
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isSubmitting || text.trim().length < MIN_CHARS_TO_SUBMIT}
            className="gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
            {isSubmitting ? "Reading…" : "Make the character"}
          </Button>
        </div>
      </div>
    );
  }

  const isListening = state === "listening";
  const isStopped = state === "stopped";
  const isIdle = state === "idle";
  const progress = Math.min(100, (elapsed / DICTATION_MAX_SECONDS) * 100);
  const charCount = text.trim().length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3">
        <motion.button
          type="button"
          onClick={isListening ? stopListening : startListening}
          disabled={disabled || isSubmitting}
          whileTap={{ scale: 0.95 }}
          className={cn(
            "relative flex size-20 items-center justify-center rounded-full transition-all",
            "ring-4 ring-offset-2 ring-offset-background",
            isListening
              ? "bg-destructive text-destructive-foreground ring-destructive/30"
              : "bg-primary text-primary-foreground ring-primary/25 hover:bg-primary/90",
            (disabled || isSubmitting) && "cursor-not-allowed opacity-60",
          )}
          aria-label={isListening ? "Stop listening" : "Start listening"}
        >
          {isListening ? (
            <Square className="size-6" fill="currentColor" />
          ) : (
            <Mic className="size-7" />
          )}
          {isListening ? (
            <motion.span
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-destructive/40"
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 1.4, opacity: 0 }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
            />
          ) : null}
        </motion.button>

        <p className="text-center text-[11px] text-muted-foreground">
          {isListening
            ? "Listening… tap the square to stop."
            : isStopped
              ? "Stopped. Tap the mic to keep going."
              : "Tap the mic and describe your character."}
        </p>

        <div className="flex w-full max-w-xs items-center justify-between text-[10px] font-mono tabular-nums text-muted-foreground">
          <span className={cn(isListening && "text-destructive")}>
            {formatDuration(elapsed)}
          </span>
          <div className="mx-2 h-1 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                isListening ? "bg-destructive/70" : "bg-primary/40",
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span>{formatDuration(DICTATION_MAX_SECONDS)}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="rounded-lg border border-border/70 bg-muted/30 p-1">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 4000))}
            placeholder={
              isIdle
                ? "What you say will appear here. You can edit it before submitting."
                : "What you said. Fix anything that came out wrong."
            }
            rows={5}
            disabled={isSubmitting}
            className="resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
          />
          {interim ? (
            <p className="px-3 pb-2 text-xs italic text-muted-foreground">
              {interim}
            </p>
          ) : null}
        </div>
        <p className="px-1 text-[10px] text-muted-foreground">
          {charCount} characters · you can edit before submitting
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-end">
        {text || isStopped ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Start over
          </Button>
        ) : null}
        <Button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={isSubmitting || charCount < MIN_CHARS_TO_SUBMIT}
          className="gap-1.5"
        >
          {isSubmitting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
          {isSubmitting ? "Reading…" : "Make the character"}
        </Button>
      </div>
    </div>
  );
}
