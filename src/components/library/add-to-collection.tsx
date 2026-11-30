"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppUi } from "@/components/app/app-ui";

export function AddToCollectionButton({ collectionId }: { collectionId: string }) {
  const { openQuickAdd } = useAppUi();
  return (
    <Button className="h-9 gap-1.5" onClick={() => openQuickAdd({ collectionId })}>
      <Plus className="size-4" /> Save to collection
    </Button>
  );
}
