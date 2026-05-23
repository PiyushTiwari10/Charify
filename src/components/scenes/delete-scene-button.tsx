"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteScene } from "@/app/_actions/scene";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type DeleteSceneButtonProps = {
  sceneId: string;
  sceneTitle: string;
};

export function DeleteSceneButton({
  sceneId,
  sceneTitle,
}: DeleteSceneButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    const confirmed = window.confirm(
      `Delete "${sceneTitle}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    startTransition(async () => {
      try {
        await deleteScene(sceneId);
        toast.success(`Deleted ${sceneTitle}`);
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
            aria-label="Delete scene"
            disabled={isPending}
            onClick={handleClick}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete scene</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
