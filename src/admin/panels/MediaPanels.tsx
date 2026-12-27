// Events & Memories manager, photo gallery, resume manager and media library.
import { useMemo, useRef, useState, type Dispatch, type DragEvent, type SetStateAction } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowLeftRight, CalendarDays, Download, Eye, FileText, Images, Plus, Star, Trash2, Upload, Search, EyeOff, Pencil, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Button, Card, EmptyState, Input, Modal, Select, Toggle, useConfirm, useToast } from "@/components/ui";
import { useCMS, uid, nowIso } from "@/lib/cms";
import { EVENT_CATEGORIES, type EventFile, type EventItem, type EventPhoto, type MediaAsset, type EventStatus } from "@/types";
import { dataUrlSize, downloadDataUrl, formatBytes, processImage, readAsDataUrl, validateFile } from "@/lib/files";
import { readResume } from "@/lib/pdf";
import { PdfPreview } from "@/components/ui/PdfPreview";
import { STARTER_PDF } from "@/data/defaults";
import { cn } from "@/utils/cn";
import { DataForm, FieldDef, ImageField, PanelHeader, StatusBadge, SubHeading, validateDraft } from "../shared";

/* =========================== EVENTS =========================== */

const newEvent = (): EventItem => ({
  id: uid("event"),
  title: "",
  description: "",
  date: new Date().toISOString().slice(0, 10),
  location: "",
  category: "Technology Conferences",
  status: "draft",
  showOnHome: false,
  cover: "",
  posters: [],
  certificates: [],
  photos: [],
  updatedAt: nowIso(),
});

const eventFields: FieldDef<EventItem>[] = [
  { key: "title", label: "Event title", type: "text", required: true, full: true, maxLength: 200 },
  { key: "date", label: "Event date", type: "date", required: true },
  { key: "category", label: "Category", type: "select", required: true, options: EVENT_CATEGORIES.map((c) => ({ value: c, label: c })) },
  { key: "location", label: "Location", type: "text", maxLength: 200 },
  { key: "description", label: "Description", type: "textarea", full: true, maxLength: 3000 },
  { key: "showOnHome", label: "Show in the homepage 'Events' section", type: "bool", full: true },
];

