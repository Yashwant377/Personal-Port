// Tiny hash-based router. Hash routing works on any static host (no server rewrites needed).
import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "resume-reader" }
  | { name: "events" }
  | { name: "event"; id: string }
  | { name: "admin-login" }
  | { name: "admin-forgot" }
  | { name: "admin-dashboard"; panel: string }
  | { name: "notfound" };

export const ADMIN_PANELS = [
  "overview", "profile", "hero", "about", "skills", "certifications", "projects",
  "experience", "events", "gallery", "resume", "media", "messages", "social",
  "customize", "seo", "account", "security",
] as const;

export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, "");
  if (!h.startsWith("/")) return { name: "home" }; // plain section anchors stay on home
  const parts = h.slice(1).split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "resume" && parts.length === 1) return { name: "resume-reader" };
  if (parts[0] === "admin") {
    if (parts[1] === "login") return { name: "admin-login" };
    if (parts[1] === "forgot") return { name: "admin-forgot" };
    if (parts[1] === undefined || parts[1] === "dashboard") {
      const panel = parts[2] && (ADMIN_PANELS as readonly string[]).includes(parts[2]) ? parts[2] : "overview";
      return { name: "admin-dashboard", panel };
    }
    return { name: "notfound" };
  }
  if (parts[0] === "event" && parts[1]) return { name: "event", id: decodeURIComponent(parts[1]) };
  if (parts[0] === "events") return { name: "events" };
  return { name: "notfound" };
}

export function useRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return parseRoute(hash);
}

export function navigate(path: string) {
  window.location.hash = path;
}

let releaseAnchor: (() => void) | undefined;

// GitHub can change the projects section's height just as navigation reaches
// the timeline. Keep the destination anchored only until the user takes over.
function followLayout(target: HTMLElement) {
  if (!target.parentElement || !window.ResizeObserver) return;
  let position = target.offsetTop;
  const events = new AbortController();
  const observer = new ResizeObserver(() => {
    if (!target.isConnected || position === target.offsetTop) return;
    position = target.offsetTop;
    target.scrollIntoView({ block: "start", behavior: "instant" });
  });
  const timer = window.setTimeout(release, 4000);
  function release() {
    observer.disconnect();
    events.abort();
    window.clearTimeout(timer);
    releaseAnchor = undefined;
  }
  for (const event of ["pointerdown", "wheel", "touchmove", "keydown", "hashchange"]) {
    window.addEventListener(event, release, { signal: events.signal, passive: true });
  }
  observer.observe(target.parentElement);
  releaseAnchor = release;
}

/**
 * Smoothly scrolls to a home-page section. When called from a sub-page
 * (event gallery / event detail) it first navigates back to the home page.
 */
export function scrollToSection(id: string) {
  releaseAnchor?.();
  if (parseRoute(window.location.hash).name !== "home") {
    navigate(id);
    return;
  }
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ block: "start" });
    if (target.offsetTop > 0) followLayout(target);
  } else if (id === "hero") window.scrollTo({ top: 0 });
}
