// Overview, contact messages, website customisation, account settings, and security/logs.
import { useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowUp, Download, ExternalLink, Globe2, Inbox, LogOut, Mail, Archive, ArchiveRestore, Trash2, Upload, MailOpen, Search, Shield, RotateCcw } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Notice, Select, Toggle, useConfirm, useToast } from "@/components/ui";
import { SkillMark } from "@/components/ui/Marks";
import { useCMS, nowIso } from "@/lib/cms";
import { checkPassword, endSession, getSession } from "@/lib/auth";
import { hashSecret, randomHex } from "@/lib/crypto";
import { defaultSiteContent } from "@/data/defaults";
import { formatBytes } from "@/lib/files";
import { downloadPublication } from "@/lib/publication";
import { themeVars } from "@/lib/theme";
import { navigate } from "@/lib/router";
import { cn } from "@/utils/cn";
import type { ContactMessage, DB, Footer, Animations, SectionConfig, SectionId, NavItem, Theme, SiteContent } from "@/types";
import { CollectionEditor, DataForm, FieldDef, PanelHeader, SubHeading } from "../shared";
import { validateNewPassword } from "../AdminLogin";

/* =========================== OVERVIEW =========================== */

export function OverviewPanel({ go }: { go: (panel: string) => void }) {
  const { db, draft, hasUnpublished, needsRemoteSync, syncConfig, saveSyncConfig, publishNow, setAutoPublish } = useCMS();
  const toast = useToast();
  const [publishing, setPublishing] = useState(false);
  const [repo, setRepo] = useState(syncConfig.repo);
  const [branch, setBranch] = useState(syncConfig.branch);
  const [token, setToken] = useState(syncConfig.token);
  if (!db) return null;
  const photos = draft.events.reduce((s, e) => s + e.photos.length, 0);
  const unread = db.messages.filter((m) => !m.read && !m.archived).length;
  const stats = [
    { label: "Projects", value: draft.projects.length, panel: "projects" },
    { label: "Certifications", value: draft.certifications.length, panel: "certifications" },
    { label: "Events", value: draft.events.length, panel: "events" },
    { label: "Gallery photographs", value: photos, panel: "gallery" },
    { label: "Skills", value: draft.skills.length, panel: "skills" },
    { label: "Messages", value: db.messages.length, sub: `${unread} unread`, panel: "messages" },
  ];

  const owner = (repo.split("/")[0] || "Yashwant377").trim();
  const newTokenUrl = `https://github.com/settings/personal-access-tokens/new?name=Portfolio+Admin+Sync&description=Publish+portfolio.json+from+Admin+Dashboard&target_name=${encodeURIComponent(owner)}&expires_in=365&contents=write`;

  const publish = async () => {
    setPublishing(true);
    try {
      const nextCfg = { repo: repo.trim(), branch: branch.trim() || "main", token: token.trim(), lastSyncedAt: syncConfig.lastSyncedAt };
      saveSyncConfig(nextCfg);
      const res = await publishNow(nextCfg);
      if (res.syncedRemote) {
        toast.success("Published live to GitHub! All phones and laptops will show your latest changes.");
      } else {
        toast.info("Published in this browser. Paste a GitHub token below (or export portfolio.json) so other devices see your changes.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Publishing failed. Check your GitHub token permissions.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <>
      <PanelHeader title="Overview" description={`Welcome back. Last updated ${new Date(draft.updatedAt).toLocaleString()}.`} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <button key={s.label} onClick={() => go(s.panel)} className="group rounded-2xl border border-[var(--line)] bg-[var(--card-bg)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50">
            <p className="text-2xl font-semibold text-[var(--fg)]">{s.value}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{s.label}</p>
            {s.sub && <p className="mt-1 text-[11px] text-[var(--accent)]">{s.sub}</p>}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-5 p-6">
          <SubHeading title="Publishing status" description="Publish from here so your photos, resume and edits appear on every phone and laptop." />
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={hasUnpublished || needsRemoteSync ? "warning" : "success"}>
              {hasUnpublished ? "Unpublished draft" : needsRemoteSync ? "Saved locally — click Publish Live" : syncConfig.lastSyncedAt ? "Live on all devices" : "Published locally"}
            </Badge>
            <span className="text-xs text-[var(--muted)]">
              {syncConfig.lastSyncedAt
                ? `Last synced to all devices ${new Date(syncConfig.lastSyncedAt).toLocaleString()}`
                : `Last saved ${new Date(db.publishedAt).toLocaleString()}`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] p-4">
            <div>
              <p className="text-sm font-medium text-[var(--fg)]">Auto-publish locally</p>
              <p className="text-xs text-[var(--muted)]">Apply each save immediately in this browser.</p>
            </div>
            <Toggle checked={db.autoPublish} onChange={(v) => setAutoPublish(v)} label="Auto-publish" />
          </div>

          <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--fg)]">Cross-Device Live Publish (GitHub)</h3>
              <a href={newTokenUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline">
                Create GitHub token <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Connect once so clicking <strong>Publish Live</strong> commits <code>public/portfolio.json</code> straight to your GitHub repo and updates all devices automatically. Your token stays only in this browser.
            </p>
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Field label="GitHub repository">
                <Input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="Yashwant377/Personal-Port" />
              </Field>
              <Field label="Branch">
                <Input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="main" />
              </Field>
            </div>
            <Field label="GitHub Personal Access Token (Contents: Read & write)">
              <Input
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="github_pat_..."
              />
            </Field>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button loading={publishing} onClick={publish} icon={<Globe2 className="h-4 w-4" />}>
                {token.trim() ? "Publish Live to All Devices" : "Publish Locally"}
              </Button>
              <Button variant="secondary" onClick={() => window.open("#/", "_blank")} icon={<ExternalLink className="h-4 w-4" />}>
                View website
              </Button>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--line)] pt-4">
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Manual option (no token needed): download <code>portfolio.json</code> and upload it to <code>public/portfolio.json</code> in your GitHub repo.
            </p>
            <Button variant="secondary" size="sm" icon={<Download size={15} />} onClick={() => downloadPublication(db.published, db.publishedAt)}>Export portfolio.json</Button>
          </div>
        </Card>

        <Card className="p-6">
          <SubHeading title="Recent updates" />
          {db.auditLogs.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {db.auditLogs.slice(0, 8).map((l) => (
                <li key={l.id} className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--primary)]" />
                  <div className="min-w-0">
                    <p className="text-[var(--fg)]">{l.action}</p>
                    <p className="text-xs text-[var(--muted)]">{new Date(l.at).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

    </>
  );
}

/* =========================== MESSAGES =========================== */

export function MessagesPanel() {
  const { db, mutate } = useCMS();
  const toast = useToast();
  const { ask, dialog } = useConfirm();
  const [tab, setTab] = useState<"inbox" | "unread" | "archived">("inbox");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<"all" | "today" | "7" | "30">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const messages = db?.messages ?? [];

  const filtered = useMemo(() => {
    const now = Date.now();
    const cutoff = range === "all" ? 0 : range === "today" ? new Date().setHours(0, 0, 0, 0) : now - Number(range) * 86400000;
    return messages.filter((m) => {
      if (tab === "archived" ? !m.archived : m.archived) return false;
      if (tab === "unread" && m.read) return false;
      if (new Date(m.createdAt).getTime() < cutoff) return false;
      if (query) {
        const q = query.toLowerCase();
        return `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [messages, tab, query, range]);

  const selected = messages.find((m) => m.id === selectedId) ?? null;
  const unread = messages.filter((m) => !m.read && !m.archived).length;

  const patch = (id: string, p: Partial<ContactMessage>, label: string) =>
    mutate(label, (next) => {
      next.messages = next.messages.map((m) => (m.id === id ? { ...m, ...p } : m));
    }, "none");

  const open = (m: ContactMessage) => {
    setSelectedId(m.id);
    if (!m.read) patch(m.id, { read: true }, `Read message from ${m.name}`);
  };

  const remove = async (m: ContactMessage) => {
    if (!(await ask(`Delete the message from ${m.name}? This cannot be undone.`, { title: "Delete message?", confirmLabel: "Delete" }))) return;
    await mutate(`Deleted message from ${m.name}`, (next) => {
      next.messages = next.messages.filter((x) => x.id !== m.id);
    }, "none");
    setSelectedId(null);
    toast.success("Message deleted.");
  };

  const tabs = [
    { id: "inbox", label: "Inbox", count: messages.filter((m) => !m.archived).length },
    { id: "unread", label: "Unread", count: unread },
    { id: "archived", label: "Archived", count: messages.filter((m) => m.archived).length },
  ] as const;

  return (
    <>
      <PanelHeader title="Contact Messages" description="Messages sent through the contact form. Reply directly from your email app." />
      <Notice tone="info">
        Messages are stored in this browser. If you connect a form-to-email key in Account Settings, every message is also emailed to you.
      </Notice>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition", tab === t.id ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--fg)]" : "border-[var(--line)] text-[var(--muted)]")}>
            {t.label} <span className="rounded-full bg-[var(--surface)] px-2 text-xs">{t.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <Input className="pl-9" placeholder="Search name, email, subject or message…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search messages" />
        </div>
        <Select value={range} onChange={(e) => setRange(e.target.value as typeof range)} aria-label="Filter by date">
          <option value="all">All dates</option>
          <option value="today">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </Select>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="max-h-[70vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <EmptyState icon={<Inbox className="h-8 w-8" />} title="No messages here" description={messages.length ? "Try another filter." : "Messages from your contact form will appear here."} />
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {filtered.map((m) => (
                <li key={m.id}>
                  <button onClick={() => open(m)} className={cn("flex w-full flex-col gap-1 rounded-xl p-3.5 text-left transition hover:bg-[var(--surface)]", selectedId === m.id && "bg-[var(--surface)]")}>
                    <div className="flex items-center gap-2">
                      {!m.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-label="Unread" />}
                      <span className={cn("truncate text-sm", m.read ? "text-[var(--muted)]" : "font-semibold text-[var(--fg)]")}>{m.name}</span>
                      <span className="ml-auto shrink-0 text-[11px] text-[var(--muted)]">{new Date(m.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="truncate text-sm text-[var(--fg)]">{m.subject}</p>
                    <p className="line-clamp-1 text-xs text-[var(--muted)]">{m.message}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          {!selected ? (
            <EmptyState icon={<MailOpen className="h-8 w-8" />} title="Select a message" description="Choose a message on the left to read it and take action." />
          ) : (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-[var(--fg)]">{selected.subject}</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">From <span className="text-[var(--fg)]">{selected.name}</span> &lt;{selected.email}&gt;</p>
                <p className="text-xs text-[var(--muted)]">{new Date(selected.createdAt).toLocaleString()} {selected.delivered && "· Emailed to you"}</p>
              </div>
              <p className="whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--fg)]">{selected.message}</p>
              <div className="flex flex-wrap gap-2">
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`} className="inline-flex h-10 items-center gap-2 rounded-[var(--btn-radius)] bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] px-4 text-sm font-medium text-white">
                  <Mail className="h-4 w-4" /> Reply by email
                </a>
                <Button variant="secondary" icon={selected.read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />} onClick={() => patch(selected.id, { read: !selected.read }, selected.read ? "Marked message unread" : "Marked message read")}>
                  {selected.read ? "Mark unread" : "Mark read"}
                </Button>
                <Button variant="secondary" icon={selected.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />} onClick={() => patch(selected.id, { archived: !selected.archived }, selected.archived ? "Restored message" : "Archived message")}>
                  {selected.archived ? "Restore" : "Archive"}
                </Button>
                <Button variant="ghost" className="text-red-500" icon={<Trash2 className="h-4 w-4" />} onClick={() => remove(selected)}>Delete</Button>
              </div>
            </div>
          )}
        </Card>
      </div>
      {dialog}
    </>
  );
}

/* =========================== CUSTOMIZATION =========================== */

type CustomTab = "appearance" | "layout" | "navigation" | "footer" | "animations";

const themeFields: FieldDef<Theme>[] = [
  { key: "defaultMode", label: "Default theme", type: "select", options: [{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }] },
  { key: "allowThemeToggle", label: "Visitors can switch theme", type: "bool" },
  { key: "primaryColor", label: "Primary colour", type: "color", hint: "Buttons and gradients" },
  { key: "secondaryColor", label: "Secondary colour", type: "color", hint: "Purple gradient accents" },
  { key: "accentColor", label: "Accent colour", type: "color", hint: "Links, highlights and glow" },
  { key: "bgDark", label: "Background (dark mode)", type: "color" },
  { key: "bgLight", label: "Background (light mode)", type: "color" },
  { key: "font", label: "Typography", type: "select", options: [{ value: "sans", label: "Modern sans" }, { value: "serif", label: "Editorial serif headings" }, { value: "mono", label: "Technical mono headings" }] },
  { key: "fontScale", label: "Font size", type: "select", options: [{ value: "0.9", label: "Small" }, { value: "1", label: "Default" }, { value: "1.1", label: "Large" }] },
  { key: "radius", label: "Corner radius", type: "select", options: [{ value: "none", label: "Sharp" }, { value: "sm", label: "Subtle" }, { value: "md", label: "Medium" }, { value: "lg", label: "Rounded" }, { value: "xl", label: "Very rounded" }] },
  { key: "cardStyle", label: "Card style", type: "select", options: [{ value: "glass", label: "Glass" }, { value: "solid", label: "Solid" }, { value: "outline", label: "Outline" }] },
  { key: "buttonStyle", label: "Button style", type: "select", options: [{ value: "pill", label: "Pill" }, { value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }] },
  { key: "spacing", label: "Spacing preset", type: "select", options: [{ value: "compact", label: "Compact" }, { value: "comfortable", label: "Comfortable" }, { value: "spacious", label: "Spacious" }] },
];

function AppearanceTab() {
  const { draft, update } = useCMS();
  const toast = useToast();
  const [preview, setPreview] = useState<Theme>(draft.theme);
  const [previewMode, setPreviewMode] = useState<"dark" | "light">(draft.theme.defaultMode);
  const vars = themeVars(preview, previewMode) as Record<string, string>;
  const { profile, hero } = draft;
  const [firstName, ...rest] = profile.name.trim().split(/\s+/);
  const skills = draft.skills.filter((s) => s.visible && draft.skillCategories.some((c) => c.visible && c.id === s.categoryId)).slice(0, 2);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
      <Card className="p-6">
        <SubHeading title="Colours, typography & style" description="Changes preview on the right instantly." />
        <DataForm<Theme>
          initial={draft.theme}
          fields={themeFields}
          columns={2}
          onDraftChange={(t) => { setPreview(t); setPreviewMode(t.defaultMode); }}
          submitLabel="Save appearance"
          onSubmit={async (t) => {
            const clean = { ...t, fontScale: Number(t.fontScale) || 1 };
            try {
              await update("Updated website appearance", (d) => { d.theme = clean; });
              toast.success("Appearance saved.");
            } catch {
              toast.error("Could not save the appearance settings.");
            }
          }}
        />
      </Card>

      <div className="min-w-0 space-y-4 xl:sticky xl:top-24 xl:self-start">
        <Card className="p-5">
          <SubHeading title="Live preview" description="Shows the draft before it is published." actions={
            <div className="flex gap-1 rounded-full border border-[var(--line)] p-1">
              {(["dark", "light"] as const).map((m) => (
                <button key={m} onClick={() => setPreviewMode(m)} className={cn("rounded-full px-3 py-1 text-xs capitalize", previewMode === m ? "bg-[var(--accent)]/20 text-[var(--fg)]" : "text-[var(--muted)]")}>{m}</button>
              ))}
            </div>
          } />
          <div
            style={{ ...vars, fontSize: `${preview.fontScale}rem` } as CSSProperties}
            className="relative isolate overflow-hidden rounded-[var(--card-radius)] border border-[var(--line)] bg-[var(--bg)] p-5 text-[var(--fg)]"
          >
            <img src={hero.backgroundImage || "images/sky.webp"} alt="" className={cn("absolute inset-0 -z-10 size-full object-cover", previewMode === "light" ? "opacity-20 invert hue-rotate-180" : "opacity-70 mix-blend-screen")} />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 break-words">
                <p className="text-[.7em] font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">{hero.heading}</p>
                <h3 className="mt-2 text-[1.6em] font-extrabold leading-tight tracking-tight">{firstName}<span className="text-gradient block">{rest.join(" ")}</span></h3>
              </div>
              {profile.photos[0] && <img src={profile.photos[0]} alt="Profile cover preview" className="size-24 rounded-full border-2 border-[var(--primary)] object-cover" />}
            </div>
            <p className="mt-3 text-[.85em] text-[var(--muted)]">{hero.description}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {hero.showProjectsButton && <span className="inline-flex h-9 items-center rounded-[var(--btn-radius)] bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] px-3 text-[.8em] font-medium text-white">{hero.projectsLabel}</span>}
              {hero.showContactButton && <span className="inline-flex h-9 items-center rounded-[var(--btn-radius)] border border-[var(--line)] px-3 text-[.8em]">{hero.contactLabel}</span>}
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {skills.map((skill) => (
                <div key={skill.id} className="flex items-center gap-2 rounded-[var(--card-radius)] border border-[var(--line)] bg-[var(--card-bg)] p-3 text-[.75em] [backdrop-filter:var(--card-blur)]">
                  <SkillMark skill={skill} className="size-6" /> {skill.name}
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function LayoutTab() {
  const { draft, update } = useCMS();
  const [rows, setRows] = useState<SectionConfig[]>(draft.sections);
  const set = (i: number, p: Partial<SectionConfig>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    setRows((r) => { const n = [...r]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  };
  const dirty = JSON.stringify(rows) !== JSON.stringify(draft.sections);
  return (
    <Card className="p-6">
      <SubHeading title="Section layout" description="Enable or disable sections, change their order, and edit headings and descriptions." actions={
        <div className="flex gap-2">
          <Button variant="ghost" disabled={!dirty} onClick={() => setRows(draft.sections)}>Discard</Button>
          <Button disabled={!dirty} onClick={() => update("Updated section layout", (d) => { d.sections = rows; })}>Save layout</Button>
        </div>
      } />
      <ul className="space-y-3">
        {rows.map((s, i) => (
          <li key={s.id} className={cn("rounded-2xl border border-[var(--line)] p-4 transition", !s.visible && "opacity-60")}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="w-8 text-center text-xs text-[var(--muted)]">{i + 1}</span>
              <span className="min-w-[7rem] text-sm font-semibold capitalize text-[var(--fg)]">{s.id}</span>
              <div className="ml-auto flex items-center gap-2">
                <Toggle checked={s.visible} onChange={(v) => set(i, { visible: v })} label={`Show ${s.id} section`} />
                <Button size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
              </div>
            </div>
            {s.id !== "hero" && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Heading" htmlFor={`h-${s.id}`}><Input id={`h-${s.id}`} value={s.heading} maxLength={120} onChange={(e) => set(i, { heading: e.target.value })} /></Field>
                <Field label="Description" htmlFor={`d-${s.id}`}><Input id={`d-${s.id}`} value={s.description} maxLength={300} onChange={(e) => set(i, { description: e.target.value })} /></Field>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

const SECTION_OPTIONS: { value: SectionId; label: string }[] = [
  { value: "hero", label: "Home (top)" }, { value: "about", label: "About" }, { value: "skills", label: "Skills" },
  { value: "certifications", label: "Certifications" }, { value: "projects", label: "Projects" }, { value: "experience", label: "Experience" },
  { value: "events", label: "Events" }, { value: "resume", label: "Resume" }, { value: "contact", label: "Contact" },
];

function NavigationTab() {
  const { draft, update } = useCMS();
  const fields: FieldDef<NavItem>[] = [
    { key: "label", label: "Label", type: "text", required: true, maxLength: 40 },
    { key: "target", label: "Links to section", type: "select", required: true, options: SECTION_OPTIONS },
  ];
  return (
    <CollectionEditor<NavItem>
      title="Navigation links"
      description="Order here is the order in the menu. Hidden links stay saved but are not shown."
      items={draft.navItems}
      fields={fields}
      itemLabel="Navigation link"
      titleKey="label"
      subtitleKey="target"
      createItem={() => ({ id: `nav-${Date.now().toString(36)}`, visible: true, label: "", target: "about" })}
      onChange={(items, label) => update(label, (d) => { d.navItems = items; })}
    />
  );
}

function FooterTab() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Footer>[] = [
    { key: "description", label: "Footer description", type: "textarea", full: true, maxLength: 300 },
    { key: "copyright", label: "Copyright text", type: "text", full: true, maxLength: 200, hint: "Use {year} to insert the current year automatically." },
    { key: "showSocials", label: "Show social links", type: "bool" },
    { key: "showLocation", label: "Show location", type: "bool" },
  ];
  return (
    <Card className="p-6">
      <SubHeading title="Footer" description="Footer text and visibility. Social links are managed under Social Links." />
      <DataForm<Footer> initial={draft.footer} fields={fields} submitLabel="Save footer" onSubmit={(f) => update("Updated footer", (d) => { d.footer = f; })} />
    </Card>
  );
}

function AnimationsTab() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Animations>[] = [
    { key: "enabled", label: "Enable animations", type: "bool" },
    { key: "intensity", label: "Animation intensity", type: "select", options: [{ value: "subtle", label: "Subtle" }, { value: "normal", label: "Normal" }, { value: "expressive", label: "Expressive" }] },
    { key: "scrollEffects", label: "Scroll effects (parallax)", type: "bool" },
    { key: "autoRotatePhotos", label: "Auto-swipe profile photos", type: "bool", hint: "Show the next portrait every five seconds." },
  ];
  return (
    <Card className="p-6">
      <SubHeading title="Animations" description="Visitors who prefer reduced motion in their system settings always see the calm version." />
      <DataForm<Animations> initial={draft.animations} fields={fields} submitLabel="Save animation settings" onSubmit={(a) => update("Updated animation settings", (d) => { d.animations = a; })} />
    </Card>
  );
}

export function CustomizePanel() {
  const [tab, setTab] = useState<CustomTab>("appearance");
  const tabs: { id: CustomTab; label: string }[] = [
    { id: "appearance", label: "Appearance" },
    { id: "layout", label: "Layout" },
    { id: "navigation", label: "Navigation" },
    { id: "footer", label: "Footer" },
    { id: "animations", label: "Animations" },
  ];
  return (
    <>
      <PanelHeader title="Website Customization" description="Colours, typography, layout, navigation, footer and animations. Everything is applied to the public website when published." />
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm transition", tab === t.id ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--fg)]" : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]")}>{t.label}</button>
        ))}
      </div>
      {tab === "appearance" && <AppearanceTab />}
      {tab === "layout" && <LayoutTab />}
      {tab === "navigation" && <NavigationTab />}
      {tab === "footer" && <FooterTab />}
      {tab === "animations" && <AnimationsTab />}
    </>
  );
}

/* =========================== ACCOUNT =========================== */

export function AccountPanel() {
  const { db, draft, mutate } = useCMS();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [shownCode, setShownCode] = useState<string | null>(null);

  if (!db) return null;

  const verify = async () => {
    const ok = await checkPassword(db.admin, db.admin.email, current);
    if (!ok) toast.error("Current password is incorrect.");
    return ok;
  };

  const changeEmail = async () => {
    if (!newEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newEmail.trim())) return toast.error("Enter a valid new email address.");
    if (!(await verify())) return;
    setBusy("email");
    await mutate("Changed admin email address", (next) => { next.admin = { ...next.admin, email: newEmail.trim().toLowerCase(), updatedAt: nowIso() }; }, "none");
    toast.success("Admin email updated. Use it at your next sign in.");
    setCurrent(""); setNewEmail(""); setBusy(null);
  };

  const changePassword = async () => {
    const policy = validateNewPassword(newPw);
    if (policy) return toast.error(policy);
    if (newPw !== confirmPw) return toast.error("New passwords do not match.");
    if (!(await verify())) return;
    setBusy("password");
    try {
      const salt = randomHex(16);
      const hash = await hashSecret(newPw, salt);
      await mutate("Changed admin password", (next) => { next.admin = { ...next.admin, passwordSalt: salt, passwordHash: hash, updatedAt: nowIso() }; }, "none");
      toast.success("Password changed successfully.");
      setCurrent(""); setNewPw(""); setConfirmPw("");
    } finally {
      setBusy(null);
    }
  };

  const changeRecovery = async () => {
    if (!(await verify())) return;
    setBusy("recovery");
    const code = `RECOVERY-${randomHex(6).toUpperCase()}`;
    const rsalt = randomHex(16);
    const rhash = await hashSecret(code, rsalt);
    await mutate("Generated new recovery code", (next) => { next.admin = { ...next.admin, recoverySalt: rsalt, recoveryHash: rhash, updatedAt: nowIso() }; }, "none");
    setShownCode(code);
    setCurrent("");
    setBusy(null);
    toast.success("New recovery code generated. Save it now; it is shown only once.");
  };

  const logout = () => {
    endSession();
    navigate("/admin/login");
  };

  const session = getSession();

  return (
    <>
      <PanelHeader title="Account Settings" description="Admin credentials, recovery code, and third-party integration keys. Keep this page private." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-6">
          <SubHeading title="Admin credentials" description={`Signed in as ${db.admin.email}${session ? ` · session until ${new Date(session.expiresAt).toLocaleTimeString()}` : ""}`} />
          <Field label="Current password (required for any change)" htmlFor="acc-current">
            <Input id="acc-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New email" htmlFor="acc-email"><Input id="acc-email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder={db.admin.email} /></Field>
            <div className="flex items-end"><Button variant="secondary" className="w-full" loading={busy === "email"} onClick={changeEmail}>Change email</Button></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="acc-newpw" hint="10+ characters with letters and numbers"><Input id="acc-newpw" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></Field>
            <Field label="Confirm new password" htmlFor="acc-confirm"><Input id="acc-confirm" type="password" autoComplete="new-password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} /></Field>
          </div>
          <Button loading={busy === "password"} onClick={changePassword} icon={<Shield className="h-4 w-4" />}>Change password</Button>
        </Card>

        <div className="space-y-6">
          <Card className="space-y-4 p-6">
            <SubHeading title="Forgot-password recovery code" description="Used on the 'Forgot password' page to reset your password. Generating a new code invalidates the old one." />
            <Button variant="secondary" loading={busy === "recovery"} onClick={changeRecovery} icon={<RotateCcw className="h-4 w-4" />}>Generate new recovery code</Button>
            {shownCode && (
              <Notice tone="warning">
                <span>Your new recovery code: <strong className="font-mono select-all">{shownCode}</strong>. Store it safely. It will not be shown again.</span>
              </Notice>
            )}
          </Card>

          <Card className="p-6">
            <SubHeading title="Form-to-email integration" description="Emails every contact form message to you. Free key from web3forms.com (enter the access key you receive by email)." />
            <IntegrationForm />
          </Card>

          <Card className="p-6">
            <SubHeading title="Sign out" />
            <Button variant="secondary" icon={<LogOut className="h-4 w-4" />} onClick={logout}>Sign out of admin</Button>
          </Card>
        </div>
      </div>
      <p className="mt-6 text-xs text-[var(--muted)]">GitHub username used for the repository showcase: <span className="text-[var(--fg)]">{draft.integrations.githubUsername || "not set"}</span> (edit in the integrations form).</p>
    </>
  );
}

function IntegrationForm() {
  const { draft, update } = useCMS();
  const fields: FieldDef<SiteContent["integrations"]>[] = [
    { key: "web3formsKey", label: "Web3Forms access key", type: "text", full: true, placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx", hint: "Leave empty to keep messages in the site inbox only." },
    { key: "githubUsername", label: "GitHub username", type: "text", placeholder: "Yashwant377", maxLength: 39 },
  ];
  return <DataForm<SiteContent["integrations"]> initial={draft.integrations} fields={fields} submitLabel="Save integrations" onSubmit={(i) => update("Updated integration settings", (d) => { d.integrations = i; })} />;
}

/* =========================== SECURITY & LOGS =========================== */

export function SecurityPanel() {
  const { db, draft, mutate, replaceDB } = useCMS();
  const toast = useToast();
  const { ask, dialog } = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetText, setResetText] = useState("");
  if (!db) return null;
  const session = getSession();

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: nowIso(), ...db }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast.success("Backup downloaded. Keep this file private: it contains your admin password hash.");
  };

  const importBackup = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Partial<DB>;
      if (!data.draft || !data.published || !data.admin) throw new Error("This file is not a valid portfolio backup.");
      if (!(await ask("Importing replaces ALL current content, media, messages and logs in this browser.", { title: "Import backup?", confirmLabel: "Replace everything" }))) return;
      await replaceDB({ ...(db), ...(data as DB) });
      toast.success("Backup imported successfully.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read the backup file.");
    }
  };

  const resetContent = async () => {
    if (resetText !== "RESET") return toast.error('Type RESET to confirm.');
    await mutate("Reset website content to defaults", (next) => { next.draft = defaultSiteContent(); }, "force");
    setResetText("");
    toast.success("Website content reset to defaults.");
  };

  const clearLogin = () => mutate("Cleared login history", (next) => { next.loginHistory = []; }, "none");
  const clearAudit = () => mutate("Cleared activity log", (next) => { next.auditLogs = []; }, "none");

  const mediaBytes = db.media.reduce((s, m) => s + m.size, 0);

  return (
    <>
      <PanelHeader title="Security & Activity Logs" description="Sign-in history, content audit trail, backups and data controls." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-xs text-[var(--muted)]">Session expires</p><p className="mt-1 font-medium text-[var(--fg)]">{session ? new Date(session.expiresAt).toLocaleString() : "—"}</p></Card>
        <Card className="p-5"><p className="text-xs text-[var(--muted)]">Stored media</p><p className="mt-1 font-medium text-[var(--fg)]">{db.media.length} files · {formatBytes(mediaBytes)}</p></Card>
        <Card className="p-5"><p className="text-xs text-[var(--muted)]">Storage</p><p className="mt-1 font-medium text-[var(--fg)]">Browser (IndexedDB)</p></Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <SubHeading title="Login history" description="Every sign-in attempt, successful or not." actions={db.loginHistory.length > 0 ? <Button size="sm" variant="ghost" onClick={clearLogin}>Clear</Button> : undefined} />
          {db.loginHistory.length === 0 ? <p className="text-sm text-[var(--muted)]">No sign-in activity yet.</p> : (
            <ul className="max-h-96 divide-y divide-[var(--line)] overflow-y-auto">
              {db.loginHistory.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-3 text-sm">
                  <Badge tone={l.success ? "success" : "danger"}>{l.success ? "Success" : "Failed"}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[var(--fg)]">{l.reason}</p>
                    <p className="truncate text-xs text-[var(--muted)]">{l.email} · {new Date(l.at).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <SubHeading title="Activity log" description="Content changes made from this dashboard." actions={db.auditLogs.length > 0 ? <Button size="sm" variant="ghost" onClick={clearAudit}>Clear</Button> : undefined} />
          {db.auditLogs.length === 0 ? <p className="text-sm text-[var(--muted)]">No activity yet.</p> : (
            <ul className="max-h-96 divide-y divide-[var(--line)] overflow-y-auto">
              {db.auditLogs.map((l) => (
                <li key={l.id} className="py-3 text-sm">
                  <p className="text-[var(--fg)]">{l.action}</p>
                  <p className="text-xs text-[var(--muted)]">{new Date(l.at).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <SubHeading title="Backup & restore" description="Move your content to another browser or keep a safety copy." />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportBackup}>Export backup (JSON)</Button>
            <Button variant="secondary" icon={<Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Import backup</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ""; }} />
          </div>
        </Card>

        <Card className="space-y-4 border-red-500/30 p-6">
          <SubHeading title="Reset website content" description={`Restores all website content to the defaults. Your media library, messages and logs are kept. Type RESET to confirm.`} />
          <div className="flex flex-wrap gap-2">
            <Input className="max-w-[12rem]" value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" aria-label="Type RESET to confirm" />
            <Button variant="danger" onClick={resetContent} disabled={resetText !== "RESET"}>Reset content</Button>
          </div>
        </Card>
      </div>
      {dialog}
      <p className="mt-6 text-xs text-[var(--muted)]">Draft last updated {new Date(draft.updatedAt).toLocaleString()}. Admin passwords are stored as PBKDF2-SHA256 hashes, never in plain text.</p>
    </>
  );
}
