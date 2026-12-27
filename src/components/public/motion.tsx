// Motion helpers: scroll reveal, staggered lists, and admin-controlled animation intensity.
import { createContext, useContext, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { cn } from "@/utils/cn";
import type { Animations } from "@/types";

const MotionCtx = createContext<Animations>({ enabled: true, autoRotatePhotos: true, intensity: "normal", scrollEffects: true });

export const MotionSettingsProvider = MotionCtx.Provider;

export function useMotionSettings(): Animations {
  return useContext(MotionCtx);
}

export function intensityFactor(i: Animations["intensity"]): number {
  return i === "subtle" ? 0.5 : i === "expressive" ? 1.6 : 1;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const s = useMotionSettings();
  if (!s.enabled) return <div className={className}>{children}</div>;
  const f = intensityFactor(s.intensity);
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 * f }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  const s = useMotionSettings();
  if (!s.enabled) return <div className={className}>{children}</div>;
  const step = 0.08 * intensityFactor(s.intensity);
  const variants: Variants = { hidden: {}, show: { transition: { staggerChildren: step } } };
  return (
    <motion.div className={className} variants={variants} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const s = useMotionSettings();
  if (!s.enabled) return <div className={cn(className)}>{children}</div>;
  return (
    <motion.div className={className} variants={fadeUp}>
      {children}
    </motion.div>
  );
}

export const CONTAINER = "site-shell";

/** Standard page section with a reveal-animated heading. */
export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("relative scroll-mt-14 py-[calc(var(--section-y)*.6)] sm:scroll-mt-8 sm:py-[var(--section-y)]", className)}>
      <div className={CONTAINER}>
        <Reveal>
          {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">{eyebrow}</p>}
          <h2 id={`${id}-title`} className="max-w-3xl text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
            {title}
          </h2>
          {description && <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">{description}</p>}
        </Reveal>
        <div className="mt-7 sm:mt-11">{children}</div>
      </div>
    </section>
  );
}
