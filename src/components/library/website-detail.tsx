"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowUpRight, Check, Copy, Expand, MoreHorizontal, Pencil, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { deleteWebsitesAction, moveToCollectionAction, refetchWebsiteAction, updateWebsiteAction, type WebsiteDetailPayload } from "@/server/actions";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/format";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { Favicon, WebsiteThumb } from "./website-visuals";

export function WebsiteDetail({
  data,
  onChange,
  onDeleted,
  variant,
}: {
  data: WebsiteDetailPayload;
  onChange: () => void;
  onDeleted: () => void;
  variant: "panel" | "page";
}) {
  const w = data.website;
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [, start] = useTransition();
  const pad = variant === "page" ? "px-0" : "px-6";

  const refresh = () => {
    onChange();
    router.refresh();
  };

  return (
    <div className={cn("flex min-w-0 flex-col pb-10", variant === "page" && "mx-auto w-full max-w-3xl")}>
      <div className={cn("flex items-center gap-2 pt-5", pad, variant === "panel" && "pr-14")}>
        <Favicon src={w.faviconUrl} domain={w.domain} />
        <a href={w.url} target="_blank" rel="noreferrer" className="truncate text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {w.domain}
        </a>
        {w.isDemo && <span className="rounded-full border px-2 py-px text-[11px] text-muted-foreground">Sample</span>}
        <div className="ml-auto flex items-center gap-0.5">
          {variant === "panel" && (
            <Button nativeButton={false} variant="ghost" size="icon-sm" aria-label="Open full page" render={<Link href={`/app/w/${w.id}`} />}>
              <Expand className="size-4" strokeWidth={1.75} />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="More actions" />}>
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => setEditing(true)}>
                <Pencil /> Edit title
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  start(async () => {
                    await refetchWebsiteAction(w.id);
                    toast("Taking a new screenshot…");
                    refresh();
                  })
                }
              >
                <RefreshCw /> Refresh preview
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className={cn("pt-3", pad)}>
        {editing ? (
          <EditForm
            website={w}
            onDone={() => {
              setEditing(false);
              refresh();
            }}
          />
        ) : (
          <WebsiteDetailHeading website={w} />
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button nativeButton={false} className="h-9 px-3.5" render={<a href={w.url} target="_blank" rel="noreferrer" />}>
            Open website <ArrowUpRight data-icon="inline-end" />
          </Button>
          <CopyButton value={w.url} />
        </div>
      </div>

      <div className={cn("pt-5", pad)}>
        <WebsiteDetailPreview website={w} />
        {w.status === "failed" && (
          <div className="mt-3 flex items-start gap-3 rounded-lg border border-ember/30 bg-ember-soft/40 px-3.5 py-3 text-[13px] leading-5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-ember" />
            <p className="flex-1">{w.statusMessage ?? "This page couldn't be read."}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                start(async () => {
                  await refetchWebsiteAction(w.id);
                  refresh();
                })
              }
            >
              Retry
            </Button>
          </div>
        )}
      </div>

      <section className={cn("pt-7", pad)}>
        <h3 className="mb-3 text-[13px] font-medium text-muted-foreground">Notes</h3>
        <NotesEditor id={w.id} initial={w.notes ?? ""} onSaved={refresh} />
      </section>

      <section className={cn("pt-7", pad)}>
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 text-[13px]">
          <span className="text-muted-foreground">Collection</span>
          <Select
            value={w.collectionId ?? "none"}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              start(async () => {
                try {
                  const result = await moveToCollectionAction([w.id], value === "none" ? null : value);
                  if (result.ok) refresh();
                  else toast.error(result.error);
                } catch {
                  toast.error("Couldn’t move the website. Try again.");
                }
              });
            }}
          >
            <SelectTrigger aria-label="Collection" className="h-8 w-full max-w-64">
              <SelectValue>
                {(v: string) => {
                  const c = data.collections.find((x) => x.id === v);
                  return c ? (
                    <span className="flex min-w-0 items-center gap-2">
                      <CollectionIcon color={c.color} /> <span className="truncate">{c.name}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">No collection</span>
                  );
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No collection</SelectItem>
              {data.collections.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <CollectionIcon color={c.color} /> <span className="truncate">{c.name}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground">Saved</span>
          <span className="tabular">{shortDate(w.createdAt)}</span>
        </div>
      </section>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this website?</AlertDialogTitle>
            <AlertDialogDescription>{w.title} and your notes about it will be removed. This can&apos;t be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                start(async () => {
                  await deleteWebsitesAction([w.id]);
                  toast.success("Deleted");
                  onDeleted();
                  router.refresh();
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function WebsiteDetailHeading({ website: w, as: Heading = "h2" }: {
  website: Pick<WebsiteDetailPayload["website"], "title" | "description">;
  as?: "h2" | "h3";
}) {
  return (
    <>
      <Heading className="text-2xl font-medium leading-tight tracking-[-0.025em] text-balance">{w.title}</Heading>
      {w.description && <p className="mt-2 text-[14px] leading-6 text-muted-foreground">{w.description}</p>}
    </>
  );
}

export function WebsiteDetailPreview({ website: w, priority = true }: {
  website: Pick<WebsiteDetailPayload["website"], "screenshotPath" | "ogImageUrl" | "title" | "domain" | "faviconUrl" | "status">;
  priority?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border p-1.5">
      <WebsiteThumb
        screenshotPath={w.screenshotPath}
        ogImageUrl={w.ogImageUrl}
        title={w.title}
        domain={w.domain}
        faviconUrl={w.faviconUrl}
        pending={w.status === "pending" && !w.screenshotPath}
        className="rounded-lg"
        priority={priority}
      />
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      className="h-9 px-3"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
      {copied ? "Copied" : "Copy URL"}
    </Button>
  );
}

function NotesEditor({ id, initial, onSaved }: { id: string; initial: string; onSaved: () => void }) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const last = useRef(initial);
  useEffect(() => {
    setValue(initial);
    last.current = initial;
  }, [initial, id]);

  const save = async () => {
    if (value === last.current) return;
    setState("saving");
    await updateWebsiteAction(id, { notes: value });
    last.current = value;
    setState("saved");
    onSaved();
    setTimeout(() => setState("idle"), 1500);
  };

  return (
    <div className="relative">
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        placeholder="What do you like about it? The layout, the type, the motion…"
        className="min-h-28 resize-y text-[14px] leading-6"
      />
      <span aria-live="polite" className="absolute bottom-2 right-3 text-[11px] text-muted-foreground">
        {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : ""}
      </span>
    </div>
  );
}

function EditForm({ website, onDone }: { website: WebsiteDetailPayload["website"]; onDone: () => void }) {
  const [title, setTitle] = useState(website.title);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateWebsiteAction(website.id, { title });
          if (!res.ok) toast.error(res.error);
          else onDone();
        });
      }}
    >
      <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" className="h-10 text-lg font-medium" autoFocus />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          Save
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function WebsiteDetailSkeleton() {
  return (
    <div className="grid gap-4 p-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="aspect-[16/10] w-full rounded-xl" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
