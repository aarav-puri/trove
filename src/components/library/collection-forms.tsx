"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { GripVertical, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { createCollectionAction, deleteCollectionAction, reorderCollectionsAction, updateCollectionAction } from "@/server/actions";
import { PALETTE, type PaletteKey } from "@/lib/palette";
import { cn } from "@/lib/utils";

type Editable = { id?: string; name: string; description: string | null; color: string };

export function CollectionDialog({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: Editable }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<PaletteKey>("ember");
  const [pending, start] = useTransition();
  useEffect(() => {
    if (open) {
      setName(initial?.name ?? "");
      setDescription(initial?.description ?? "");
      setColor((initial?.color as PaletteKey) ?? "ember");
    }
  }, [open, initial]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-medium tracking-[-0.02em]">{initial?.id ? "Edit collection" : "New collection"}</DialogTitle>
          <DialogDescription>Group websites by project, mood or anything else.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const input = { name, description, color };
              const res = initial?.id ? await updateCollectionAction(initial.id, input) : await createCollectionAction(input);
              if (!res.ok) return void toast.error(res.error);
              onOpenChange(false);
              if (!initial?.id && res.data && "id" in (res.data as object)) router.push(`/app/collections/${(res.data as { id: string }).id}`);
              router.refresh();
            });
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="col-name">Name</Label>
            <Input id="col-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Website Inspiration" autoFocus className="h-10" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="col-desc">Description</Label>
            <Textarea id="col-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What belongs here?" className="min-h-20" />
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-medium">Colour</legend>
            <div className="flex gap-2">
              {(Object.keys(PALETTE) as PaletteKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={PALETTE[k].label}
                  aria-pressed={color === k}
                  onClick={() => setColor(k)}
                  className={cn(
                    "size-7 rounded-full ring-offset-2 ring-offset-background transition-shadow",
                    color === k ? "ring-2 ring-foreground" : "hover:ring-2 hover:ring-border",
                  )}
                  style={{ background: PALETTE[k].swatch }}
                />
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !name.trim()}>
              {initial?.id ? "Save" : "Create collection"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewCollectionButton() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(params.get("new") === "1");
  useEffect(() => {
    if (params.get("new") === "1") setOpen(true);
  }, [params]);
  return (
    <>
      <Button variant="outline" className="h-9 gap-1.5" onClick={() => setOpen(true)}>
        <Plus className="size-4" /> New collection
      </Button>
      <CollectionDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o && params.get("new")) router.replace(pathname);
        }}
      />
    </>
  );
}

export function CollectionActions({ collection }: { collection: Editable & { id: string } }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [, start] = useTransition();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="icon" className="size-9" aria-label="Collection actions" />}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEdit(true)}>
            <Pencil /> Edit collection
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirm(true)}>
            <Trash2 /> Delete collection
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CollectionDialog open={edit} onOpenChange={setEdit} initial={collection} />
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{collection.name}”?</AlertDialogTitle>
            <AlertDialogDescription>The collection is removed. Its websites stay in your library, unsorted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                start(async () => {
                  await deleteCollectionAction(collection.id);
                  toast.success("Collection deleted");
                  router.push("/app/collections");
                  router.refresh();
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Drag tiles to reorder collections. Order is saved to the server and mirrored in the sidebar. */
export function SortableGrid({ ids, children }: { ids: string[]; children: React.ReactNode[] }) {
  const router = useRouter();
  const [order, setOrder] = useState(ids);
  const [dragging, setDragging] = useState<string | null>(null);
  useEffect(() => setOrder(ids), [ids]);
  const byId = new Map(ids.map((id, i) => [id, children[i]]));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {order.map((id) => (
        <div
          key={id}
          draggable
          onDragStart={(e) => {
            setDragging(id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!dragging || dragging === id) return;
            setOrder((cur) => {
              const next = cur.filter((x) => x !== dragging);
              next.splice(next.indexOf(id) + (cur.indexOf(dragging) < cur.indexOf(id) ? 1 : 0), 0, dragging);
              return next;
            });
          }}
          onDragEnd={async () => {
            setDragging(null);
            if (order.join() !== ids.join()) {
              await reorderCollectionsAction(order);
              router.refresh();
            }
          }}
          className={cn("group/sort relative transition-opacity", dragging === id && "opacity-40")}
        >
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-background/90 p-1 text-muted-foreground opacity-0 shadow-sm ring-1 ring-foreground/10 transition-opacity group-hover/sort:opacity-100">
            <GripVertical className="size-3.5" />
          </span>
          {byId.get(id)}
        </div>
      ))}
    </div>
  );
}
