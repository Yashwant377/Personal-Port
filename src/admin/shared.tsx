// Reusable admin building blocks: schema-driven forms, collection editor, image uploaders.
import { useId, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ImagePlus, Images, Pencil, Plus, Search, Trash2, Upload, X, Eye, EyeOff, FileText } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, Select, Textarea, Toggle, useConfirm, useToast } from "@/components/ui";
import { useCMS } from "@/lib/cms";
import { formatBytes, processImage, readAsDataUrl, validateFile, type FileKind } from "@/lib/files";
import type { BaseItem, WorkflowStep } from "@/types";
import { WorkflowEditor } from "./WorkflowEditor";
import { cn } from "@/utils/cn";
import { isWebUrl } from "@/lib/social";

export const isUrl = isWebUrl;
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

export function PanelHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-[var(--muted)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SubHeading({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-[var(--fg)]">{title}</h2>
        {description && <p className="text-sm text-[var(--muted)]">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

/* ---------- Field definitions ---------- */
export type FieldType = "text" | "textarea" | "url" | "email" | "date" | "select" | "tags" | "lines" | "bool" | "image" | "images" | "color" | "number" | "workflow";

export interface FieldDef<T> {
  key: keyof T & string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  full?: boolean;
  accept?: FileKind;
  maxLength?: number;
  min?: number;
  max?: number;
}

function isEmptyValue(v: unknown) {
  if (v === undefined || v === null) return true;
  if (typeof v === "string") return v.trim() === "";
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

export function validateDraft<T>(draft: T, fields: FieldDef<T>[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = draft[f.key] as unknown;
    if (f.required && isEmptyValue(v)) errors[f.key] = `${f.label} is required.`;
    else if (f.type === "url" && typeof v === "string" && v.trim() && !isUrl(v)) errors[f.key] = "Enter a full URL starting with https://";
    else if (f.type === "email" && typeof v === "string" && v.trim() && !isEmail(v)) errors[f.key] = "Enter a valid email address.";
    else if (f.maxLength && typeof v === "string" && v.length > f.maxLength) errors[f.key] = `Maximum ${f.maxLength} characters.`;
  }
  return errors;
}

/* ---------- Tag / line list input (keeps typed text while editing) ---------- */
export function ListInput({ value, onChange, multiline, placeholder, id }: { value: string[]; onChange: (v: string[]) => void; multiline?: boolean; placeholder?: string; id?: string }) {
  const sep = multiline ? "\n" : ",";
  const [text, setText] = useState(value.join(sep));
  const parse = (t: string) => {
    const parts = multiline ? t.split("\n") : t.split(",");
    return parts.map((p) => p.trim()).filter(Boolean);
  };
  const common = { id, value: text, placeholder, onChange: (e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => { setText(e.target.value); onChange(parse(e.target.value)); } };
  return multiline ? <Textarea {...common} rows={4} /> : <Input {...common} />;
}

/* ---------- Image uploaders ---------- */
export function MediaPicker({ open, onClose, onPick, filter = "image" }: { open: boolean; onClose: () => void; onPick: (src: string) => void; filter?: "image" | "document" | "all" }) {
  const { db } = useCMS();
  const items = (db?.media ?? []).filter((m) => filter === "all" || m.type === filter);
  return (
    <Modal open={open} onClose={onClose} title="Choose from media library" size="lg">
      {items.length === 0 ? (
        <EmptyState icon={<Images className="h-8 w-8" />} title="Your media library is empty" description="Upload files in Media Library first, then reuse them here." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((m) => (
            <button type="button" key={m.id} onClick={() => { onPick(m.dataUrl); onClose(); }} className="group overflow-hidden rounded-xl border border-[var(--line)] text-left hover:border-[var(--accent)]">
              {m.type === "image" ? <img src={m.dataUrl} alt={m.name} className="aspect-square w-full object-cover" /> : <div className="flex aspect-square items-center justify-center bg-[var(--surface)]"><FileText className="h-8 w-8 text-[var(--accent)]" /></div>}
              <p className="truncate px-2 py-1.5 text-xs text-[var(--muted)] group-hover:text-[var(--fg)]">{m.name}</p>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

export function ImageField({ value, onChange, kind = "image", label = "Image" }: { value: string; onChange: (v: string) => void; kind?: FileKind; label?: string }) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [libOpen, setLibOpen] = useState(false);
  const isPdf = value.startsWith("data:application/pdf");

  const handle = async (file: File) => {
    const err = validateFile(file, kind);
    if (err) return toast.error(err);
    setBusy(true);
    try {
      if (file.type === "application/pdf") onChange(await readAsDataUrl(file));
      else onChange((await processImage(file)).src);
      toast.success(`"${file.name}" uploaded and optimised.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handle(f);
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn("flex items-center gap-4 rounded-xl border border-dashed p-3 transition", over ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--line)]")}
      >
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--surface)]">
          {value ? (
            isPdf ? <FileText className="h-7 w-7 text-[var(--accent)]" /> : <img src={value} alt={`${label} preview`} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-[var(--muted)]" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-xs text-[var(--muted)]">{busy ? "Processing and compressing…" : "Drag a file here, or use the buttons. JPEG, PNG, WebP, GIF" + (kind !== "image" ? ", PDF" : "") + "."}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" loading={busy} icon={<Upload className="h-3.5 w-3.5" />} onClick={() => inputRef.current?.click()}>Upload</Button>
            <Button size="sm" variant="secondary" icon={<Images className="h-3.5 w-3.5" />} onClick={() => setLibOpen(true)}>Library</Button>
            {value && <Button size="sm" variant="ghost" icon={<X className="h-3.5 w-3.5" />} onClick={() => onChange("")}>Remove</Button>}
          </div>
        </div>
      </div>
      <input ref={inputRef} type="file" className="hidden" accept={kind === "pdf" ? "application/pdf" : kind === "image+pdf" ? "image/*,application/pdf" : "image/*"} onChange={(e) => { const f = e.target.files?.[0]; if (f) handle(f); e.target.value = ""; }} />
      <MediaPicker open={libOpen} onClose={() => setLibOpen(false)} onPick={onChange} filter={kind === "pdf" ? "document" : "image"} />
    </div>
  );
}

export function MultiImageField({ values, onChange, label = "Images" }: { values: string[]; onChange: (v: string[]) => void; label?: string }) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [libOpen, setLibOpen] = useState(false);

  const handleFiles = async (files: File[]) => {
    const valid = files.filter((f) => {
      const err = validateFile(f, "image");
      if (err) toast.error(err);
      return !err;
    });
    if (!valid.length) return;
    setProgress({ done: 0, total: valid.length });
    const out: string[] = [];
    for (let i = 0; i < valid.length; i++) {
      try {
        out.push((await processImage(valid[i])).src);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed.");
      }
      setProgress({ done: i + 1, total: valid.length });
    }
    onChange([...values, ...out]);
    setProgress(null);
    if (out.length) toast.success(`${out.length} image${out.length > 1 ? "s" : ""} added.`);
  };

  const swap = (i: number, j: number) => {
    if (j < 0 || j >= values.length) return;
    const next = [...values];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={<Upload className="h-3.5 w-3.5" />} onClick={() => inputRef.current?.click()} loading={!!progress}>
          {progress ? `Processing ${progress.done}/${progress.total}` : `Upload ${label.toLowerCase()}`}
        </Button>
        <Button size="sm" variant="secondary" icon={<Images className="h-3.5 w-3.5" />} onClick={() => setLibOpen(true)}>Library</Button>
      </div>
      {progress && (
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface)]">
          <motion.div className="h-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]" animate={{ width: `${(progress.done / progress.total) * 100}%` }} />
        </div>
      )}
      {values.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {values.map((src, i) => (
            <div key={src.slice(-40) + i} className="group relative overflow-hidden rounded-xl border border-[var(--line)]">
              <img src={src} alt={`${label} ${i + 1}`} className="aspect-square w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                <button type="button" onClick={() => swap(i, i - 1)} className="rounded p-1 text-white hover:bg-white/20" aria-label="Move left"><ArrowUp className="h-3.5 w-3.5 -rotate-90" /></button>
                <button type="button" onClick={() => onChange(values.filter((_, k) => k !== i))} className="rounded p-1 text-red-300 hover:bg-white/20" aria-label="Remove image"><Trash2 className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => swap(i, i + 1)} className="rounded p-1 text-white hover:bg-white/20" aria-label="Move right"><ArrowDown className="h-3.5 w-3.5 -rotate-90" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <input ref={inputRef} type="file" multiple className="hidden" accept="image/*" onChange={(e) => { const fs = Array.from(e.target.files ?? []); if (fs.length) handleFiles(fs); e.target.value = ""; }} />
      <MediaPicker open={libOpen} onClose={() => setLibOpen(false)} onPick={(src) => onChange([...values, src])} />
    </div>
  );
}

/* ---------- Generic form engine ---------- */
function FieldInput<T>({ field, value, onChange, error, id }: { field: FieldDef<T>; value: unknown; onChange: (v: unknown) => void; error?: string; id: string }) {
  const str = (value ?? "") as string;
  switch (field.type) {
    case "workflow":
      return <WorkflowEditor id={id} steps={(value as WorkflowStep[]) ?? []} onChange={onChange} />;
    case "textarea":
      return <Textarea id={id} value={str} onChange={(e) => onChange(e.target.value)} error={!!error} maxLength={field.maxLength} placeholder={field.placeholder} />;
    case "select":
      return (
        <Select id={id} value={str} onChange={(e) => onChange(e.target.value)}>
          <option value="">Select…</option>
          {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      );
    case "tags":
    case "lines":
      return <ListInput id={id} value={(value as string[]) ?? []} onChange={onChange} multiline={field.type === "lines"} placeholder={field.placeholder} />;
    case "bool":
      return (
        <div className="flex h-10 items-center">
          <Toggle checked={!!value} onChange={(v) => onChange(v)} label={field.label} />
          <span className="ml-3 text-sm text-[var(--muted)]">{value ? "Enabled" : "Disabled"}</span>
        </div>
      );
    case "image":
      return <ImageField value={str} onChange={onChange} kind={field.accept} label={field.label} />;
    case "images":
      return <MultiImageField values={(value as string[]) ?? []} onChange={onChange} label={field.label} />;
    case "color":
      return (
        <div className="flex items-center gap-3">
          <input type="color" aria-label={field.label} value={/^#[0-9a-fA-F]{6}$/.test(str) ? str : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-[var(--line)] bg-transparent p-1" />
          <Input id={id} value={str} onChange={(e) => onChange(e.target.value)} error={!!error} placeholder="#RRGGBB" maxLength={7} />
        </div>
      );
    case "number":
      return <Input id={id} type="number" value={str} min={field.min} max={field.max} onChange={(e) => onChange(Number(e.target.value))} error={!!error} />;
    default:
      return (
        <Input
          id={id}
          type={field.type === "date" ? "date" : field.type === "email" ? "email" : field.type === "url" ? "url" : "text"}
          value={str}
          onChange={(e) => onChange(e.target.value)}
          error={!!error}
          placeholder={field.placeholder}
          maxLength={field.maxLength ?? 300}
        />
      );
  }
}

interface DataFormProps<T extends object> {
  initial: T;
  fields: FieldDef<T>[];
  onSubmit: (draft: T) => Promise<void> | void;
  onCancel?: () => void;
  submitLabel?: string;
  saving?: boolean;
  onDraftChange?: (draft: T) => void;
  columns?: 1 | 2;
  footerExtra?: ReactNode;
}

/** Schema-driven form. Used for item editors (in modals) and single-object settings. */
export function DataForm<T extends object>({ initial, fields, onSubmit, onCancel, submitLabel = "Save changes", saving, onDraftChange, columns = 2, footerExtra }: DataFormProps<T>) {
  const [draft, setDraft] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const toast = useToast();
  const uid = useId();

  const set = (key: keyof T & string, v: unknown) => {
    const next = { ...draft, [key]: v } as T;
    setDraft(next);
    onDraftChange?.(next);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateDraft(draft, fields);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    await onSubmit(draft);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className={cn("grid grid-cols-1 gap-5", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((f) => (
          <div key={f.key} className={cn("min-w-0", (f.full || f.type === "textarea" || f.type === "lines" || f.type === "images" || f.type === "image") && columns === 2 && "sm:col-span-2")}>
            <Field label={`${f.label}${f.required ? " *" : ""}`} htmlFor={`${uid}-${f.key}`} error={errors[f.key] || undefined} hint={f.hint}>
              <FieldInput<T> field={f} id={`${uid}-${f.key}`} value={draft[f.key]} onChange={(v) => set(f.key, v)} error={errors[f.key] || undefined} />
            </Field>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line)] pt-5">
        {footerExtra}
        {onCancel && <Button variant="secondary" onClick={onCancel} type="button">Cancel</Button>}
        <Button type="submit" loading={saving}>{submitLabel}</Button>
      </div>
    </form>
  );
}

/* ---------- Collection editor (list + modal form) ---------- */
interface CollectionProps<T extends BaseItem> {
  title: string;
  description?: string;
  items: T[];
  fields: FieldDef<T>[];
  createItem: () => T;
  titleKey: keyof T & string;
  subtitleKey?: keyof T & string;
  emptySubtitle?: string;
  itemLabel: string;
  thumbKey?: keyof T & string;
  mark?: (item: T) => ReactNode;
  badges?: (item: T) => ReactNode;
  onChange: (items: T[], label: string) => Promise<void> | void;
  emptyText?: string;
  canHide?: boolean;
}

export function CollectionEditor<T extends BaseItem>({
  title, description, items, fields, createItem, titleKey, subtitleKey, emptySubtitle, itemLabel, thumbKey, mark, badges, onChange, emptyText, canHide = true,
}: CollectionProps<T>) {
  const toast = useToast();
  const { ask, dialog } = useConfirm();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<T | null>(null);
  const [saving, setSaving] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = items.filter((it) => !q || `${String(it[titleKey] ?? "")} ${subtitleKey ? String(it[subtitleKey] ?? "") : ""}`.toLowerCase().includes(q));

  const run = async (fn: () => Promise<void> | void, success?: string) => {
    setSaving(true);
    try {
      await fn();
      if (success) toast.success(success);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const save = (draft: T) =>
    run(async () => {
      const exists = items.some((x) => x.id === draft.id);
      const next = exists ? items.map((x) => (x.id === draft.id ? draft : x)) : [...items, draft];
      await onChange(next, `${exists ? "Updated" : "Added"} ${itemLabel}: ${String(draft[titleKey] ?? "")}`);
      setEditing(null);
    }, `${itemLabel} saved.`);

  const remove = async (item: T) => {
    const ok = await ask(`"${String(item[titleKey])}" will be permanently deleted. This cannot be undone.`, { title: `Delete ${itemLabel.toLowerCase()}?`, confirmLabel: "Delete" });
    if (!ok) return;
    run(() => onChange(items.filter((x) => x.id !== item.id), `Deleted ${itemLabel}: ${String(item[titleKey])}`), `${itemLabel} deleted.`);
  };

  const move = (id: string, dir: -1 | 1) => {
    const i = items.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    run(() => onChange(next, `Reordered ${itemLabel.toLowerCase()}s`));
  };

  const toggle = (item: T) =>
    run(() => onChange(items.map((x) => (x.id === item.id ? { ...x, visible: !x.visible } : x)), `${item.visible ? "Hidden" : "Shown"} ${itemLabel}: ${String(item[titleKey])}`));

  return (
    <Card className="p-5 sm:p-6">
      <SubHeading
        title={title}
        description={description}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {items.length > 3 && (
              <div className="relative min-w-0 basis-full sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <Input className="pl-9" placeholder={`Search ${title.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
              </div>
            )}
            <Button onClick={() => setEditing(createItem())} icon={<Plus className="h-4 w-4" />}>Add {itemLabel.toLowerCase()}</Button>
          </div>
        }
      />

      {items.length === 0 ? (
        <EmptyState title={`No ${title.toLowerCase()} yet`} description={emptyText ?? `Click "Add ${itemLabel.toLowerCase()}" to create your first entry.`} />
      ) : filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--muted)]">No results match "{query}".</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {filtered.map((item) => (
            <li key={item.id} className={cn("flex flex-wrap items-center gap-3 py-3.5 sm:flex-nowrap", item.visible === false && "opacity-55")}>
              {mark && <div className="grid size-11 shrink-0 place-items-center">{mark(item)}</div>}
              {thumbKey && (
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--surface)]">
                  {(item[thumbKey] as unknown as string) ? <img src={item[thumbKey] as unknown as string} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[var(--muted)]"><ImagePlus className="h-4 w-4" /></div>}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--fg)]">{String(item[titleKey] ?? "") || "Untitled"}</p>
                {subtitleKey && (item[subtitleKey] || !emptySubtitle ? (
                  <p className="truncate text-xs text-[var(--muted)]">{String(item[subtitleKey] ?? "")}</p>
                ) : (
                  <button type="button" onClick={() => setEditing(item)} className="mt-1 text-xs font-medium text-[var(--accent)] hover:underline">{emptySubtitle}</button>
                ))}
                {badges && <div className="mt-1.5 flex flex-wrap gap-1.5">{badges(item)}</div>}
              </div>
              <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-end">
                <IconBtn label="Move up" onClick={() => move(item.id, -1)} disabled={saving || items[0]?.id === item.id}><ArrowUp className="h-4 w-4" /></IconBtn>
                <IconBtn label="Move down" onClick={() => move(item.id, 1)} disabled={saving || items[items.length - 1]?.id === item.id}><ArrowDown className="h-4 w-4" /></IconBtn>
                {canHide && (
                  <IconBtn label={item.visible ? "Hide on website" : "Show on website"} onClick={() => toggle(item)} disabled={saving}>
                    {item.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </IconBtn>
                )}
                <IconBtn label="Edit" onClick={() => setEditing(item)}><Pencil className="h-4 w-4" /></IconBtn>
                <IconBtn label="Delete" onClick={() => remove(item)} danger><Trash2 className="h-4 w-4" /></IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && items.some((x) => x.id === editing.id) ? `Edit ${itemLabel.toLowerCase()}` : `New ${itemLabel.toLowerCase()}`} size="lg">
        {editing && (
          <DataForm<T>
            key={editing.id}
            initial={editing}
            fields={fields}
            saving={saving}
            onSubmit={(d) => save(d)}
            onCancel={() => setEditing(null)}
            submitLabel={`Save ${itemLabel.toLowerCase()}`}
          />
        )}
      </Modal>
      {dialog}
    </Card>
  );
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--surface)] disabled:opacity-30",
        danger ? "hover:text-red-500" : "hover:text-[var(--fg)]",
      )}
    >
      {children}
    </button>
  );
}

/** Simple status pill used in lists. */
export function StatusBadge({ status }: { status: string }) {
  const tone = status === "published" || status === "completed" ? "success" : status === "draft" || status === "in-progress" ? "warning" : status === "archived" || status === "planned" ? "muted" : "accent";
  return <Badge tone={tone}>{status.replace("-", " ")}</Badge>;
}

export function AnimatedList({ children }: { children: ReactNode }) {
  return <AnimatePresence initial={false}>{children}</AnimatePresence>;
}

export { formatBytes, X };
