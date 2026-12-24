import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, ExternalLink, FileText, LockKeyhole, LockKeyholeOpen, Mail } from "lucide-react";
import { motion } from "framer-motion";
import type { ResumeFile, SiteContent } from "@/types";
import { Button, Card, useToast } from "@/components/ui";
import { PdfPreview } from "@/components/ui/PdfPreview";
import { downloadDataUrl, formatBytes } from "@/lib/files";
import { scrollToSection } from "@/lib/router";
import { Section, useMotionSettings } from "./motion";

const READER_ENTRY = "ykm-reader-entry";
const fileKey = (file: ResumeFile) => `${file.fileName}:${file.updatedAt}:${file.requireUnlock}`;

function VisitorResume({ file, standalone = false }: { file: ResumeFile; standalone?: boolean }) {
  const toast = useToast();
  const [locked, setLocked] = useState(() => file.requireUnlock && !(standalone && sessionStorage.getItem(READER_ENTRY) === fileKey(file)));
  const unlockButton = useRef<HTMLButtonElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const motionSettings = useMotionSettings();

  useEffect(() => {
    if (standalone) sessionStorage.removeItem(READER_ENTRY);
  }, [standalone]);

  function openReader() {
    const target = new URL("#/resume", window.location.href);
    const tab = window.open("about:blank", "_blank");
    if (!tab) return toast.error("Allow pop-ups to open the resume in a new tab.");
    // Pass the reveal to this tab only. Fresh visits and reloads start locked.
    tab.opener = null;
    tab.sessionStorage.setItem(READER_ENTRY, fileKey(file));
    tab.location.replace(target.href);
  }

  function toggle(relock: boolean) {
    setLocked(relock);
    requestAnimationFrame(() => {
      const next = relock ? unlockButton.current : actions.current?.querySelector<HTMLButtonElement>("button");
      next?.focus({ preventScroll: true });
      if (!relock && !standalone && toolbar.current) {
        const offset = (document.querySelector(".site-header")?.clientHeight ?? 72) + 16;
        window.scrollTo({ top: window.scrollY + toolbar.current.getBoundingClientRect().top - offset });
      }
    });
  }

  return (
    <Card className="overflow-hidden">
      <div ref={toolbar} className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] p-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] sm:size-11"><FileText size={22} /></span>
          <div className="min-w-0">
            <p className="line-clamp-2 break-words text-sm font-semibold sm:text-base" title={file.fileName}>{file.fileName || "Resume.pdf"}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              PDF &middot; {formatBytes(file.size)}
              {file.updatedAt && <> &middot; Updated {new Date(file.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</>}
            </p>
          </div>
        </div>
        {!locked && (
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full" ref={actions}>
            {file.showDownload && (
              <>
                <Button size="sm" className="max-sm:h-10 max-sm:flex-1 max-sm:px-2" icon={<Download size={16} />} onClick={() => downloadDataUrl(file.dataUrl, file.fileName || "Resume.pdf")}>Download PDF</Button>
                {!standalone && <Button variant="secondary" size="sm" aria-label="Open in new tab" title="Open in new tab" className="max-sm:size-10 max-sm:px-0" icon={<ExternalLink size={16} />} onClick={openReader}><span className="max-sm:sr-only">Open in new tab</span></Button>}
              </>
            )}
            {file.requireUnlock && <Button size="sm" variant="ghost" className={file.showDownload ? "max-sm:size-10 max-sm:px-0" : ""} aria-label="Lock preview" title="Lock preview" icon={<LockKeyhole size={16} />} onClick={() => toggle(true)}><span className={file.showDownload ? "max-sm:sr-only" : ""}>Lock preview</span></Button>}
          </div>
        )}
      </div>
      <div className="relative">
        <PdfPreview dataUrl={file.dataUrl} locked={locked} />
        {locked && (
          <motion.div className="resume-unlock" initial={motionSettings.enabled ? { opacity: 0 } : false} animate={{ opacity: 1 }}>
            <span className="resume-lock-icon"><LockKeyhole size={25} strokeWidth={1.8} /></span>
            <p className="mt-4 text-2xl font-semibold tracking-tight">Resume preview locked</p>
            <p className="mt-2 text-sm text-slate-200 sm:text-base">Unlock to read the full resume{file.showDownload ? " and download the PDF" : ""}.</p>
            <button ref={unlockButton} className="hero-button project-action mt-6" onClick={() => toggle(false)}>
              <LockKeyholeOpen size={18} /> Unlock resume
            </button>
          </motion.div>
        )}
      </div>
    </Card>
  );
}

export function Resume({ content, standalone = false }: { content: SiteContent; standalone?: boolean }) {
  const { resume, sections } = content;
  const cfg = sections.find((s) => s.id === "resume");
  const defaultDescription = cfg?.description === "View or download my resume.";
  if (standalone) {
    return (
      <main className="standalone-resume mx-auto w-full max-w-6xl px-3 pb-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 py-5">
          <a href="#/" className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)]"><ArrowLeft size={16} />Back to portfolio</a>
          <h1 className="text-base font-semibold">{cfg?.heading || "Resume"}</h1>
        </div>
        {cfg?.visible && resume.dataUrl ? <VisitorResume key={fileKey(resume)} file={resume} standalone /> : <p>No resume is currently available.</p>}
      </main>
    );
  }
  return (
    <Section id="resume" eyebrow="Curriculum vitae" title={cfg?.heading || "Resume"}
      description={!resume.dataUrl || (defaultDescription && !resume.showDownload) ? undefined : cfg?.description}>
      {resume.dataUrl ? (
        <VisitorResume key={fileKey(resume)} file={resume} />
      ) : (
        <div className="flex flex-wrap items-center gap-5 text-[var(--muted)]">
          No resume is currently available.
          {sections.some((s) => s.id === "contact" && s.visible) && (
            <Button variant="secondary" icon={<Mail size={16} />} onClick={() => scrollToSection("contact")}>Request a copy</Button>
          )}
        </div>
      )}
    </Section>
  );
}