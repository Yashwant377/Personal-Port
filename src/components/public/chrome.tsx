// Site chrome: navbar (with 3-line menu + admin entry), footer, scroll progress,
// back-to-top, loading screen, 404 page, and dynamic SEO metadata.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Download, FileText, Lock, LayoutDashboard, MapPin, Menu, Moon, Sun, X } from "lucide-react";
import { getSession } from "@/lib/auth";
import { scrollToSection } from "@/lib/router";
import { publicSocials } from "@/lib/social";
import { SocialLinks } from "./SocialLinks";
import { CONTAINER } from "./motion";
import { cn } from "@/utils/cn";
import type { SiteContent } from "@/types";

export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setP(h > 0 ? window.scrollY / h : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] bg-transparent" aria-hidden>
      <div className="h-full origin-left bg-gradient-to-r from-[var(--accent)] via-[var(--primary)] to-[var(--secondary)] transition-transform duration-150" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={() => window.scrollTo({ top: 0 })}
          className="fixed bottom-6 left-6 z-40 hidden h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--bg)]/80 text-[var(--fg)] shadow-lg backdrop-blur hover:border-[var(--accent)] xl:flex"
          aria-label="Back to top"
        >
          <ArrowUp className="h-5 w-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function Loader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[var(--bg)]" role="status" aria-live="polite">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 rounded-2xl bg-[var(--primary)]/40 [animation:pulse-ring_1.6s_ease-out_infinite]" />
        <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] text-sm font-bold text-white shadow-xl">
          YKM
        </span>
      </div>
      <p className="text-sm text-[var(--muted)]">Loading portfolio…</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div className={cn(CONTAINER, "flex min-h-[70vh] flex-col items-center justify-center py-24 text-center")}>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Error 404</p>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight text-[var(--fg)] sm:text-6xl">Page not found</h1>
      <p className="mt-4 max-w-md text-[var(--muted)]">The page you are looking for does not exist or may have moved.</p>
      <a href="#/" className="mt-8 inline-flex h-11 items-center rounded-[var(--btn-radius)] bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] px-5 text-sm font-medium text-white">
        Back to home
      </a>
    </div>
  );
}

/** Writes title, meta, Open Graph, Twitter cards, canonical URL and JSON-LD schema. */
export function SeoHead({ content }: { content: SiteContent }) {
  useEffect(() => {
    const { seo, profile, socials } = content;
    const url = seo.siteUrl || `${window.location.origin}${window.location.pathname}`;
    const title = seo.title || profile.name;
    const description = seo.description;
    document.title = title;
    const setMeta = (attr: "name" | "property", key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = value;
    };
    setMeta("name", "description", description);
    setMeta("name", "keywords", seo.keywords);
    setMeta("name", "robots", seo.indexable ? "index, follow" : "noindex, nofollow");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", "profile");
    setMeta("property", "og:url", url);
    if (seo.ogImage) setMeta("property", "og:image", seo.ogImage);
    setMeta("name", "twitter:card", seo.ogImage ? "summary_large_image" : "summary");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    if (seo.twitterHandle) setMeta("name", "twitter:site", seo.twitterHandle);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;

    const sameAs = publicSocials(socials).map((s) => s.url);
    const schema = [
      {
        "@context": "https://schema.org",
        "@type": "Person",
        name: profile.name,
        jobTitle: "Cloud Computing & DevOps Enthusiast",
        description: profile.introduction,
        email: profile.email ? `mailto:${profile.email}` : undefined,
        address: profile.location,
        alumniOf: profile.college,
        knowsAbout: ["Cloud Computing", "DevOps", "Networking", "Cybersecurity", "AWS", "Oracle Cloud Infrastructure"],
        sameAs,
        url,
      },
      { "@context": "https://schema.org", "@type": "WebSite", name: title, url, description },
    ];
    let script = document.getElementById("ld-json") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "ld-json";
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  }, [content]);
  return null;
}

