import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { Profile } from "@/types";
import { SAMPLE_PORTRAITS } from "@/data/defaults";
import { useMotionSettings } from "./motion";

const SLIDE_MS = 5000;
const swipe = {
  enter: (direction: number) => ({ x: `${direction * 100}%` }),
  shown: { x: "0%" },
  exit: (direction: number) => ({ x: `${direction * -100}%` }),
};

export function PortraitCarousel({ profile }: { profile: Profile }) {
  const [slide, setSlide] = useState({ index: 0, direction: 1 });
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const carousel = useRef<HTMLDivElement>(null);
  const inView = useInView(carousel);
  const start = useRef<{ x: number; y: number } | null>(null);
  const settings = useMotionSettings();
  const photos = profile.photos.filter(Boolean).slice(0, 4);
  const count = photos.length;
  const current = slide.index < count ? slide.index : 0;
  const photo = photos[current];
  const autoplay = count > 1 && settings.enabled && settings.autoRotatePhotos;
  const rotating = autoplay && inView && !paused && !hovered && !dragging && !hidden;
  const change = (by: number) => setSlide({ index: (current + by + count) % count, direction: Math.sign(by) });

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Give each manual selection a full five seconds and never race an active swipe.
  const next = current + 1 < count ? current + 1 : 0;
  const nextPhoto = photos[next];
  useEffect(() => {
    if (!rotating) return;
    const preload = new Image();
    preload.src = nextPhoto;
    const timeout = window.setTimeout(() => {
      setSlide({ index: next, direction: 1 });
    }, SLIDE_MS);
    return () => window.clearTimeout(timeout);
  }, [rotating, next, nextPhoto]);

  return (
    <div ref={carousel} className="portrait-carousel" role="region" aria-label="Profile photos" aria-roledescription="carousel"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => { if (e.target.matches(":focus-visible") && !e.currentTarget.contains(e.relatedTarget)) setPaused(true); }}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          change(e.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className="portrait-halo">
        <div className="orbit orbit-outer" aria-hidden><i /><i /><i /></div>
        <div className="orbit orbit-inner" aria-hidden><i /><i /></div>
        <div className="portrait-frame">
          <div className="portrait-mask" style={{ touchAction: "pan-y pinch-zoom" }}
            onPointerDown={(e) => {
              if (count < 2 || !e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = { x: e.clientX, y: e.clientY };
              setDragging(true);
            }}
            onPointerUp={(e) => {
              if (!start.current || !e.isPrimary) return;
              const distance = e.clientX - start.current.x;
              if (Math.abs(distance) > 38 && Math.abs(e.clientY - start.current.y) < Math.abs(distance)) change(distance > 0 ? -1 : 1);
              start.current = null;
              setDragging(false);
            }}
            onPointerCancel={() => { start.current = null; setDragging(false); }}>
            {photo ? (
              <AnimatePresence initial={false} custom={slide.direction}>
                <motion.img key={current} src={photo} alt={SAMPLE_PORTRAITS.includes(photo) ? `Sample profile photo ${current + 1}` : `${profile.name}, portrait ${current + 1}`}
                  fetchPriority="high" loading="eager" draggable={false} width={768} height={768}
                  custom={slide.direction} variants={swipe} initial="enter" animate="shown" exit="exit"
                  transition={{ duration: settings.enabled ? .56 : 0, ease: [.32, .02, .18, 1] }} />
              </AnimatePresence>
            ) : (
              <span>{profile.name.split(/\s+/).slice(0, 3).map((p) => p[0]).join("")}</span>
            )}
          </div>
        </div>
      </div>
      {count > 1 && (
        <div className="photo-controls">
          {autoplay && (
            <button className="slide-playback" aria-label={paused ? "Play photo rotation" : "Pause photo rotation"}
              title={paused ? "Play photo rotation" : "Pause photo rotation"}
              onClick={() => { setHovered(false); setPaused(!paused); }}>
              {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
            </button>
          )}
          <button className="slide-arrow" onClick={() => change(-1)} aria-label="Previous profile photo"><ChevronLeft size={18} /></button>
          <div className="flex items-center justify-center">
            {photos.map((_, i) => (
              <button key={i} className="slide-dot" aria-label={`Show profile photo ${i + 1}`} aria-pressed={i === current} onClick={() => change(i - current)}><span /></button>
            ))}
          </div>
          <button className="slide-arrow" onClick={() => change(1)} aria-label="Next profile photo"><ChevronRight size={18} /></button>
          <span className="sr-only" aria-live={rotating ? "off" : "polite"}>Photo {current + 1} of {count}</span>
        </div>
      )}
    </div>
  );
}