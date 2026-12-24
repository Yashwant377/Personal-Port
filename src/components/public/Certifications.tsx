import { useState } from "react";
import { CalendarDays, Download, ExternalLink, Fingerprint, X } from "lucide-react";
import type { Certification, SiteContent } from "@/types";
import { Badge, Button, Card, Modal } from "@/components/ui";
import { CredentialMark } from "@/components/ui/Marks";
import { downloadDataUrl } from "@/lib/files";
import { Section, Stagger, StaggerItem } from "./motion";
import { cn } from "@/utils/cn";

type Filter = "all" | "completed" | "in-progress";

function CertDetail({ cert, onClose }: { cert: Certification; onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      title={cert.name}
      footer={
        <>
          {cert.badge.startsWith("data:application/pdf") && (
            <Button variant="secondary" icon={<Download size={16} />} onClick={() => downloadDataUrl(cert.badge, `${cert.name}.pdf`)}>Certificate PDF</Button>
          )}
          {cert.verifyUrl && (
            <Button icon={<ExternalLink className="h-4 w-4" />} onClick={() => window.open(cert.verifyUrl, "_blank", "noopener,noreferrer")}>
              Verify credential
            </Button>
          )}
          <Button variant="secondary" onClick={onClose} icon={<X className="h-4 w-4" />}>Close</Button>
        </>
      }
    >
      <div className="space-y-5">
        <CredentialMark cert={cert} className="mx-auto size-28" />
        <p className="text-sm font-medium text-[var(--accent)]">{cert.issuer}</p>
        <p className="text-sm leading-relaxed text-[var(--muted)]">{cert.description}</p>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--line)] p-3">
            <dt className="text-xs text-[var(--muted)]">Status</dt>
            <dd className="mt-1 text-[var(--fg)]">{cert.status === "completed" ? "Completed" : "In progress"}</dd>
          </div>
          {cert.issueDate && <div className="rounded-xl border border-[var(--line)] p-3">
            <dt className="text-xs text-[var(--muted)]">Issue date</dt>
            <dd className="mt-1 text-[var(--fg)]">{cert.issueDate}</dd>
          </div>}
          {cert.credentialId && <div className="rounded-xl border border-[var(--line)] p-3 sm:col-span-2">
            <dt className="text-xs text-[var(--muted)]">Credential ID</dt>
            <dd className="mt-1 font-mono text-[var(--fg)]">{cert.credentialId}</dd>
          </div>}
        </dl>
        {cert.technologies.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {cert.technologies.map((t) => <Badge key={t} tone="muted">{t}</Badge>)}
          </div>
        )}
      </div>
    </Modal>
  );
}

function CertCard({ cert, onOpen }: { cert: Certification; onOpen: () => void }) {
  const done = cert.status === "completed";
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View details for ${cert.name}`}
      className="group block h-full w-full text-left"
    >
      <Card interactive className={cn("flex h-full flex-col p-6", !done && "border-dashed")}>
        <div className="flex items-start justify-between gap-3">
          <CredentialMark cert={cert} className="transition-transform duration-300 group-hover:scale-105" />
          <Badge tone={done ? "success" : "warning"}>{done ? "Completed" : "In progress"}</Badge>
        </div>
        <h3 className="mt-5 text-base font-semibold leading-snug text-[var(--fg)]">{cert.name}</h3>
        <p className="mt-1 text-sm text-[var(--accent)]">{cert.issuer}</p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--muted)]">{cert.description}</p>
        <div className="mt-auto space-y-3 pt-5">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
            {cert.issueDate && <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{cert.issueDate}</span>}
            {cert.credentialId && <span className="flex items-center gap-1.5 font-mono"><Fingerprint className="h-3.5 w-3.5" />{cert.credentialId}</span>}
          </div>
          {cert.technologies.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {cert.technologies.slice(0, 4).map((t) => <Badge key={t} tone="muted">{t}</Badge>)}
            </div>
          )}
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)]">
            {cert.verifyUrl ? "Verify credential" : "View details"} <ExternalLink className="h-3.5 w-3.5" />
          </span>
        </div>
      </Card>
    </button>
  );
}

export function Certifications({ content }: { content: SiteContent }) {
  const cfg = content.sections.find((s) => s.id === "certifications");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Certification | null>(null);
  const items = content.certifications.filter((c) => c.visible);
  const completed = items.filter((c) => c.status === "completed");
  const inProgress = items.filter((c) => c.status === "in-progress");
  const showCompleted = filter !== "in-progress";
  const showProgress = filter !== "completed";

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: items.length },
    { id: "completed", label: "Completed", count: completed.length },
    { id: "in-progress", label: "In progress", count: inProgress.length },
  ];

  return (
    <Section id="certifications" eyebrow="Certifications" title={cfg?.heading || "Certifications"} description={cfg?.description}>
      <div className="mb-10 flex flex-wrap gap-2" role="tablist" aria-label="Filter certifications">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => setFilter(t.id)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
              filter === t.id ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--fg)]" : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]",
            )}
          >
            {t.label}
            <span className="rounded-full bg-[var(--surface)] px-2 text-xs">{t.count}</span>
          </button>
        ))}
      </div>

      {items.length === 0 && <p className="text-center text-[var(--muted)]">No certifications added yet.</p>}

      {showCompleted && completed.length > 0 && (
        <div className="mb-14">
          <h3 className="mb-5 text-sm font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">Completed</h3>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {completed.map((c) => (
              <StaggerItem key={c.id}><CertCard cert={c} onOpen={() => setSelected(c)} /></StaggerItem>
            ))}
          </Stagger>
        </div>
      )}

      {showProgress && (
        <div>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">In progress</h3>
          <p className="mb-5 text-sm text-[var(--muted)]">Certifications I am currently working towards. They are kept separate from completed ones.</p>
          {inProgress.length === 0 ? (
            <Card className="border-dashed p-8 text-center text-sm text-[var(--muted)]">No certifications are in progress right now.</Card>
          ) : (
            <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {inProgress.map((c) => (
                <StaggerItem key={c.id}><CertCard cert={c} onOpen={() => setSelected(c)} /></StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      )}

      {selected && <CertDetail cert={selected} onClose={() => setSelected(null)} />}
    </Section>
  );
}
