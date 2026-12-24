import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Images, Replace, Trash2, Upload } from "lucide-react";
import { SAMPLE_PORTRAITS } from "@/data/defaults";
import { Button, Card, useConfirm, useToast } from "@/components/ui";
import { useCMS } from "@/lib/cms";
import { processImage } from "@/lib/files";
import { MediaPicker, SubHeading } from "./shared";

const MAX_PHOTOS = 4;

/** Shared by Profile Management and the Hero Section. The first photo is the cover. */
export function ProfilePhotos() {
  const { draft, update } = useCMS();
  const photos = draft.profile.photos;
  const personal = photos.filter((p) => !SAMPLE_PORTRAITS.includes(p));
  const hasSamples = photos.length > personal.length;
  const input = useRef<HTMLInputElement>(null);
  const replaceAt = useRef<number | null>(null);
  const [library, setLibrary] = useState(false);
  const [busy, setBusy] = useState(false);
  const { ask, dialog } = useConfirm();
  const toast = useToast();

  async function save(next: string[]) {
    setBusy(true);
    try {
      await update("Updated profile photos", (d) => { d.profile.photos = next; });
      toast.success("Profile photos saved.");
    } catch {
      toast.error("Could not save the photos. Check your browser storage and try again.");
    } finally {
      setBusy(false);
    }
  }

  function select(index: number | null, source: "device" | "library") {
    replaceAt.current = index;
    if (source === "library") setLibrary(true);
    else if (input.current) {
      input.current.multiple = index === null;
      input.current.click();
    }
  }

  async function insert(images: string[]) {
    const index = replaceAt.current;
    if (index === null) {
      await save([...personal, ...images]);
    } else {
      await save(photos.map((p, i) => i === index ? images[0] : p));
    }
  }

  async function upload(files: File[]) {
    if (!files.length) return;
    const available = replaceAt.current === null ? MAX_PHOTOS - personal.length : 1;
    if (files.length > available) return toast.error(`Select up to ${available} more photo(s).`);
    setBusy(true);
    try {
      const images: string[] = [];
      for (const file of files) images.push((await processImage(file)).src);
      await insert(images);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read the image.");
    } finally {
      setBusy(false);
    }
  }

  function move(from: number, to: number) {
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    void save(next);
  }

  async function remove(index: number) {
    if (await ask(`Remove photo ${index + 1} from your profile?`, { title: "Remove profile photo?", confirmLabel: "Remove" })) {
      await save(photos.filter((_, i) => i !== index));
    }
  }

  return (
    <Card className="mb-6 p-5 sm:p-6">
      <SubHeading title="Profile photos" description="Use up to four images. The first is the cover. Set five-second auto-swipe in Website Customization > Animations." />
      <input type="file" ref={input} className="hidden" aria-label="Select profile photos" accept="image/jpeg,image/png,image/webp,image/gif" multiple
        onChange={(event) => {
          void upload(Array.from(event.target.files ?? []));
          event.target.value = "";
        }} />
      {photos.length > 0 && (
        <ol className="mb-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-5">
          {photos.map((src, index) => (
            <li key={index} className="min-w-0" aria-label={`Profile photo ${index + 1}`}>
              <div className="relative">
                <img src={src} alt={`Photo ${index + 1}`} className="aspect-square w-full rounded-xl object-cover object-[50%_32%]" />
                <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-1 text-xs font-semibold text-white">{index === 0 ? "Cover" : index + 1}</span>
              </div>
              <div className="mt-1 grid grid-cols-4 text-[var(--muted)] [&>button]:grid [&>button]:h-9 [&>button]:place-items-center [&>button]:rounded-lg [&>button:disabled]:opacity-30 [&>button:enabled:hover]:bg-[var(--surface)] [&>button:enabled:hover]:text-[var(--fg)]">
                <button disabled={busy || !index} onClick={() => move(index, index - 1)} aria-label={`Move photo ${index + 1} earlier`} title="Move earlier"><ChevronLeft size={16} /></button>
                <button disabled={busy || index === photos.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move photo ${index + 1} later`} title="Move later"><ChevronRight size={16} /></button>
                <button disabled={busy} onClick={() => select(index, "library")} aria-label={`Replace photo ${index + 1} from library`} title="Choose from library"><Images size={15} /></button>
                <button disabled={busy} onClick={() => remove(index)} aria-label={`Remove photo ${index + 1}`} title="Remove"><Trash2 size={15} className="text-red-400" /></button>
              </div>
              <Button size="sm" variant="secondary" className="mt-1 w-full px-2" disabled={busy} onClick={() => select(index, "device")} aria-label={`Replace photo ${index + 1}`} icon={<Replace size={14} />}>Replace</Button>
            </li>
          ))}
        </ol>
      )}
      {hasSamples && <p className="mb-4 text-sm text-[var(--muted)]">The sample portraits are AI-generated. Upload a set to remove all remaining samples, or replace one photo at a time.</p>}
      {personal.length < MAX_PHOTOS && (
        <div className="flex flex-wrap gap-2">
          <Button loading={busy} onClick={() => select(null, "device")} icon={<Upload size={16} />}>Upload photos</Button>
          <Button disabled={busy} variant="secondary" onClick={() => select(null, "library")} icon={<ImagePlus size={16} />}>Media library</Button>
        </div>
      )}
      <MediaPicker open={library} onClose={() => setLibrary(false)} onPick={(src) => void insert([src])} />
      {dialog}
    </Card>
  );
}