import { BookOpen, Briefcase, Code2, Compass, GraduationCap, Target, Award, Flag, Building2, ChevronDown } from "lucide-react";
import type { ExperienceType, SiteContent } from "@/types";
import { Card } from "@/components/ui";
import { Section, Stagger, StaggerItem, Reveal } from "./motion";

const TYPE_ICON: Record<ExperienceType, typeof GraduationCap> = {
  education: GraduationCap,
  internship: Briefcase,
  employment: Building2,
  training: BookOpen,
  milestone: Flag,
  "personal-project": Code2,
};

export function About({ content }: { content: SiteContent }) {
  const { about, profile, experience, certifications, sections } = content;
  const cfg = sections.find((s) => s.id === "about");
  const education = experience.filter((e) => e.visible && (e.type === "education" || e.type === "milestone"));
  const certCount = certifications.filter((c) => c.visible && c.status === "completed").length;

  const infoCards = [
    { icon: GraduationCap, title: "Education", body: [profile.education, profile.college].filter(Boolean).join(", ") },
    { icon: Award, title: "Certifications", body: certCount ? `${certCount} certifications and course achievements` : "" },
    { icon: Compass, title: "Technical Interests", body: about.technicalInterests.join(", ") },
    { icon: BookOpen, title: "Current Learning", body: about.currentLearning.join(" · ") },
    { icon: Target, title: "Career Focus", body: about.careerFocus },
  ].filter((c) => c.body && c.body.trim());

  return (
    <Section id="about" eyebrow="About" title={cfg?.heading || "About Me"} description={cfg?.description}>
      <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          {profile.headline && <h3 className="text-balance text-2xl font-semibold tracking-tight text-[var(--fg)]">{profile.headline}</h3>}
          {about.paragraphs.filter(Boolean).map((p, i) => (
            <Reveal key={i} delay={i * 0.05}>
              <p className="text-base leading-relaxed text-[var(--muted)] sm:text-lg">{p}</p>
            </Reveal>
          ))}

          {about.philosophy && (
            <Reveal delay={0.1}>
              <blockquote className="relative mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
                <span className="absolute top-0 left-0 h-full w-1 rounded-l-2xl bg-gradient-to-b from-[var(--accent)] to-[var(--secondary)]" />
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Learning philosophy</p>
                <p className="mt-2 text-lg leading-relaxed text-[var(--fg)]">{about.philosophy}</p>
              </blockquote>
            </Reveal>
          )}

          {about.careerGoals && (
            <Reveal delay={0.15}>
              <div className="mt-4 rounded-2xl border border-[var(--line)] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--secondary)]">Career goals</p>
                <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">{about.careerGoals}</p>
              </div>
            </Reveal>
          )}

          {profile.professionalIdentity.length > 0 && (
            <details className="group border-y border-[var(--line)] py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-[var(--fg)]">
                Professional focus <ChevronDown size={18} className="text-[var(--accent)] transition-transform group-open:rotate-180" />
              </summary>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-[var(--muted)] marker:text-[var(--primary)]">
                {profile.professionalIdentity.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </details>
          )}

          {about.images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 pt-4">
              {about.images.map((src, i) => (
                <img key={i} src={src} alt={`Supporting image ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Stagger className="grid gap-4 sm:grid-cols-2">
            {infoCards.map((c) => (
              <StaggerItem key={c.title} className={c.title === "Education" || c.title === "Current Learning" ? "sm:col-span-2" : ""}>
                <Card interactive className="h-full p-5">
                  <c.icon className="mb-3 h-5 w-5 text-[var(--accent)]" />
                  <p className="text-sm font-semibold text-[var(--fg)]">{c.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{c.body}</p>
                </Card>
              </StaggerItem>
            ))}
          </Stagger>

          {education.length > 0 && (
            <Card className="p-6">
              <p className="mb-5 text-sm font-semibold text-[var(--fg)]">Educational & technical development</p>
              <ol className="relative space-y-6 border-l border-[var(--line)] pl-6">
                {education.map((item) => {
                  const Icon = TYPE_ICON[item.type] ?? Flag;
                  return (
                    <li key={item.id} className="relative">
                      <span className="absolute -left-[37px] flex h-6 w-6 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--bg)] text-[var(--accent)]">
                        <Icon className="h-3 w-3" />
                      </span>
                      {item.period && <p className="text-xs font-medium text-[var(--accent)]">{item.period}</p>}
                      <p className="mt-0.5 text-sm font-medium text-[var(--fg)]">{item.title}</p>
                      {item.organization && <p className="text-xs text-[var(--muted)]">{item.organization}</p>}
                    </li>
                  );
                })}
              </ol>
            </Card>
          )}
        </div>
      </div>
    </Section>
  );
}
