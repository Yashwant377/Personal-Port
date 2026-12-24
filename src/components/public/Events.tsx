import { useEffect, useMemo, useState, type TouchEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Download, FileText, ImageOff, MapPin, X, Images } from "lucide-react";
import { EVENT_CATEGORIES, type EventCategory, type EventItem, type SiteContent } from "@/types";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { navigate } from "@/lib/router";
import { downloadDataUrl } from "@/lib/files";
import { cn } from "@/utils/cn";
import { Reveal, Section, Stagger, StaggerItem, CONTAINER } from "./motion";

export function formatEventDate(d: string) {
  if (!d) return "";
  const date = new Date(`${d}T00:00:00`);
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

export const publishedEvents = (content: SiteContent) =>
  content.events
    .filter((e) => e.status === "published")
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

/* ---------- Lightbox ---------- */
export interface LightboxImage {
  src: string;
  alt: string;
  caption?: string;
}

export function Lightbox({ images, index, onIndex, onClose }: { images: LightboxImage[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const total = images.length;
  const img = images[index];
  const prev = () => onIndex((index - 1 + total) % total);
  const next = () => onIndex((index + 1) % total);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, total]);

  let touchX: number | null = null;
  const onTouchStart = (e: TouchEvent) => (touchX = e.touches[0].clientX);
  const onTouchEnd = (e: TouchEvent) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
    touchX = null;
  };

  if (!img) return null;
  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-black/90 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Photo viewer" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-white">
        <span className="text-sm tabular-nums text-white/70">{index + 1} / {total}</span>
        <div className="flex items-center gap-2">
          <button onClick={() => downloadDataUrl(img.src, `photo-${index + 1}.webp`, "image/webp")} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Download photo">
            <Download className="h-4 w-4" />
          </button>
          <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close viewer">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-12 sm:px-20">
        {total > 1 && (
          <>
            <button onClick={prev} className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6" aria-label="Previous photo"><ChevronLeft className="h-6 w-6" /></button>
            <button onClick={next} className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6" aria-label="Next photo"><ChevronRight className="h-6 w-6" /></button>
          </>
        )}
        <AnimatePresence mode="wait">
          <motion.img
            key={img.src + index}
            src={img.src}
            alt={img.alt || img.caption || "Event photograph"}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="max-h-[78vh] max-w-full rounded-xl object-contain"
          />
        </AnimatePresence>
      </div>
      {img.caption && <p className="px-6 pb-6 pt-3 text-center text-sm text-white/80">{img.caption}</p>}
    </div>
  );
}

/* ---------- Cards ---------- */
export function eventCover(e: EventItem): string {
  return e.cover || e.photos.find((p) => p.featured)?.thumb || e.photos[0]?.thumb || "";
}

export function EventCard({ event, onOpen }: { event: EventItem; onOpen: () => void }) {
  const cover = eventCover(event);
  return (
    <button type="button" onClick={onOpen} className="group block h-full w-full text-left" aria-label={`Open event ${event.title}`}>
      <Card interactive className="flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-[var(--primary)]/20 to-[var(--secondary)]/20">
          {cover ? (
            <img src={cover} alt={event.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--accent)]"><Images className="h-10 w-10 opacity-70" /></div>
          )}
          <span className="absolute top-3 left-3 rounded-xl bg-[var(--bg)]/85 px-2.5 py-1 text-xs font-medium text-[var(--fg)] backdrop-blur">
            {formatEventDate(event.date)}
          </span>
          <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white backdrop-blur">
            {event.photos.length} photo{event.photos.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-medium text-[var(--accent)]">{event.category}</p>
          <h3 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug text-[var(--fg)]">{event.title}</h3>
          {event.location && <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted)]"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{event.location}</span></p>}
          <p className="mt-3 line-clamp-2 text-sm text-[var(--muted)]">{event.description}</p>
        </div>
      </Card>
    </button>
  );
}

