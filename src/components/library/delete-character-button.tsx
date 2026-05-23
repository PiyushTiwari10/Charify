"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteCharacter } from "@/app/_actions/character";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type DeleteCharacterButtonProps = {
  characterId: string;
  characterName: string;
};

export function DeleteCharacterButton({
  characterId,
  characterName,
}: DeleteCharacterButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    const confirmed = window.confirm(
      `Delete "${characterName}"? This cannot be undone.`
    );
    if (!confirmed) return;

    startTransition(async () => {
      try {
        await deleteCharacter(characterId);
        toast.success(`Deleted ${characterName}`);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to delete";
        toast.error(message);
      }
    });
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="text-muted-foreground hover:text-destructive"
            aria-label="Delete character"
            disabled={isPending}
            onClick={handleClick}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete character</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
