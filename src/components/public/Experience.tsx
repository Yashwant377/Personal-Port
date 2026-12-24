import { useState } from "react";
import { Download, ExternalLink, ListFilter, X } from "lucide-react";
import type { Experience as Entry, ExperienceType, SiteContent } from "@/types";
import { isWebUrl } from "@/lib/social";
import { Reveal, Section } from "./motion";
import "./work.css";

const headings: Record<ExperienceType, string> = {
  education: "Education",
  internship: "Internships",
  employment: "Employment",
  training: "Training",
  milestone: "Milestones",
  "personal-project": "Personal projects",
};

function TimelineItem({ item }: { item: Entry }) {
  const link = isWebUrl(item.url) ? new URL(item.url) : null;
  const github = link && /(^|\.)github\.com$/i.test(link.hostname);
  const location = item.location && !item.organization.includes(item.location) ? item.location : "";
  const organization = [item.organization, location].filter(Boolean).join(", ");
  return (
    <li className="journey-item">
      <div className="journey-heading">
        <h4>{item.title}</h4>
        {item.period && <span>{item.period}</span>}
      </div>
      {organization && <p className="journey-origin">{organization}</p>}
      {item.description && <p className="journey-description">{item.description}</p>}
      {(link || item.document) && (
        <div className="journey-links">
          {link && (
            <a className="work-link" href={link.href} target="_blank" rel="noopener noreferrer">
              <span>{github ? "View on GitHub" : "View reference"}</span><ExternalLink size={15} aria-hidden />
            </a>
          )}
          {item.document && (
            <a className="work-link" href={item.document} download={item.documentName || "document"}>
              <Download size={15} aria-hidden /><span>{item.documentName || "Supporting document"}</span>
            </a>
          )}
        </div>
      )}
    </li>
  );
}

export function Experience({ content }: { content: SiteContent }) {
  const cfg = content.sections.find((s) => s.id === "experience");
  const [filter, setFilter] = useState<ExperienceType | null>(null);
  const groups = new Map<ExperienceType, Entry[]>();
  for (const item of content.experience) {
    if (!item.visible) continue;
    if (!groups.has(item.type)) groups.set(item.type, []);
    groups.get(item.type)!.push(item);
  }
  const active = filter && groups.size > 1 && groups.has(filter) ? filter : null;

  return (
    <Section id="experience" className="work-style" title={cfg?.heading || "Experience and learning"} description={cfg?.description}>
      {!groups.size && <p className="text-[var(--muted)]">No timeline entries yet.</p>}
      {!!groups.size && (
        <div className="journey">
          {Array.from(groups, ([type, entries]) => {
            if (active && active !== type) return null;
            const heading = headings[type];
            return (
              <Reveal key={type} className="journey-group">
                <h3>
                  {groups.size === 1 ? heading : (
                    <button type="button" aria-pressed={type === active} title={active ? "Show all entries" : `Filter by ${heading}`}
                      onClick={() => {
                        setFilter(active ? null : type);
                        document.getElementById("experience")?.scrollIntoView({ block: "start" });
                      }}>
                      {heading}
                      {active ? <span>Show all <X size={14} /></span> : <ListFilter size={16} aria-hidden />}
                    </button>
                  )}
                </h3>
                <ol>{entries.map((item) => <TimelineItem key={item.id} item={item} />)}</ol>
              </Reveal>
            );
          })}
        </div>
      )}
    </Section>
  );
}