"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  FolderOpen,
  Library,
  Plus,
  Search,
  UserRound,
  Plug,
  Link2,
  ChevronDown,
} from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut, CommandDialog } from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { quickSearchAction, saveWebsiteAction } from "@/server/actions";
import { Favicon } from "@/components/library/website-visuals";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { cn } from "@/lib/utils";

type CollectionLite = { id: string; name: string; color: string };
type Ctx = { openQuickAdd: (opts?: { url?: string; collectionId?: string }) => void; openCommand: () => void };
const UiContext = createContext<Ctx>({ openQuickAdd: () => {}, openCommand: () => {} });
export const useAppUi = () => useContext(UiContext);

export function AppUiProvider({ collections, children }: { collections: CollectionLite[]; children: React.ReactNode }) {
  const [quickAdd, setQuickAdd] = useState<{ url?: string; collectionId?: string } | null>(null);
  const [command, setCommand] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommand((v) => !v);
      } else if (!typing && !e.metaKey && !e.ctrlKey && e.key === "n") {
        e.preventDefault();
        setQuickAdd({});
      } else if (!typing && e.key === "/") {
        e.preventDefault();
        setCommand(true);
      }
    };
    // Paste a link anywhere in the app to save it.
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      const text = e.clipboardData?.getData("text")?.trim();
      if (text && /^https?:\/\/\S+$/i.test(text)) setQuickAdd({ url: text });
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
    };
  }, []);

  return (
    <UiContext.Provider value={{ openQuickAdd: (o) => setQuickAdd(o ?? {}), openCommand: () => setCommand(true) }}>
      {children}
      <QuickAddDialog state={quickAdd} onClose={() => setQuickAdd(null)} collections={collections} />
      <CommandMenu open={command} onOpenChange={setCommand} onAdd={() => setQuickAdd({})} collections={collections} />
    </UiContext.Provider>
  );
}

function QuickAddDialog({
  state,
  onClose,
  collections,
}: {
  state: { url?: string; collectionId?: string } | null;
  onClose: () => void;
  collections: CollectionLite[];
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [collectionId, setCollectionId] = useState<string>("none");
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (state) {
      setUrl(state.url ?? "");
      setCollectionId(state.collectionId ?? "none");
      setNotes("");
      setError(null);
      setMore(false);
    }
  }, [state]);

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await saveWebsiteAction({
        url,
        notes,
        collectionId: collectionId === "none" ? null : collectionId,
      });
      if (!res.ok) return setError(res.error);
      onClose();
      if (res.data.duplicate) toast("Already in your library", { description: "Opened the saved copy." });
      else toast.success("Saved", { description: "Reading the page and capturing a preview." });
      router.push(`/app?w=${res.data.id}`, { scroll: false });
      router.refresh();
    });

  return (
    <Dialog open={!!state} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-[480px]">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle className="text-lg font-medium tracking-[-0.02em]">Save a website</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-3 px-5 pb-5 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste a link, like linear.app"
              aria-label="Website address"
              aria-invalid={!!error}
              className="h-11 pl-9 text-[15px]"
              inputMode="url"
              autoComplete="off"
            />
          </div>
          {error && <p className="text-[13px] text-destructive">{error}</p>}
          <Select value={collectionId} onValueChange={(v) => setCollectionId(v as string)}>
            <SelectTrigger className="h-9 w-full" aria-label="Collection">
              <SelectValue>
                {(v: string) => {
                  const c = collections.find((x) => x.id === v);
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
              {collections.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <CollectionIcon color={c.color} /> <span className="truncate">{c.name}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {more ? (
            <>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why are you saving this?" aria-label="Notes" className="min-h-20" />
            </>
          ) : (
            <button type="button" onClick={() => setMore(true)} className="flex items-center gap-1 justify-self-start text-[13px] text-muted-foreground hover:text-foreground">
              Add a note <ChevronDown className="size-3.5" />
            </button>
          )}
          <div className="mt-1 flex justify-end">
            <Button type="submit" disabled={pending || !url.trim()} className="h-9 px-4">
              {pending ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type Hit = Awaited<ReturnType<typeof quickSearchAction>>[number];

function CommandMenu({
  open,
  onOpenChange,
  onAdd,
  collections,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: () => void;
  collections: CollectionLite[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setHits([]);
      return;
    }
    const n = ++seq.current;
    setLoading(true);
    const t = setTimeout(async () => {
      const res = await quickSearchAction(q);
      if (n === seq.current) {
        setHits(res);
        setLoading(false);
      }
    }, 140);
    return () => clearTimeout(t);
  }, [query]);

  const go = useCallback(
    (href: string) => {
      onOpenChange(false);
      router.push(href, { scroll: false });
    },
    [onOpenChange, router],
  );

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Search your library" description="Search websites, collections and actions" className="sm:max-w-[600px]">
      <Command shouldFilter={false} className="rounded-xl">
        <CommandInput value={query} onValueChange={setQuery} placeholder="Search titles and notes…" />
        <CommandList className="max-h-[420px]">
          {query.trim() && !loading && hits.length === 0 && <CommandEmpty>Nothing in your library matches “{query}”.</CommandEmpty>}
          {hits.length > 0 && (
            <CommandGroup heading="Websites">
              {hits.map((h) => (
                <CommandItem key={h.id} value={h.id} onSelect={() => go(`?w=${h.id}`)} className="gap-3 py-2">
                  <Favicon src={h.faviconUrl} domain={h.domain} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px]">{h.title}</p>
                    <p className="truncate text-[12px] text-muted-foreground">{h.domain}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{h.matchedIn[0]}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {query.trim() && (
            <CommandGroup heading="More">
              <CommandItem value="search-all" onSelect={() => go(`/app/search?q=${encodeURIComponent(query)}`)}>
                <Search /> Search everything for “{query}”
                <CommandShortcut>
                  <ArrowRight className="size-3.5" />
                </CommandShortcut>
              </CommandItem>
            </CommandGroup>
          )}
          {!query.trim() && (
            <>
              <CommandGroup heading="Actions">
                <CommandItem
                  value="add"
                  onSelect={() => {
                    onOpenChange(false);
                    onAdd();
                  }}
                >
                  <Plus /> Save a website <CommandShortcut>N</CommandShortcut>
                </CommandItem>
              </CommandGroup>
              <CommandGroup heading="Go to">
                <CommandItem value="library" onSelect={() => go("/app")}>
                  <Library /> Library
                </CommandItem>
                <CommandItem value="collections" onSelect={() => go("/app/collections")}>
                  <FolderOpen /> Collections
                </CommandItem>
                <CommandItem value="connections" onSelect={() => go("/app/settings/mcp")}>
                  <Plug /> MCP
                </CommandItem>
                <CommandItem value="profile" onSelect={() => go("/app/settings/account")}>
                  <UserRound /> Profile
                </CommandItem>
              </CommandGroup>
              {collections.length > 0 && (
                <CommandGroup heading="Collections">
                  {collections.map((c) => (
                    <CommandItem key={c.id} value={`col-${c.id}`} onSelect={() => go(`/app/collections/${c.id}`)}>
                      <CollectionIcon color={c.color} className="mx-1" /> {c.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </>
          )}
        </CommandList>
        <div className={cn("flex items-center gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground")}>
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move
          </span>
          <span>
            <Kbd>↵</Kbd> to open
          </span>
          <span className="ml-auto">
            <Kbd>esc</Kbd> to close
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded border bg-muted px-1 font-sans text-[10.5px] font-medium text-muted-foreground", className)}>
      {children}
    </kbd>
  );
}