/* ---------- Home section ---------- */
export function EventsSection({ content }: { content: SiteContent }) {
  const cfg = content.sections.find((s) => s.id === "events");
  const featured = publishedEvents(content).filter((e) => e.showOnHome).slice(0, 6);
  return (
    <Section id="events" eyebrow="Memories" title={cfg?.heading || "Events, Experiences & Memories"} description={cfg?.description}>
      {featured.length === 0 ? (
        <EmptyState icon={<Images className="h-8 w-8" />} title="Event photographs coming soon" description="Conferences, workshops, hackathons and community events will appear here." />
      ) : (
        <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((e) => (
            <StaggerItem key={e.id} className="h-full">
              <EventCard event={e} onOpen={() => navigate(`/event/${encodeURIComponent(e.id)}`)} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
      {publishedEvents(content).length > 0 && (
        <div className="mt-10 flex justify-center">
          <Button variant="secondary" onClick={() => navigate("/events")} icon={<ArrowRight className="h-4 w-4" />}>View all events</Button>
        </div>
      )}
    </Section>
  );
}

/* ---------- Full gallery page ---------- */
const PAGE_SIZE = 9;

export function EventsPage({ content }: { content: SiteContent }) {
  const all = publishedEvents(content);
  const [category, setCategory] = useState<EventCategory | "all">("all");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const filtered = useMemo(() => all.filter((e) => category === "all" || e.category === category), [all, category]);
  const categories = EVENT_CATEGORIES.filter((c) => all.some((e) => e.category === c));
  const shown = filtered.slice(0, limit);

  return (
    <div className={cn(CONTAINER, "pt-32 pb-24")}>
      <a href="#/" className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)]"><ArrowLeft className="h-4 w-4" /> Back to portfolio</a>
      <Reveal>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Gallery</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[var(--fg)] sm:text-5xl">Events, Experiences & Memories</h1>
        <p className="mt-4 max-w-2xl text-[var(--muted)]">Photographs and details from events I have attended across my educational and professional journey.</p>
      </Reveal>

      {categories.length > 0 && (
        <div className="no-scrollbar -mx-5 mt-10 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter events by category">
          {(["all", ...categories] as const).map((c) => (
            <button key={c} role="tab" aria-selected={category === c} onClick={() => { setCategory(c); setLimit(PAGE_SIZE); }}
              className={cn("shrink-0 rounded-full border px-4 py-2 text-sm transition", category === c ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--fg)]" : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]")}>
              {c === "all" ? "All events" : c}
            </button>
          ))}
        </div>
      )}

      <div className="mt-10">
        {shown.length === 0 ? (
          <EmptyState icon={<ImageOff className="h-8 w-8" />} title="No events to show" description="Published events will appear here automatically." />
        ) : (
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((e) => (
              <StaggerItem key={e.id} className="h-full">
                <EventCard event={e} onOpen={() => navigate(`/event/${encodeURIComponent(e.id)}`)} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
        {limit < filtered.length && (
          <div className="mt-12 flex justify-center">
            <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE_SIZE)}>Load more events ({filtered.length - limit} remaining)</Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Event detail page ---------- */
export function EventDetailPage({ content, id }: { content: SiteContent; id: string }) {
  const event = content.events.find((e) => e.id === id && e.status === "published");
  const [lightbox, setLightbox] = useState<{ images: LightboxImage[]; index: number } | null>(null);

  if (!event) {
    return (
      <div className={cn(CONTAINER, "flex min-h-[70vh] flex-col items-center justify-center py-24 text-center pt-32")}>
        <h1 className="text-3xl font-semibold text-[var(--fg)]">Event not found</h1>
        <p className="mt-3 text-[var(--muted)]">This event may have been unpublished or removed.</p>
        <a href="#/events" className="mt-8 inline-flex h-11 items-center rounded-[var(--btn-radius)] bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] px-5 text-sm font-medium text-white">Browse events</a>
      </div>
    );
  }

  const gallery: LightboxImage[] = event.photos.map((p) => ({ src: p.src, alt: p.alt, caption: p.caption }));
  const related = publishedEvents(content).filter((e) => e.id !== event.id && e.category === event.category);
  const relatedPhotos: LightboxImage[] = related.flatMap((e) => e.photos.slice(0, 2)).slice(0, 8).map((p) => ({ src: p.thumb || p.src, alt: p.alt, caption: p.caption }));
  const cover = eventCover(event);

  return (
    <div className={cn(CONTAINER, "pt-28 pb-24")}>
      <a href="#/events" className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)]"><ArrowLeft className="h-4 w-4" /> All events</a>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <Reveal>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--card-radius)] border border-[var(--line)] bg-[var(--surface)]">
            {cover ? <img src={cover} alt={event.title} className="h-full w-full object-cover" loading="eager" /> : <div className="flex h-full items-center justify-center text-[var(--accent)]"><Images className="h-12 w-12" /></div>}
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Badge>{event.category}</Badge>
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-[var(--fg)] sm:text-4xl">{event.title}</h1>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex items-center gap-3 text-[var(--muted)]"><CalendarDays className="h-4 w-4 text-[var(--accent)]" />{formatEventDate(event.date) || "Date not added"}</div>
            {event.location && <div className="flex items-center gap-3 text-[var(--muted)]"><MapPin className="h-4 w-4 text-[var(--accent)]" />{event.location}</div>}
            <div className="flex items-center gap-3 text-[var(--muted)]"><Images className="h-4 w-4 text-[var(--accent)]" />{event.photos.length} photograph{event.photos.length === 1 ? "" : "s"}</div>
          </dl>
          {event.description && <p className="mt-6 whitespace-pre-line leading-relaxed text-[var(--muted)]">{event.description}</p>}

          {(event.posters.length > 0 || event.certificates.length > 0) && (
            <div className="mt-8 space-y-3">
              {[...event.posters.map((f) => ({ ...f, kind: "Poster" })), ...event.certificates.map((f) => ({ ...f, kind: "Certificate" }))].map((f) => (
                <button key={f.id} onClick={() => f.type === "application/pdf" ? downloadDataUrl(f.src, f.name, "application/pdf") : setLightbox({ images: [{ src: f.src, alt: f.name, caption: `${f.kind}: ${f.name}` }], index: 0 })}
                  className="flex w-full items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-left text-sm text-[var(--fg)] hover:border-[var(--accent)]">
                  <FileText className="h-5 w-5 text-[var(--accent)]" />
                  <span className="min-w-0 flex-1 truncate">{f.kind}: {f.name}</span>
                  <Download className="h-4 w-4 text-[var(--muted)]" />
                </button>
              ))}
            </div>
          )}
        </Reveal>
      </div>

      <section className="mt-20" aria-labelledby="gallery-title">
        <h2 id="gallery-title" className="text-2xl font-semibold text-[var(--fg)]">Photo gallery</h2>
        {gallery.length === 0 ? (
          <p className="mt-4 text-[var(--muted)]">No photographs have been added to this event yet.</p>
        ) : (
          <div className="mt-8 columns-2 gap-4 md:columns-3 [&>*]:mb-4">
            {event.photos.map((p, i) => (
              <button key={p.id} onClick={() => setLightbox({ images: gallery, index: i })} className="group relative block w-full overflow-hidden rounded-2xl border border-[var(--line)] break-inside-avoid" aria-label={`Open photo ${i + 1}${p.caption ? `: ${p.caption}` : ""}`}>
                <img src={p.thumb || p.src} alt={p.alt || p.caption || `${event.title} photo ${i + 1}`} loading="lazy" width={p.width || undefined} height={p.height || undefined} className="w-full object-cover transition duration-500 group-hover:scale-105" />
                {p.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-left text-xs text-white opacity-0 transition group-hover:opacity-100">{p.caption}</span>}
              </button>
            ))}
          </div>
        )}
      </section>

      {relatedPhotos.length > 0 && (
        <section className="mt-20" aria-labelledby="related-title">
          <h2 id="related-title" className="text-2xl font-semibold text-[var(--fg)]">Related photographs</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">More from {event.category.toLowerCase()}.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {relatedPhotos.map((p, i) => (
              <button key={p.src + i} onClick={() => setLightbox({ images: relatedPhotos, index: i })} className="aspect-square overflow-hidden rounded-xl border border-[var(--line)]" aria-label="Open related photograph">
                <img src={p.src} alt={p.alt || "Related event photograph"} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
              </button>
            ))}
          </div>
        </section>
      )}

      {lightbox && <Lightbox images={lightbox.images} index={lightbox.index} onIndex={(i) => setLightbox({ ...lightbox, index: i })} onClose={() => setLightbox(null)} />}
    </div>
  );
}