export function EventsPanel() {
  const { draft, update } = useCMS();
  const toast = useToast();
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatus | "all">("all");
  const { ask, dialog } = useConfirm();

  const events = useMemo(
    () =>
      [...draft.events]
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .filter((e) => statusFilter === "all" || e.status === statusFilter)
        .filter((e) => !query || `${e.title} ${e.category} ${e.location}`.toLowerCase().includes(query.toLowerCase())),
    [draft.events, query, statusFilter],
  );

  const saveEvent = async (ev: EventItem, status?: EventStatus) => {
    const finalEv: EventItem = { ...ev, status: status ?? ev.status, updatedAt: nowIso() };
    const exists = draft.events.some((x) => x.id === ev.id);
    await update(
      `${exists ? "Updated" : "Created"} event: ${finalEv.title}${finalEv.status === "published" && (!exists || draft.events.find((x) => x.id === ev.id)?.status !== "published") ? " (published)" : ""}`,
      (d) => {
        d.events = exists ? d.events.map((x) => (x.id === ev.id ? finalEv : x)) : [...d.events, finalEv];
      },
    );
    setEditing(finalEv);
    return finalEv;
  };

  const setStatus = async (ev: EventItem, status: EventStatus) => {
    await update(`Set event "${ev.title}" to ${status}`, (d) => {
      d.events = d.events.map((x) => (x.id === ev.id ? { ...x, status, updatedAt: nowIso() } : x));
    });
    toast.success(`Event is now ${status}.`);
  };

  const remove = async (ev: EventItem) => {
    const ok = await ask(`Delete "${ev.title}" and its ${ev.photos.length} photo(s)? This cannot be undone.`, { title: "Delete event?", confirmLabel: "Delete event" });
    if (!ok) return;
    await update(`Deleted event: ${ev.title}`, (d) => {
      d.events = d.events.filter((x) => x.id !== ev.id);
    });
    toast.success("Event deleted.");
  };

  if (editing) {
    return (
      <>
        <EventEditor
          key={editing.id}
          initial={editing}
          isNew={!draft.events.some((x) => x.id === editing.id)}
          onBack={() => setEditing(null)}
          onSave={saveEvent}
        />
        {dialog}
      </>
    );
  }

  const counts = {
    all: draft.events.length,
    published: draft.events.filter((e) => e.status === "published").length,
    draft: draft.events.filter((e) => e.status === "draft").length,
    archived: draft.events.filter((e) => e.status === "archived").length,
  };

  return (
    <>
      <PanelHeader
        title="Events & Memories"
        description="Create events, upload photographs, and publish them. Published events appear automatically in the public gallery."
        actions={<Button onClick={() => setEditing(newEvent())} icon={<Plus className="h-4 w-4" />}>New event</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["all", "published", "draft", "archived"] as const).map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)} className={cn("rounded-2xl border p-4 text-left transition", statusFilter === s ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--accent)]/50")}>
            <p className="text-2xl font-semibold text-[var(--fg)]">{counts[s]}</p>
            <p className="text-xs capitalize text-[var(--muted)]">{s === "all" ? "All events" : s}</p>
          </button>
        ))}
      </div>

      <div className="mb-5 relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <Input className="pl-9" placeholder="Search events by title, category or location…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search events" />
      </div>

      {events.length === 0 ? (
        <EmptyState icon={<Images className="h-8 w-8" />} title={draft.events.length ? "No events match your filters" : "No events yet"} description={draft.events.length ? "Try a different search or status." : "Create your first event and upload its photographs."}
          action={!draft.events.length ? <Button onClick={() => setEditing(newEvent())} icon={<Plus className="h-4 w-4" />}>Create event</Button> : undefined} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((ev) => (
            <Card key={ev.id} className="flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] bg-[var(--surface)]">
                {(ev.cover || ev.photos[0]?.thumb) ? <img src={ev.cover || ev.photos[0].thumb} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[var(--muted)]"><Images className="h-8 w-8" /></div>}
                <div className="absolute top-2 left-2"><StatusBadge status={ev.status} /></div>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-xs text-[var(--accent)]">{ev.category}</p>
                <h3 className="line-clamp-2 font-semibold text-[var(--fg)]">{ev.title || "Untitled event"}</h3>
                <p className="flex items-center gap-2 text-xs text-[var(--muted)]"><CalendarDays className="h-3.5 w-3.5" />{ev.date || "No date"} · {ev.photos.length} photo(s)</p>
                <p className="text-[11px] text-[var(--muted)]">Last modified {new Date(ev.updatedAt).toLocaleString()}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <Button size="sm" variant="secondary" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEditing(ev)}>Edit</Button>
                  {ev.status === "published" ? (
                    <Button size="sm" variant="secondary" icon={<EyeOff className="h-3.5 w-3.5" />} onClick={() => setStatus(ev, "draft")}>Unpublish</Button>
                  ) : (
                    <Button size="sm" variant="secondary" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => setStatus(ev, "published")} disabled={!ev.title || !ev.date}>Publish</Button>
                  )}
                  {ev.status === "published" && <a href={`#/event/${encodeURIComponent(ev.id)}`} className="inline-flex h-8 items-center rounded-[var(--btn-radius)] px-3 text-xs text-[var(--accent)] hover:underline">View live</a>}
                  <Button size="sm" variant="ghost" className="text-red-500" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => remove(ev)}>Delete</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {dialog}
    </>
  );
}

