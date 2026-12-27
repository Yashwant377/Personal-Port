import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, ChevronDown, FileText, Mail, Terminal } from "lucide-react";
import type { SiteContent } from "@/types";
import { scrollToSection } from "@/lib/router";
import { intensityFactor, useMotionSettings } from "./motion";
import { PortraitCarousel } from "./PortraitCarousel";
import { SocialLinks } from "./SocialLinks";
import "./portfolio.css";

function Interests({ words, animate }: { words: string[]; animate: boolean }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!animate || words.length < 2) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % words.length);
    }, 3900);
    return () => window.clearInterval(id);
  }, [words.length, animate]);
  if (!words.length) return null;
  const word = words[animate ? index % words.length : 0];
  return (
    <div className="hero-interest">
      <Terminal aria-hidden strokeWidth={2.4} />
      <div className="interest-words" aria-hidden="true">
        <AnimatePresence initial={false} mode="wait">
          <motion.span key={word} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -9, transition: { duration: .12 } }} transition={{ duration: .22, ease: "easeOut" }}>
            {word}<i />
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="sr-only">{words.join(", ")}</span>
    </div>
  );
}

export function Hero({ content }: { content: SiteContent }) {
  const { profile, hero, socials, sections, resume } = content;
  const settings = useMotionSettings();
  const animate = settings.enabled;
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 960], [0, 80 * intensityFactor(settings.intensity)]);
  const [first, ...last] = profile.name.trim().split(/\s+/);
  const visible = sections.filter((s) => s.visible).map((s) => s.id);
  const below = visible[visible.indexOf("hero") + 1];
  const hasResume = visible.includes("resume") && hero.showResumeButton && !!resume.dataUrl;
  const entrance = (delay: number) => animate ? {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: .67, delay, ease: [0.22, 1, 0.36, 1] as const },
  } : {};

  return (
    <section id="hero" className="portfolio-hero" aria-labelledby="hero-title">
      <motion.div aria-hidden className="hero-backdrop" style={animate && settings.scrollEffects ? { y } : undefined}>
        <img className={hero.backgroundImage ? "custom-background" : "sky"} src={hero.backgroundImage || "images/sky.webp"}
          width="2400" height="1500" fetchPriority="high" alt="" />
      </motion.div>
      <div className="site-shell hero-layout">
        <div className="hero-copy">
          {hero.heading && <motion.p {...entrance(0)} className="hero-intro">{hero.heading}</motion.p>}
          <motion.h1 {...entrance(.06)} id="hero-title" className="hero-title">
            {first}{last.length > 0 && <> <span>{last.join(" ")}</span></>}
          </motion.h1>
          <motion.div {...entrance(.12)}>
            <Interests words={hero.animatedWords.filter(Boolean)} animate={animate} />
            {hero.description && <p className="hero-description">{hero.description}</p>}
          </motion.div>
          <motion.div {...entrance(.19)} className="hero-actions">
            {hero.showProjectsButton && visible.includes("projects") && (
              <button className="hero-button project-action" onClick={() => scrollToSection("projects")}>
                {hero.projectsLabel || "Explore Projects"} <ArrowUpRight size={19} strokeWidth={2.2} />
              </button>
            )}
            {hero.showContactButton && visible.includes("contact") && (
              <button className="hero-button contact-action" onClick={() => scrollToSection("contact")}>
                <Mail size={18} /> {hero.contactLabel || "Contact Me"}
              </button>
            )}
            {hasResume && (
              <button className="hero-button resume-action" onClick={() => scrollToSection("resume")}>
                <FileText size={17} /> {hero.resumeLabel || "View Resume"}
              </button>
            )}
          </motion.div>
          <motion.div {...entrance(.25)}><SocialLinks socials={socials} email={profile.email} variant="hero" /></motion.div>
        </div>
        <motion.div className="hero-visual" {...entrance(.1)}>
          <PortraitCarousel profile={profile} />
        </motion.div>
      </div>
      {below && (
        <button className="scroll-cue" aria-label={`Scroll to ${below}`} onClick={() => scrollToSection(below)}>
          <span className="mouse-outline" /><span>Scroll down</span><ChevronDown size={14} strokeWidth={1.7} />
        </button>
      )}
    </section>
  );
}