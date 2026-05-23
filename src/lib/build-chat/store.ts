import { create } from "zustand";

import { mergeCharacterData } from "@/lib/character/merge";
import {
  defaultCharacter,
  type CharacterData,
  type PartialCharacterData,
} from "@/lib/character/schema";

export type FocusSection =
  | "identity"
  | "physical"
  | "personality"
  | "voice"
  | "backstory"
  | "relationships";

type BuildChatState = {
  data: CharacterData;
  focusSection: FocusSection | null;
  lastPulsedPaths: string[];
  pulseTick: number;
  /** Session-only: question ids the user chose to skip. Not persisted. */
  skippedQuestionIds: string[];
  hydrate: (data: CharacterData) => void;
  applyPatch: (patch: PartialCharacterData) => void;
  setFocusSection: (section: FocusSection | null) => void;
  pulsePaths: (paths: string[]) => void;
  skipQuestion: (id: string) => void;
  resetSkipped: () => void;
};

export const useBuildChatStore = create<BuildChatState>((set, get) => ({
  data: defaultCharacter(),
  focusSection: null,
  lastPulsedPaths: [],
  pulseTick: 0,
  skippedQuestionIds: [],

  hydrate: (data) => set({ data }),

  applyPatch: (patch) =>
    set(() => ({
      data: mergeCharacterData(get().data, patch),
    })),

  setFocusSection: (section) => set({ focusSection: section }),

  pulsePaths: (paths) =>
    set({
      lastPulsedPaths: paths.length ? paths : [],
      pulseTick: Date.now(),
    }),

  skipQuestion: (id) =>
    set((state) =>
      state.skippedQuestionIds.includes(id)
        ? state
        : { skippedQuestionIds: [...state.skippedQuestionIds, id] },
    ),

  resetSkipped: () => set({ skippedQuestionIds: [] }),
}));