function EventEditor({ initial, isNew, onBack, onSave }: { initial: EventItem; isNew: boolean; onBack: () => void; onSave: (e: EventItem, status?: EventStatus) => Promise<EventItem> }) {
  const toast = useToast();
  const [draft, setDraft] = useState<EventItem>(initial);
  const [tab, setTab] = useState<"details" | "photos" | "files">("details");
  const [saving, setSaving] = useState(false);

  const trySave = async (status?: EventStatus) => {
    const errs = validateDraft(draft, eventFields);
    if (Object.keys(errs).length) {
      setTab("details");
      toast.error(Object.values(errs)[0]);
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave(draft, status);
      setDraft(saved);
      toast.success(status === "published" ? "Event published. It is now live on your website." : status === "draft" ? "Saved as draft." : "Event saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the event.");
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "details", label: "Details" },
    { id: "photos", label: `Photographs (${draft.photos.length})` },
    { id: "files", label: "Posters & certificates" },
  ] as const;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button onClick={onBack} className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)]"><ArrowLeft className="h-4 w-4" /> Back to events</button>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={draft.status} />
          <Button variant="secondary" loading={saving} onClick={() => trySave("draft")}>Save as draft</Button>
          {draft.status === "published" ? (
            <Button variant="secondary" loading={saving} onClick={() => trySave("draft")}>Unpublish</Button>
          ) : (
            <Button loading={saving} onClick={() => trySave("published")}>Publish</Button>
          )}
          {draft.status === "published" && <Button variant="ghost" onClick={() => trySave()}>Save changes</Button>}
          {draft.status !== "archived" && <Button variant="ghost" onClick={() => trySave("archived")}>Archive</Button>}
        </div>
      </div>
      <PanelHeader title={draft.title || (isNew ? "New event" : "Edit event")} description={`Last modified ${new Date(draft.updatedAt).toLocaleString()}`} />

      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto border-b border-[var(--line)]" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("relative shrink-0 px-4 py-3 text-sm transition", tab === t.id ? "text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]")}>
            {t.label}
            {tab === t.id && <motion.span layoutId="event-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-gradient-to-r from-[var(--accent)] to-[var(--primary)]" />}
          </button>
        ))}
      </div>

      {tab === "details" && (
        <Card className="p-6">
          <DataForm<EventItem>
            key={`details-${draft.id}`}
            initial={draft}
            fields={eventFields}
            onDraftChange={(d) => setDraft((prev) => ({ ...prev, ...d }))}
            onSubmit={() => trySave()}
            submitLabel="Save details"
            saving={saving}
          />
        </Card>
      )}
      {tab === "photos" && <PhotosTab draft={draft} setDraft={setDraft} />}
      {tab === "files" && (
        <div className="space-y-6">
          <Card className="p-6">
            <SubHeading title="Cover photograph" description="Used on event cards. If empty, the featured photograph is used." />
            <ImageField value={draft.cover} label="Cover photograph" onChange={(v) => setDraft((d) => ({ ...d, cover: v }))} />
          </Card>
          <Card className="p-6">
            <FileList title="Event posters" files={draft.posters} onChange={(files) => setDraft((d) => ({ ...d, posters: files }))} />
          </Card>
          <Card className="p-6">
            <FileList title="Certificates" files={draft.certificates} onChange={(files) => setDraft((d) => ({ ...d, certificates: files }))} />
          </Card>
        </div>
      )}
    </>
  );
}

function FileList({ title, files, onChange }: { title: string; files: EventFile[]; onChange: (f: EventFile[]) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { ask, dialog } = useConfirm();
  const inputRef = useRef<HTMLInputElement>(null);
  const add = async (list: File[]) => {
    setBusy(true);
    const out: EventFile[] = [];
    for (const f of list) {
      const err = validateFile(f, "image+pdf");
      if (err) { toast.error(err); continue; }
      try {
        const src = f.type === "application/pdf" ? await readAsDataUrl(f) : (await processImage(f)).src;
        out.push({ id: uid("file"), name: f.name, src, type: f.type });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed.");
      }
    }
    onChange([...files, ...out]);
    setBusy(false);
    if (out.length) toast.success(`${out.length} file(s) added.`);
  };
  return (
    <div className="space-y-4">
      <SubHeading title={title} description="Images or PDF files. Stored in the browser with the event." actions={<Button size="sm" variant="secondary" loading={busy} icon={<Upload className="h-3.5 w-3.5" />} onClick={() => inputRef.current?.click()}>Upload</Button>} />
      <input ref={inputRef} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { const fs = Array.from(e.target.files ?? []); if (fs.length) add(fs); e.target.value = ""; }} />
      {files.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--muted)]">No files added.</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-3 py-3">
              {f.type.startsWith("image/") ? <img src={f.src} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--accent)]"><FileText className="h-5 w-5" /></span>}
              <div className="min-w-0 flex-1"><p className="truncate text-sm text-[var(--fg)]">{f.name}</p><p className="text-xs text-[var(--muted)]">{f.type} · {formatBytes(dataUrlSize(f.src))}</p></div>
              <Button size="sm" variant="ghost" icon={<Download className="h-3.5 w-3.5" />} onClick={() => downloadDataUrl(f.src, f.name, f.type)}>Download</Button>
              <Button size="sm" variant="ghost" className="text-red-500" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={async () => { if (await ask(`Remove "${f.name}"?`, { title: "Remove file?", confirmLabel: "Remove" })) onChange(files.filter((x) => x.id !== f.id)); }}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </div>
  );
}

