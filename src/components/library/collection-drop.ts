"use client";

import { useState, type DragEvent } from "react";
import { toast } from "sonner";
import { moveToCollectionAction } from "@/server/actions";

const WEBSITE_DRAG_TYPE = "application/x-trove-website";

export function startWebsiteDrag(event: DragEvent<HTMLElement>, websiteId: string) {
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData(WEBSITE_DRAG_TYPE, websiteId);
}

export function useCollectionDrop(id: string, name: string) {
  const [isOver, setIsOver] = useState(false);

  function onDragOver(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes(WEBSITE_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setIsOver(true);
  }

  function onDragLeave(event: DragEvent<HTMLElement>) {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
    setIsOver(false);
  }

  async function onDrop(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes(WEBSITE_DRAG_TYPE)) return;
    event.preventDefault();
    setIsOver(false);
    const websiteId = event.dataTransfer.getData(WEBSITE_DRAG_TYPE);
    if (!websiteId) return;

    try {
      const result = await moveToCollectionAction([websiteId], id);
      if (result.ok) toast.success(`Moved to ${name}`);
      else toast.error(result.error);
    } catch {
      toast.error("Couldn’t move the website. Try again.");
    }
  }

  return { isOver, dropHandlers: { onDragOver, onDragLeave, onDrop } };
}