/* ---------- Navbar ---------- */
export function Navbar({
  active,
  mode,
  onToggleMode,
  content,
}: {
  active: string;
  mode: "dark" | "light";
  onToggleMode: () => void;
  content: SiteContent;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { profile, navItems, sections, theme } = content;
  const hasSession = !!getSession();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const visibleNav = navItems.filter((n) => n.visible && sections.find((s) => s.id === n.target)?.visible !== false);
  const desktopNav = visibleNav.slice(0, 8);
  const hasResume = !!content.resume.dataUrl && sections.some((s) => s.id === "resume" && s.visible);
  const go = (target: string) => {
    setMenuOpen(false);
    scrollToSection(target);
  };
  const initials = (profile.logoText || "YKM").slice(0, 4);

  return (
    <>
      <header className={cn("site-header", scrolled && "is-scrolled")}>
        <nav aria-label="Main navigation" className={cn(CONTAINER, "main-nav")}>
          <a href="#hero" onClick={(e) => { e.preventDefault(); go("hero"); }} className="wordmark shrink-0" aria-label={`${profile.name} home`}>
            {profile.logoImage ? (
              <img src={profile.logoImage} alt={profile.logoText} className="h-10 max-w-28 object-contain" />
            ) : (
              <>
                <svg viewBox="0 0 17 30" width="17" height="30" aria-hidden><path d="M14.5 5.5 3 15l11.5 9.5" /></svg>
                <span>{initials}</span>
                <svg viewBox="0 0 31 30" width="31" height="30" aria-hidden><path d="M3 27 12 3M15.5 5.5 27 15l-11.5 9.5" /></svg>
              </>
            )}
          </a>

          <ul className="main-links">
            {desktopNav.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.target}`}
                  onClick={(e) => { e.preventDefault(); go(item.target); }}
                  aria-current={active === item.target ? "true" : undefined}
                  title={item.label} className="relative block truncate py-2 text-sm font-medium transition-colors"
                >
                  {item.label}
                  {active === item.target && (
                    <motion.span layoutId="nav-pill" className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--primary)]" />
                  )}
                </a>
              </li>
            ))}
          </ul>

          <div className="nav-actions">
            {hasResume && (
              <button className={cn("nav-resume", desktopNav.some((n) => n.target === "resume") && "resume-in-nav")} onClick={() => go("resume")} aria-current={active === "resume" ? "true" : undefined}>
                {content.resume.showDownload ? <Download size={16} /> : <FileText size={16} />} Resume
              </button>
            )}
            {theme.allowThemeToggle && (
              <button
                onClick={onToggleMode}
                className="nav-icon"
                aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {mode === "dark" ? <Sun size={21} strokeWidth={1.7} /> : <Moon size={21} strokeWidth={1.7} />}
              </button>
            )}
            <button
              onClick={() => setMenuOpen(true)}
              className="nav-icon"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
            >
              <Menu size={23} strokeWidth={1.8} />
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="site-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="fixed inset-0 z-[80] flex flex-col bg-[var(--bg)]/95 backdrop-blur-2xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className={cn(CONTAINER, "flex items-center justify-between py-5")}>
              <span className="text-sm font-semibold text-[var(--muted)]">Menu</span>
              <button onClick={() => setMenuOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] text-[var(--fg)]" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={cn(CONTAINER, "flex flex-1 flex-col overflow-y-auto pb-10")}>
              <ul className="space-y-1">
                {visibleNav.map((item, i) => (
                  <motion.li key={item.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                    <a
                      href={`#${item.target}`}
                      onClick={(e) => { e.preventDefault(); go(item.target); }}
                      className="block rounded-2xl px-4 py-3 text-2xl font-semibold tracking-tight text-[var(--fg)] transition hover:bg-[var(--surface)] sm:text-3xl"
                    >
                      {item.label}
                    </a>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {hasResume && !visibleNav.some((n) => n.target === "resume") && (
                  <button
                    onClick={() => { setMenuOpen(false); go("resume"); }}
                    className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-left text-[var(--fg)]"
                  >
                    <FileText className="h-5 w-5 text-[var(--accent)]" />
                    <span className="text-sm font-medium">Resume</span>
                  </button>
                )}
                <a
                  href={hasSession ? "#/admin/dashboard" : "#/admin/login"}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-[var(--fg)]"
                >
                  {hasSession ? <LayoutDashboard className="h-5 w-5 text-[var(--secondary)]" /> : <Lock className="h-5 w-5 text-[var(--secondary)]" />}
                  <span className="text-sm font-medium">{hasSession ? "Admin Dashboard" : "Admin Login"}</span>
                </a>
                {theme.allowThemeToggle && (
                  <button onClick={onToggleMode} className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-left text-[var(--fg)]">
                    {mode === "dark" ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-[var(--primary)]" />}
                    <span className="text-sm font-medium">{mode === "dark" ? "Light theme" : "Dark theme"}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ---------- Footer ---------- */
export function Footer({ content }: { content: SiteContent }) {
  const { profile, footer, socials, navItems, sections } = content;
  const year = new Date().getFullYear();
  const copy = footer.copyright.replace(/\{year\}/g, String(year));
  return (
    <footer className="relative border-t border-[var(--line)] bg-[var(--surface)]">
      <div className={cn(CONTAINER, "grid gap-10 py-14 md:grid-cols-3")}>
        <div className="space-y-4">
          <p className="text-lg font-semibold text-[var(--fg)]">{profile.name}</p>
          <p className="max-w-xs text-sm leading-relaxed text-[var(--muted)]">{footer.description}</p>
          {footer.showLocation && profile.location && (
            <p className="flex items-center gap-2 text-sm text-[var(--muted)]"><MapPin className="h-4 w-4" />{profile.location}</p>
          )}
        </div>
        <nav aria-label="Footer navigation">
          <p className="mb-4 text-sm font-semibold text-[var(--fg)]">Explore</p>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {navItems.filter((n) => n.visible && sections.some((s) => s.visible && s.id === n.target)).map((n) => (
              <li key={n.id}>
                <a href={`#${n.target}`} onClick={(e) => { e.preventDefault(); scrollToSection(n.target); }} className="text-[var(--muted)] hover:text-[var(--fg)]">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="mb-4 text-sm font-semibold text-[var(--fg)]">Connect</p>
          <SocialLinks socials={footer.showSocials ? socials : []} email={profile.email} />
        </div>
      </div>
      <div className={cn(CONTAINER, "flex flex-col gap-2 border-t border-[var(--line)] py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between")}>
        <p>{copy}</p>
        <button onClick={() => window.scrollTo({ top: 0 })} className="inline-flex w-fit items-center gap-2 py-1 text-sm hover:text-[var(--fg)] xl:hidden">Back to top <ArrowUp size={15} /></button>
      </div>
    </footer>
  );
}