function PhotosTab({ draft, setDraft }: { draft: EventItem; setDraft: Dispatch<SetStateAction<EventItem>> }) {
  const toast = useToast();
  const { ask, dialog } = useConfirm();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const dragFrom = useRef<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceIndex = useRef<number | null>(null);
  const [over, setOver] = useState(false);

  const setPhotos = (fn: (p: EventPhoto[]) => EventPhoto[]) => setDraft((d) => ({ ...d, photos: fn(d.photos) }));

  const addFiles = async (files: File[]) => {
    const valid = files.filter((f) => {
      const err = validateFile(f, "image");
      if (err) toast.error(err);
      return !err;
    });
    if (!valid.length) return;
    setProgress({ done: 0, total: valid.length });
    const added: EventPhoto[] = [];
    for (let i = 0; i < valid.length; i++) {
      try {
        const p = await processImage(valid[i]);
        added.push({ id: uid("photo"), src: p.src, thumb: p.thumb, caption: "", alt: valid[i].name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "), featured: false, width: p.width, height: p.height });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed.");
      }
      setProgress({ done: i + 1, total: valid.length });
    }
    setPhotos((p) => {
      const next = [...p, ...added];
      if (!next.some((x) => x.featured) && next[0]) next[0] = { ...next[0], featured: true };
      return next;
    });
    setProgress(null);
    if (added.length) toast.success(`${added.length} photograph(s) added. Remember to save.`);
  };

  const replaceFile = async (file: File, index: number) => {
    const err = validateFile(file, "image");
    if (err) return toast.error(err);
    setProgress({ done: 0, total: 1 });
    try {
      const p = await processImage(file);
      setPhotos((list) => list.map((x, i) => (i === index ? { ...x, src: p.src, thumb: p.thumb, width: p.width, height: p.height } : x)));
      toast.success("Photograph replaced.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Replace failed.");
    } finally {
      setProgress(null);
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= draft.photos.length || from === to) return;
    setPhotos((list) => {
      const next = [...list];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m);
      return next;
    });
  };

  const onDrop = (e: DragEvent, to: number) => {
    e.preventDefault();
    setOverIndex(null);
    if (dragFrom.current !== null) move(dragFrom.current, to);
    dragFrom.current = null;
  };

  const onFilesDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (dragFrom.current !== null) return;
    addFiles(Array.from(e.dataTransfer.files ?? []));
  };

  const update = (id: string, patch: Partial<EventPhoto>) => setPhotos((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const setFeatured = (id: string) => setPhotos((list) => list.map((x) => ({ ...x, featured: x.id === id })));
  const remove = async (p: EventPhoto) => {
    if (await ask("This photograph will be removed from the event gallery.", { title: "Delete photograph?", confirmLabel: "Delete" })) {
      setPhotos((list) => {
        const next = list.filter((x) => x.id !== p.id);
        if (p.featured && next[0]) next[0] = { ...next[0], featured: true };
        return next;
      });
    }
  };

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onFilesDrop}
        className={cn("flex flex-col items-center gap-3 rounded-2xl border border-dashed p-8 text-center transition", over ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--line)] bg-[var(--surface)]")}
      >
        <Upload className="h-7 w-7 text-[var(--accent)]" />
        <p className="text-sm text-[var(--fg)]">Drag and drop photographs here, or select multiple files</p>
        <p className="text-xs text-[var(--muted)]">JPEG, PNG, WebP or GIF · up to 15 MB each · images are compressed and thumbnails are generated automatically</p>
        <Button size="sm" variant="secondary" onClick={() => addRef.current?.click()} loading={!!progress} icon={<Plus className="h-3.5 w-3.5" />}>
          {progress ? `Processing ${progress.done} of ${progress.total}…` : "Select photographs"}
        </Button>
        {progress && (
          <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-[var(--bg)]" role="progressbar" aria-valuenow={Math.round((progress.done / progress.total) * 100)}>
            <motion.div className="h-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]" animate={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </div>
        )}
        <input ref={addRef} type="file" multiple accept="image/*" className="hidden" onChange={(e) => { const fs = Array.from(e.target.files ?? []); if (fs.length) addFiles(fs); e.target.value = ""; }} />
      </div>

      <input ref={replaceRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f && replaceIndex.current !== null) replaceFile(f, replaceIndex.current); e.target.value = ""; }} />

      {draft.photos.length === 0 ? (
        <p className="text-center text-sm text-[var(--muted)]">No photographs yet.</p>
      ) : (
        <>
          <p className="flex items-center gap-2 text-xs text-[var(--muted)]"><ArrowLeftRight className="h-3.5 w-3.5" /> Drag photographs to reorder, or use the arrow buttons. The star marks the featured photograph (used as a cover if no cover is set).</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {draft.photos.map((p, i) => (
              <li
                key={p.id}
                draggable
                onDragStart={() => (dragFrom.current = i)}
                onDragEnd={() => { dragFrom.current = null; setOverIndex(null); }}
                onDragOver={(e) => { e.preventDefault(); setOverIndex(i); }}
                onDrop={(e) => onDrop(e, i)}
                className={cn("flex flex-col overflow-hidden rounded-2xl border bg-[var(--card-bg)] transition", overIndex === i ? "border-[var(--accent)]" : "border-[var(--line)]")}
              >
                <div className="relative aspect-[4/3] cursor-grab bg-[var(--surface)]">
                  <img src={p.thumb || p.src} alt={p.alt} className="h-full w-full object-cover" draggable={false} />
                  <span className="absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">#{i + 1}</span>
                  {p.featured && <span className="absolute top-2 right-2"><Badge>Featured</Badge></span>}
                </div>
                <div className="space-y-2.5 p-3">
                  <Input value={p.caption} placeholder="Caption" maxLength={200} onChange={(e) => update(p.id, { caption: e.target.value })} aria-label={`Caption for photo ${i + 1}`} />
                  <Input value={p.alt} placeholder="Alt text (describe the photo)" maxLength={200} onChange={(e) => update(p.id, { alt: e.target.value })} aria-label={`Alt text for photo ${i + 1}`} />
                  <div className="flex flex-wrap items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move earlier"><ChevronLeft className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => move(i, i + 1)} disabled={i === draft.photos.length - 1} aria-label="Move later"><ChevronRight className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setFeatured(p.id)} disabled={p.featured} icon={<Star className={cn("h-3.5 w-3.5", p.featured && "fill-current text-amber-400")} />}>{p.featured ? "Featured" : "Feature"}</Button>
                    <Button size="sm" variant="ghost" onClick={() => { replaceIndex.current = i; replaceRef.current?.click(); }}>Replace</Button>
                    <Button size="sm" variant="ghost" className="ml-auto text-red-500" onClick={() => remove(p)} aria-label="Delete photograph"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {dialog}
    </div>
  );
}

/* =========================== GALLERY =========================== */

export function GalleryPanel() {
  const { draft, update } = useCMS();
  const [eventId, setEventId] = useState("all");
  const { ask, dialog } = useConfirm();
  const toast = useToast();
  const all = draft.events.flatMap((e) => e.photos.map((p) => ({ ...p, eventId: e.id, eventTitle: e.title })));
  const list = eventId === "all" ? all : all.filter((p) => p.eventId === eventId);

  const deletePhoto = async (eventIdOf: string, photoId: string) => {
    if (!(await ask("Delete this photograph from its event?", { title: "Delete photograph?", confirmLabel: "Delete" }))) return;
    await update("Deleted event photograph", (d) => {
      d.events = d.events.map((e) => (e.id === eventIdOf ? { ...e, photos: e.photos.filter((p) => p.id !== photoId) } : e));
    });
    toast.success("Photograph deleted.");
  };

  return (
    <>
      <PanelHeader title="Photo Gallery" description="Every event photograph in one place. Feature a photograph, or delete it. Edit captions and order in Events & Memories." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Select value={eventId} onChange={(e) => setEventId(e.target.value)} className="w-full sm:w-72" aria-label="Filter by event">
          <option value="all">All events ({all.length} photos)</option>
          {draft.events.map((e) => <option key={e.id} value={e.id}>{e.title || "Untitled"} ({e.photos.length})</option>)}
        </Select>
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<Images className="h-8 w-8" />} title="No photographs" description="Upload photographs to an event in Events & Memories to see them here." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <div key={p.id} className="group relative overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
              <a href={p.src} target="_blank" rel="noopener noreferrer" className="block w-full" aria-label="Open full-size photograph">
                <img src={p.thumb || p.src} alt={p.alt} loading="lazy" className="aspect-square w-full object-cover" />
              </a>
              <div className="p-2">
                <p className="truncate text-xs text-[var(--fg)]">{p.eventTitle}</p>
                <p className="truncate text-[11px] text-[var(--muted)]">{p.caption || "No caption"}</p>
              </div>
              <div className="absolute top-2 right-2 flex gap-1">
                {p.featured && <Badge>Featured</Badge>}
              </div>
              <button onClick={() => deletePhoto(p.eventId, p.id)} className="absolute bottom-12 right-2 hidden h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white group-hover:flex" aria-label="Delete photograph"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      )}
      {dialog}
    </>
  );
}

