import { useState } from "react";
import { motion } from "framer-motion";
import type { SiteContent, Skill } from "@/types";
import { SkillMark } from "@/components/ui/Marks";
import { ChevronDown, ExternalLink, ListFilter } from "lucide-react";
import { Section, Stagger, StaggerItem } from "./motion";
import { cn } from "@/utils/cn";

export function TechTile({ skill }: { skill: Skill }) {
  const inner = (
    <div className="group flex h-full items-center gap-4 rounded-[var(--card-radius)] border border-[var(--line)] bg-[var(--card-bg)] px-5 py-4 transition-colors hover:border-[var(--primary)]/55 hover:bg-[var(--primary)]/5">
      <span className="grid size-11 shrink-0 place-items-center transition-transform duration-300 group-hover:scale-110">
        <SkillMark skill={skill} className="size-9" />
      </span>
      <p className="min-w-0 flex-1 text-[.94rem] font-medium leading-snug text-[var(--fg)]">{skill.name}</p>
      {skill.url && <ExternalLink className="h-4 w-4 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />}
    </div>
  );
  return skill.url ? (
    <a href={skill.url} target="_blank" rel="noopener noreferrer" className="block h-full">{inner}</a>
  ) : (
    <div className="h-full">{inner}</div>
  );
}

export function Skills({ content }: { content: SiteContent }) {
  const cfg = content.sections.find((s) => s.id === "skills");
  const categories = content.skillCategories.filter((c) => c.visible);
  const [selected, setActive] = useState("all");
  const active = categories.some((c) => c.id === selected) ? selected : "all";
  const groups = categories
    .filter((c) => active === "all" || c.id === active)
    .map((c) => ({ ...c, items: content.skills.filter((s) => s.visible && s.categoryId === c.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <Section id="skills" eyebrow="Skills" title={cfg?.heading || "Technical Skills"} description={cfg?.description}>
      {categories.length > 1 && (
        <label className="relative mb-7 flex items-center gap-3 sm:hidden">
          <ListFilter className="pointer-events-none absolute left-4 text-[var(--accent)]" size={18} />
          <select className="w-full appearance-none rounded-xl border border-[var(--line)] bg-[var(--surface)] px-12 py-3 text-base" aria-label="Skill category" value={active} onChange={(e) => setActive(e.target.value)}>
            <option value="all">All skill categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 text-[var(--muted)]" size={18} />
        </label>
      )}
      {categories.length > 1 && (
        <div className="mb-10 hidden flex-wrap gap-2 sm:flex" role="tablist" aria-label="Skill categories">
          {[{ id: "all", name: "All" }, ...categories].map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={active === c.id}
              onClick={() => setActive(c.id)}
              className={cn(
                "relative shrink-0 rounded-full border px-4 py-2 text-sm transition-colors",
                active === c.id ? "border-transparent text-white" : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]",
              )}
            >
              {active === c.id && (
                <motion.span layoutId="skill-tab" className="absolute inset-0 -z-0 rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)]" />
              )}
              <span className="relative">{c.name}</span>
            </button>
          ))}
        </div>
      )}

      {groups.length === 0 ? (
        <p className="text-center text-[var(--muted)]">No skills to display in this category yet.</p>
      ) : (
        <div className="space-y-12">
          {groups.map((g) => (
            <div key={g.id}>
              <div className="mb-5">
                <h3 className="text-lg font-semibold text-[var(--fg)]">{g.name}</h3>
                {g.description && <p className="mt-1 text-sm text-[var(--muted)]">{g.description}</p>}
              </div>
              <Stagger className={cn("grid gap-3 sm:grid-cols-2", g.items.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
                {g.items.map((s) => (
                  <StaggerItem key={s.id}>
                    <TechTile skill={s} />
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
