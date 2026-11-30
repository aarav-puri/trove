"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveWebsiteAction } from "@/server/actions";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";

export function SaveForm({ url: initialUrl, title: initialTitle, collections }: { url: string; title: string; collections: { id: string; name: string; color: string }[] }) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState(initialTitle);
  const [notes, setNotes] = useState("");
  const [collectionId, setCollectionId] = useState("none");
  const [saved, setSaved] = useState<{ id: string; duplicate: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (saved) {
    return (
      <div className="mt-16 text-center">
        <CheckCircle2 className="mx-auto size-10 text-ember" strokeWidth={1.5} />
        <h1 className="mt-4 text-xl font-medium tracking-[-0.02em]">{saved.duplicate ? "Already in your library" : "Saved to Trove"}</h1>
        <p className="mt-1 text-[14px] text-muted-foreground">{saved.duplicate ? "Nothing changed." : "Reading the page and capturing a preview now."}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button nativeButton={false} variant="outline" render={<Link href={`/app/w/${saved.id}`} target="_blank" />}>
            Open in Trove
          </Button>
          <Button onClick={() => window.close()}>Close</Button>
        </div>
      </div>
    );
  }
  return (
    <form
      className="mt-6 grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const res = await saveWebsiteAction({
            url,
            title: title || undefined,
            notes,
            collectionId: collectionId === "none" ? null : collectionId,
          });
          if (!res.ok) setError(res.error);
          else setSaved(res.data);
        });
      }}
    >
      <h1 className="text-xl font-medium tracking-[-0.02em]">Save this page</h1>
      <Input value={url} onChange={(e) => setUrl(e.target.value)} aria-label="URL" className="h-10" />
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional, we'll read it from the page)" aria-label="Title" className="h-10" />
      <Select value={collectionId} onValueChange={(v) => setCollectionId(v as string)}>
        <SelectTrigger className="h-10 w-full" aria-label="Collection">
          <SelectValue>{(v: string) => collections.find((c) => c.id === v)?.name ?? "No collection"}</SelectValue>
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
      <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What do you like about it?" aria-label="Notes" className="min-h-24" autoFocus />
      {error && <p className="text-[13px] text-destructive">{error}</p>}
      <Button type="submit" disabled={pending || !url} className="h-10">
        {pending ? "Saving…" : "Save to Trove"}
      </Button>
    </form>
  );
}