/* =========================== RESUME =========================== */

export function ResumePanel() {
  const { draft, update, db } = useCMS();
  const toast = useToast();
  const { ask, dialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const r = draft.resume;

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const dataUrl = await readResume(file);
      await update(r.dataUrl ? "Replaced resume PDF" : "Uploaded resume PDF", (d) => {
        d.resume = { ...d.resume, dataUrl, fileName: file.name, size: file.size, updatedAt: nowIso() };
      });
      setPreview(true);
      toast.success(db?.autoPublish ? "Resume saved and published in this browser." : "Resume saved in your draft.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const setOption = async (key: "showDownload" | "requireUnlock", value: boolean) => {
    const setting = key === "showDownload" ? "resume download" : "resume blur";
    try {
      await update(`${value ? "Enabled" : "Disabled"} ${setting}`, (d) => { d.resume[key] = value; });
      toast.success("Resume settings saved.");
    } catch {
      toast.error("Unable to save resume settings in this browser.");
    }
  };

  const removeResume = async () => {
    if (!(await ask("The resume will be removed from the website. You can upload a new one at any time.", { title: "Delete resume?", confirmLabel: "Delete resume" }))) return;
    await update("Deleted resume PDF", (d) => {
      d.resume = { ...d.resume, dataUrl: "", fileName: "", size: 0, updatedAt: nowIso() };
    });
    toast.success("Resume removed.");
  };

  return (
    <>
      <PanelHeader title="Resume Management" description="Upload and preview your PDF here. The blur and download settings apply to the public resume only." />
      <div className="grid items-start gap-6 min-[1150px]:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Card className="min-w-0 space-y-6 p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] text-white"><FileText className="h-6 w-6" /></span>
            <div className="min-w-0">
              <p className="line-clamp-2 break-words font-medium text-[var(--fg)]" title={r.fileName}>{r.fileName || "No resume uploaded"}</p>
              <p className="text-xs text-[var(--muted)]">{r.dataUrl ? formatBytes(r.size) : "Upload a PDF (max 10 MB)"}{r.dataUrl && r.updatedAt && ` · Last updated ${new Date(r.updatedAt).toLocaleString()}`}</p>
            </div>
          </div>
          {r.dataUrl === STARTER_PDF && <p className="text-sm leading-relaxed text-[var(--muted)]">This starter PDF uses the original education, skills and certification details. Replace it with your own PDF, up to 10 MB.</p>}
          <input ref={inputRef} aria-label="Choose resume PDF" type="file" accept="application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2 max-sm:[&>button]:h-10 max-sm:[&>button]:px-3 max-sm:[&>button]:text-xs">
            <Button loading={busy} icon={<Upload className="h-4 w-4" />} onClick={() => inputRef.current?.click()}>{r.dataUrl ? "Replace PDF" : "Upload PDF"}</Button>
            {r.dataUrl && <Button variant="secondary" icon={<Eye className="h-4 w-4" />} onClick={() => setPreview((v) => !v)}>{preview ? "Hide preview" : "Preview"}</Button>}
            {r.dataUrl && <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => downloadDataUrl(r.dataUrl, r.fileName)}>Download</Button>}
            {r.dataUrl && <Button variant="ghost" className="text-red-500" disabled={busy} icon={<Trash2 className="h-4 w-4" />} onClick={removeResume}>Delete</Button>}
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] p-4">
            <div>
              <p className="text-sm font-medium text-[var(--fg)]">Blur until unlocked</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">Visitors click once to view the resume. This is a visual reveal, not password protection.</p>
            </div>
            <Toggle checked={r.requireUnlock} label="Blur until unlocked" onChange={(v) => setOption("requireUnlock", v)} />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] p-4">
            <div>
              <p className="text-sm font-medium text-[var(--fg)]">Show download button</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">Show download and open-in-new-tab buttons when the public resume is visible.</p>
            </div>
            <Toggle checked={r.showDownload} label="Show download button" onChange={(v) => setOption("showDownload", v)} />
          </div>
          {r.dataUrl && db?.autoPublish && draft.sections.some((s) => s.id === "resume" && s.visible) && <a href="#resume" className="inline-flex text-sm font-medium text-[var(--accent)] hover:underline">View public resume</a>}
        </Card>
        <Card className="min-w-0 overflow-hidden p-0">
          {r.dataUrl && preview ? (
            <PdfPreview key={r.updatedAt} dataUrl={r.dataUrl} />
          ) : (
            <div className="flex h-[300px] items-center justify-center p-6 text-center text-sm text-[var(--muted)]">{r.dataUrl ? "Preview hidden." : "No resume to preview."}</div>
          )}
        </Card>
      </div>
      {dialog}
    </>
  );
}

