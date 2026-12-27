// Public website composition: section order/visibility comes from the CMS settings.
import { useEffect, useState, type ReactElement } from "react";
import { useReducedMotion } from "framer-motion";
import type { SiteContent, SectionId } from "@/types";
import type { Route } from "@/lib/router";
import { scrollToSection } from "@/lib/router";
import { Navbar, Footer, ScrollProgress, BackToTop, SeoHead, NotFound } from "@/components/public/chrome";
import { Hero } from "@/components/public/Hero";
import { About } from "@/components/public/About";
import { Skills } from "@/components/public/Skills";
import { Certifications } from "@/components/public/Certifications";
import { Projects } from "@/components/public/Projects";
import { Experience } from "@/components/public/Experience";
import { EventsSection, EventsPage, EventDetailPage } from "@/components/public/Events";
import { Resume } from "@/components/public/Resume";
import { Contact } from "@/components/public/Contact";
import { MotionSettingsProvider } from "@/components/public/motion";

const SECTION_COMPONENTS: Record<SectionId, (p: { content: SiteContent }) => ReactElement> = {
  hero: ({ content }) => <Hero content={content} />,
  about: ({ content }) => <About content={content} />,
  skills: ({ content }) => <Skills content={content} />,
  certifications: ({ content }) => <Certifications content={content} />,
  projects: ({ content }) => <Projects content={content} />,
  experience: ({ content }) => <Experience content={content} />,
  events: ({ content }) => <EventsSection content={content} />,
  resume: ({ content }) => <Resume content={content} />,
  contact: ({ content }) => <Contact content={content} />,
};

interface Props {
  route: Route;
  content: SiteContent;
  mode: "dark" | "light";
  onToggleMode: () => void;
}

export function PublicSite({ route, content, mode, onToggleMode }: Props) {
  const [active, setActive] = useState<string>("hero");
  const reducedMotion = useReducedMotion();
  const isHome = route.name === "home";
  const sectionIds = content.sections.filter((s) => s.visible).map((s) => s.id as string);

  // Highlight the navigation item for the section currently in view.
  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => {
      let current = sectionIds[0] ?? "hero";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id;
      }
      if (window.scrollY < 80) current = "hero";
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome, sectionIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  // Deep links: after navigating to a sub-page and back, scroll to the requested anchor.
  useEffect(() => {
    if (isHome && !window.location.hash.startsWith("#/") && window.location.hash.length > 1) {
      const id = window.location.hash.slice(1);
      const frame = requestAnimationFrame(() => {
        if (window.location.hash === `#${id}`) scrollToSection(id);
      });
      return () => cancelAnimationFrame(frame);
    }
    if (window.location.hash.startsWith("#/")) window.scrollTo({ top: 0, behavior: "instant" });
  }, [isHome, route.name]);

  const motionSettings = {
    ...content.animations,
    enabled: content.animations.enabled && !reducedMotion,
    scrollEffects: content.animations.scrollEffects && !reducedMotion,
  };

  if (route.name === "resume-reader") {
    return (
      <MotionSettingsProvider value={motionSettings}>
        <title>{`Resume | ${content.profile.name}`}</title>
        <Resume content={content} standalone />
      </MotionSettingsProvider>
    );
  }

  let body: ReactElement;
  if (route.name === "events") body = <EventsPage content={content} />;
  else if (route.name === "event") body = <EventDetailPage content={content} id={route.id} />;
  else if (route.name === "notfound") body = <NotFound />;
  else {
    body = (
      <>
        {content.sections
          .filter((s) => s.visible)
          .map((s) => {
            const Comp = SECTION_COMPONENTS[s.id];
            return <Comp key={s.id} content={content} />;
          })}
      </>
    );
  }

  return (
    <MotionSettingsProvider value={motionSettings}>
      <SeoHead content={content} />
      <ScrollProgress />
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[var(--bg)] focus:px-4 focus:py-2 focus:text-[var(--fg)]">
        Skip to content
      </a>
      <Navbar active={isHome ? active : ""} mode={mode} onToggleMode={onToggleMode} content={content} />
      <main id="main-content" className="min-h-screen overflow-hidden">
        {body}
      </main>
      {route.name !== "notfound" && <Footer content={content} />}
      <BackToTop />
    </MotionSettingsProvider>
  );
}