/* =========================== MEDIA LIBRARY =========================== */

/** Finds every place in the draft content that references a given data URL. */
export function findUsages(value: unknown, target: string, path = ""): string[] {
  if (typeof value === "string") return value === target ? [path] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => findUsages(v, target, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => findUsages(v, target, path ? `${path}.${k}` : k));
  }
  return [];
}

function prettyPath(p: string): string {
  return p
    .replace(/^events\[(\d+)\]/, (_, i) => `Event #${Number(i) + 1}`)
    .replace(/^projects\[(\d+)\]/, (_, i) => `Project #${Number(i) + 1}`)
    .replace(/^certifications\[(\d+)\]/, (_, i) => `Certification #${Number(i) + 1}`)
    .replace(/^skills\[(\d+)\]/, (_, i) => `Skill #${Number(i) + 1}`)
    .replace(/^socials\[(\d+)\]/, (_, i) => `Social link #${Number(i) + 1}`)
    .replace(/^experience\[(\d+)\]/, (_, i) => `Timeline #${Number(i) + 1}`)
    .replace(/^about\.images\[(\d+)\]/, (_, i) => `About image #${Number(i) + 1}`)
    .replace(/\.photos\[(\d+)\]\.(\w+)/, (_, i, k) => ` › photo #${Number(i) + 1} (${k})`)
    .replace(/\.(\w+)\[(\d+)\]/g, (_, k, i) => ` › ${k} #${Number(i) + 1}`)
    .replace(/\./g, " › ");
}

export function MediaPanel() {
  const { db, draft, mutate } = useCMS();
  const toast = useToast();
  const { ask, dialog } = useConfirm();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | "image" | "document">("all");
  const [busy, setBusy] = useState(false);
  const [usageFor, setUsageFor] = useState<MediaAsset | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const media = db?.media ?? [];

  const usages = (m: MediaAsset) => findUsages(draft, m.dataUrl).map(prettyPath);

  const upload = async (files: File[]) => {
    setBusy(true);
    const added: MediaAsset[] = [];
    for (const f of files) {
      const err = validateFile(f, "image+pdf");
      if (err) { toast.error(err); continue; }
      try {
        const name = f.name.replace(/\.[^.]+$/, "");
        if (f.type === "application/pdf") {
          const dataUrl = await readAsDataUrl(f);
          added.push({ id: uid("media"), name, type: "document", mime: f.type, size: f.size, width: 0, height: 0, dataUrl, createdAt: nowIso() });
        } else {
          const p = await processImage(f);
          added.push({ id: uid("media"), name, type: "image", mime: p.src.slice(5, p.src.indexOf(";")), size: p.size, width: p.width, height: p.height, dataUrl: p.src, createdAt: nowIso() });
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed.");
      }
    }
    if (added.length) {
      await mutate("Uploaded media: " + added.map((a) => a.name).join(", ").slice(0, 120), (next) => {
        next.media = [...added, ...next.media];
      }, "none");
      toast.success(`${added.length} file(s) added to the media library.`);
    }
    setBusy(false);
  };

  const rename = (m: MediaAsset, name: string) => {
    if (!name.trim() || name === m.name) return;
    mutate(`Renamed media to "${name}"`, (next) => {
      next.media = next.media.map((x) => (x.id === m.id ? { ...x, name: name.trim().slice(0, 120) } : x));
    }, "none");
  };

  const remove = async (m: MediaAsset) => {
    const used = usages(m);
    if (used.length) {
      setUsageFor(m);
      return;
    }
    if (!(await ask(`"${m.name}" will be removed from the media library.`, { title: "Delete media?", confirmLabel: "Delete" }))) return;
    await mutate(`Deleted media: ${m.name}`, (next) => {
      next.media = next.media.filter((x) => x.id !== m.id);
    }, "none");
    toast.success("Media deleted.");
  };

  const filtered = media.filter((m) => (type === "all" || m.type === type) && (!query || m.name.toLowerCase().includes(query.toLowerCase())));
  const totalBytes = media.reduce((s, m) => s + m.size, 0);

  return (
    <>
      <PanelHeader title="Media Library" description={`${media.length} file(s) · ${formatBytes(totalBytes)}. Reuse images across sections with the "Library" button in any image field.`}
        actions={<Button loading={busy} icon={<Upload className="h-4 w-4" />} onClick={() => inputRef.current?.click()}>Upload files</Button>} />
      <input ref={inputRef} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { const fs = Array.from(e.target.files ?? []); if (fs.length) upload(fs); e.target.value = ""; }} />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <Input className="pl-9" placeholder="Search media…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search media" />
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="sm:w-48" aria-label="Filter by type">
          <option value="all">All types</option>
          <option value="image">Images</option>
          <option value="document">Documents (PDF)</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Images className="h-8 w-8" />} title="No media files" description="Upload images or PDFs. They can be reused in many sections." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((m) => {
            const count = usages(m).length;
            return (
              <Card key={m.id} className="flex flex-col overflow-hidden">
                <div className="aspect-square bg-[var(--surface)]">
                  {m.type === "image" ? <img src={m.dataUrl} alt={m.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[var(--accent)]"><FileText className="h-10 w-10" /></div>}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <input
                    defaultValue={m.name}
                    key={m.name}
                    onBlur={(e) => rename(m, e.target.value)}
                    className="w-full truncate rounded-md bg-transparent px-1 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface)] focus:bg-[var(--surface)] focus:outline-none"
                    aria-label="Media title"
                  />
                  <p className="text-[11px] text-[var(--muted)]">
                    {m.type === "image" ? `${m.width}×${m.height} · ` : "PDF · "}{formatBytes(m.size)}
                  </p>
                  <button onClick={() => setUsageFor(m)} className={cn("text-left text-[11px] hover:underline", count ? "text-[var(--accent)]" : "text-[var(--muted)]")}>
                    {count ? `Used in ${count} place${count > 1 ? "s" : ""}` : "Not used"}
                  </button>
                  <div className="mt-auto flex gap-1 pt-1">
                    <Button size="sm" variant="ghost" className="flex-1" onClick={() => setUsageFor(m)}>Details</Button>
                    <Button size="sm" variant="ghost" className="text-red-500" onClick={() => remove(m)} aria-label="Delete media"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!usageFor} onClose={() => setUsageFor(null)} title={usageFor?.name ?? "Media"} size="lg"
        footer={<><Button variant="secondary" onClick={() => setUsageFor(null)}>Close</Button>{usageFor && <Button variant="danger" disabled={usages(usageFor).length > 0} onClick={() => { const m = usageFor; setUsageFor(null); remove(m); }}>Delete</Button>}</>}>
        {usageFor && (
          <div className="space-y-4">
            {usageFor.type === "image" ? <img src={usageFor.dataUrl} alt={usageFor.name} className="max-h-72 w-full rounded-xl object-contain bg-[var(--surface)]" /> : <p className="text-sm text-[var(--muted)]">PDF document</p>}
            <p className="text-xs text-[var(--muted)]">{usageFor.type === "image" ? `${usageFor.width}×${usageFor.height} px · ` : ""}{formatBytes(usageFor.size)} · Added {new Date(usageFor.createdAt).toLocaleString()}</p>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-[var(--fg)]">Where this file is used</h4>
              {usages(usageFor).length === 0 ? (
                <p className="text-sm text-[var(--muted)]">Not used on the website. It can be deleted safely.</p>
              ) : (
                <>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--muted)]">{usages(usageFor).map((u) => <li key={u}>{u}</li>)}</ul>
                  <p className="mt-3 text-xs text-amber-500">Remove this file from those sections first, then delete it from the library.</p>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
      {dialog}
    </>
  );
}

