// Central CMS store. Holds the admin "draft" and the public "published" content,
// persisted in the browser (IndexedDB). The public site renders `published`;
// the admin dashboard edits `draft`. With auto-publish ON, every save is published.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ContactMessage, DB, Profile, SiteContent } from "@/types";
import { DB_VERSION, readRecord, writeRecord } from "./db";
import { hashSecret, randomHex } from "./crypto";
import {
  hostedPublication,
  pushPublicationToGitHub,
  readGitHubSync,
  writeGitHubSync,
  type GitHubSyncConfig,
} from "./publication";
import {
  defaultSiteContent,
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_RECOVERY_CODE,
  DEFAULT_SOCIALS,
} from "@/data/defaults";

export const nowIso = () => new Date().toISOString();
export const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${randomHex(3)}`;

// Only add the new examples to the original owner's collections. Never replace a
// matching record (including a hidden one) or re-create it after a later deletion.
function upgradeWork(content: SiteContent, defaults: SiteContent) {
  const owner = content.integrations.githubUsername === defaults.integrations.githubUsername;
  const starterOrder = content.projects.length === 6 && content.projects.every((p, i) => p.id === `project-${i + 1}`);
  const projectDefaults = new Map(defaults.projects.map((p) => [p.id, p]));
  content.projects = content.projects.map((p) => {
    const sample = projectDefaults.get(p.id);
    const steps = sample?.title === p.title ? sample.workflow : [];
    return { ...p, workflow: p.workflow ?? steps };
  });
  if (owner && content.projects.some((p) => projectDefaults.has(p.id))) {
    const additions = defaults.projects.filter((p) => p.status === "completed" && !content.projects.some((row) =>
      row.id === p.id || row.title === p.title || row.github?.replace(/\/$/, "").toLowerCase() === p.github.toLowerCase(),
    ));
    if (starterOrder) {
      const order = defaults.projects.map((p) => p.id);
      content.projects.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    content.projects.unshift(...additions);
  }
  content.experience = content.experience.map((row) => ({ ...row, url: row.url ?? "" }));
  const degree = content.experience.find((row) => row.id === "exp-btech");
  if (owner && degree) {
    const education = defaults.experience.find((row) => row.id === degree.id);
    if (education && degree.organization === education.organization) {
      if (degree.location === "Bhopal, India") degree.location = "";
      if (degree.description === "Undergraduate engineering degree with a specialization in Cyber Security.") {
        degree.description = education.description;
      }
    }
    for (const item of defaults.experience) {
      if (content.experience.some((row) => row.id === item.id || row.title === item.title || (row.url && row.url === item.url))) continue;
      content.experience.push(item);
    }
  }
  const current = content.sections.find((s) => s.id === "experience");
  const revised = defaults.sections.find((s) => s.id === "experience");
  if (current && revised) {
    if (current.heading === "Experience & Learning Journey") current.heading = revised.heading;
    if (current.description === "Education, internships, training, and milestones.") current.description = revised.description;
  }
}

function normalizeContent(c: Partial<SiteContent> | undefined, version: number): SiteContent {
  const d = defaultSiteContent();
  const s = c ?? {};
  const { photo, ...profile } = (s.profile ?? {}) as Partial<Profile> & { photo?: string };
  const content: SiteContent = {
    ...d,
    ...s,
    profile: { ...d.profile, ...profile, photos: profile.photos ?? (photo ? [photo] : d.profile.photos) },
    hero: { ...d.hero, ...s.hero },
    about: { ...d.about, ...s.about },
    resume: { ...d.resume, ...s.resume },
    theme: { ...d.theme, ...s.theme },
    animations: { ...d.animations, ...s.animations },
    footer: { ...d.footer, ...s.footer },
    seo: { ...d.seo, ...s.seo },
    integrations: { ...d.integrations, ...s.integrations },
    sections: (s.sections ?? d.sections).map((section) => ({ ...section })),
    navItems: s.navItems ?? d.navItems,
  };
  if (version < 3) upgradeWork(content, d);
  if (version >= 2) return content;

  // Migrate once so a removed photo, link or PDF stays removed on later loads.
  const originalProfile = content.profile.name === d.profile.name;
  if (!content.resume.dataUrl && !content.resume.updatedAt && originalProfile) {
    content.resume = { ...d.resume, showDownload: content.resume.showDownload };
  }
  if (content.hero.heading === d.profile.headline) content.hero.heading = d.hero.heading;
  if (content.hero.description === d.profile.introduction) content.hero.description = d.hero.description;
  if (content.hero.resumeLabel === "Download Resume") content.hero.resumeLabel = d.hero.resumeLabel;
  content.experience = content.experience.map((entry) =>
    entry.id === "exp-btech" && entry.period === "Add period" ? { ...entry, period: "" } : entry,
  );
  content.certifications = content.certifications.map((cert) =>
    cert.id === "cert-cisco-nas" && cert.description === "Cisco Networking Academy course achievement. Add the exact course name, date and link in the admin dashboard."
      ? { ...cert, description: "Networking coursework through Cisco Networking Academy." } : cert,
  );

  const linked = originalProfile && content.socials.some((item) => item.url === DEFAULT_SOCIALS[0].url);
  content.socials = content.socials.map((s) => {
    if (s.platform === "twitter") return { ...s, platform: "x" };
    if (linked && s.id === "social-linkedin" && !s.url) {
      return { ...s, url: DEFAULT_SOCIALS.find((v) => v.platform === "linkedin")!.url };
    }
    return s;
  });
  for (const item of DEFAULT_SOCIALS) {
    if (item.url && item.platform !== "x") continue;
    if (content.socials.some((s) => s.id === item.id || s.platform === item.platform)) continue;
    content.socials.push({ ...item, url: linked ? item.url : "" });
  }
  return content;
}

export async function createInitialDB(): Promise<DB> {
  const content = defaultSiteContent();
  const salt = randomHex(16);
  const rsalt = randomHex(16);
  return {
    version: DB_VERSION,
    localEdits: false,
    draft: content,
    published: structuredClone(content),
    publishedAt: nowIso(),
    autoPublish: true,
    revisions: [],
    media: [],
    messages: [],
    auditLogs: [{ id: uid("log"), at: nowIso(), action: "Site initialised with default content" }],
    loginHistory: [],
    admin: {
      email: DEFAULT_ADMIN_EMAIL,
      passwordSalt: salt,
      passwordHash: await hashSecret(DEFAULT_ADMIN_PASSWORD, salt),
      recoverySalt: rsalt,
      recoveryHash: await hashSecret(DEFAULT_RECOVERY_CODE, rsalt),
      updatedAt: nowIso(),
    },
  };
}

function normalizeDB(d: DB): DB {
  const version = d.version ?? 1;
  return {
    ...d,
    version: DB_VERSION,
    // A pre-upgrade admin may already have an uploaded file or unpublished edits.
    localEdits: d.localEdits ?? (Boolean(d.loginHistory?.some((l) => l.success)) || d.auditLogs?.length !== 1 || !!d.draft?.resume?.dataUrl),
    draft: normalizeContent(d.draft, version),
    published: normalizeContent(d.published ?? d.draft, version),
    publishedAt: d.publishedAt ?? nowIso(),
    autoPublish: d.autoPublish ?? true,
    revisions: (d.revisions ?? []).map((r) => version < DB_VERSION ? { ...r, snapshot: normalizeContent(r.snapshot, version) } : r),
    media: d.media ?? [],
    messages: d.messages ?? [],
    auditLogs: d.auditLogs ?? [],
    loginHistory: d.loginHistory ?? [],
  };
}

export type PublishMode = "auto" | "none" | "force";

interface CMSValue {
  ready: boolean;
  error: string | null;
  db: DB | null;
  draft: SiteContent;
  live: SiteContent;
  hasUnpublished: boolean;
  needsRemoteSync: boolean;
  syncConfig: GitHubSyncConfig;
  saveSyncConfig: (next: GitHubSyncConfig) => void;
  /** Mutates the whole DB. `label` is written to the audit log when provided. */
  mutate: (label: string | null, fn: (next: DB) => void, publish?: PublishMode) => Promise<void>;
  /** Mutates only the draft site content. */
  update: (label: string, fn: (draft: SiteContent) => void) => Promise<void>;
  publishNow: (overrideSync?: Partial<GitHubSyncConfig>) => Promise<{ syncedRemote: boolean }>;
  restoreRevision: (id: string) => Promise<void>;
  setAutoPublish: (v: boolean) => Promise<void>;
  addMessage: (msg: Pick<ContactMessage, "name" | "email" | "subject" | "message" | "delivered">) => Promise<void>;
  replaceDB: (db: DB) => Promise<void>;
}

const CMSContext = createContext<CMSValue | null>(null);

export function CMSProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncConfig, setSyncConfig] = useState<GitHubSyncConfig>(() => readGitHubSync());
  const dbRef = useRef<DB | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  const saveSyncConfig = useCallback((next: GitHubSyncConfig) => {
    writeGitHubSync(next);
    setSyncConfig(readGitHubSync());
  }, []);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    (async () => {
      try {
        const stored = await readRecord<DB>();
        if (!alive) return;
        const existing = stored ? normalizeDB(stored) : null;
        const [loaded, hosted] = await Promise.all([
          existing ?? createInitialDB(),
          hostedPublication(controller.signal),
        ]);
        if (!alive) return;
        const remoteTime = hosted ? Date.parse(hosted.publishedAt) || 0 : 0;
        const localTime = Date.parse(loaded.publishedAt) || 0;
        const newPublication = Boolean(
          hosted && ((!existing?.localEdits && hosted.publishedAt !== loaded.publishedAt) || remoteTime > localTime),
        );
        if (newPublication && hosted) {
          const strip = (c: SiteContent) => JSON.stringify({ ...c, updatedAt: "" });
          const hadUnpublishedDraft = existing?.localEdits && strip(loaded.draft) !== strip(loaded.published);
          loaded.published = normalizeContent(hosted.content, hosted.version ?? 2);
          loaded.publishedAt = hosted.publishedAt;
          if (!hadUnpublishedDraft) {
            loaded.draft = structuredClone(loaded.published);
            loaded.localEdits = false;
          }
        }
        dbRef.current = loaded;
        setDb(loaded);
        if (!stored || stored.version !== DB_VERSION || newPublication) await writeRecord(loaded);
        if (alive) setReady(true);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Storage is unavailable in this browser.");
        setReady(true);
      }
    })();
    return () => {
      alive = false;
      controller.abort();
    };
  }, []);

  // Keep an already open public tab in sync with the editor on this device.
  useEffect(() => {
    if (!ready || !window.BroadcastChannel) return;
    const updates = new BroadcastChannel("ykm-portfolio-updates");
    channel.current = updates;
    updates.onmessage = async () => {
      const record = await readRecord<DB>().catch(() => null);
      if (record && channel.current === updates) {
        dbRef.current = record;
        setDb(record);
      }
    };
    return () => {
      channel.current = null;
      updates.close();
    };
  }, [ready]);

  const commit = useCallback(async (next: DB) => {
    const previous = dbRef.current;
    dbRef.current = next;
    try {
      await writeRecord(next);
      setDb(next);
      channel.current?.postMessage("saved");
    } catch (err) {
      if (dbRef.current === next) dbRef.current = previous;
      throw err;
    }
  }, []);

  const mutate = useCallback<CMSValue["mutate"]>(
    async (label, fn, publish = "auto") => {
      const cur = dbRef.current;
      if (!cur) throw new Error("Content is still loading.");
      const next = structuredClone(cur);
      fn(next);
      const at = nowIso();
      if (publish !== "none") {
        next.localEdits = true;
        next.draft.updatedAt = at;
      }
      if (label) next.auditLogs = [{ id: uid("log"), at, action: label }, ...next.auditLogs].slice(0, 300);
      if (publish === "force" || (publish === "auto" && next.autoPublish)) {
        if (publish === "force") {
          next.revisions = [
            { id: uid("rev"), at, label: "Manual publish (previous version)", snapshot: cur.published },
            ...next.revisions,
          ].slice(0, 10);
        }
        next.published = structuredClone(next.draft);
        next.publishedAt = at;
      }
      await commit(next);
    },
    [commit],
  );

  const update = useCallback<CMSValue["update"]>(
    (label, fn) => mutate(label, (next) => fn(next.draft)),
    [mutate],
  );

  const publishNow = useCallback<CMSValue["publishNow"]>(
    async (overrideSync) => {
      await mutate("Published website changes", () => {}, "force");
      const current = dbRef.current;
      const cfg = { ...readGitHubSync(), ...overrideSync };
      if (!current || !cfg.token.trim()) {
        return { syncedRemote: false };
      }
      await pushPublicationToGitHub(current.published, current.publishedAt, cfg);
      setSyncConfig(readGitHubSync());
      await mutate("Synced live portfolio to GitHub (all devices)", () => {}, "none");
      return { syncedRemote: true };
    },
    [mutate],
  );

  const restoreRevision = useCallback(
    (id: string) =>
      mutate(
        "Restored a previous published version",
        (next) => {
          const rev = next.revisions.find((r) => r.id === id);
          if (!rev) throw new Error("Revision not found.");
          const at = nowIso();
          next.revisions = [
            { id: uid("rev"), at, label: "Before restore", snapshot: next.published },
            ...next.revisions.filter((r) => r.id !== id),
          ].slice(0, 10);
          next.draft = structuredClone(rev.snapshot);
          next.published = structuredClone(rev.snapshot);
          next.localEdits = true;
          next.publishedAt = at;
        },
        "none",
      ),
    [mutate],
  );

  const setAutoPublish = useCallback(
    (v: boolean) => mutate(`Auto-publish ${v ? "enabled" : "disabled"}`, (next) => { next.autoPublish = v; }, "none"),
    [mutate],
  );

  const addMessage = useCallback<CMSValue["addMessage"]>(
    (msg) =>
      mutate(
        "New contact message received",
        (next) => {
          next.messages = [
            { ...msg, id: uid("msg"), createdAt: nowIso(), read: false, archived: false },
            ...next.messages,
          ].slice(0, 500);
        },
        "none",
      ),
    [mutate],
  );

  const replaceDB = useCallback(async (imported: DB) => {
    await commit(normalizeDB({ ...imported, localEdits: true }));
  }, [commit]);

  const hasUnpublished = useMemo(() => {
    if (!db || db.draft.updatedAt === db.published.updatedAt) return false;
    // Ignore the timestamp so that non-content writes (logins, message receipts) don't count as edits.
    const strip = (c: SiteContent) => JSON.stringify({ ...c, updatedAt: "" });
    return strip(db.draft) !== strip(db.published);
  }, [db]);

  const needsRemoteSync = useMemo(() => {
    if (!db || !db.localEdits) return false;
    const syncedTime = syncConfig.lastSyncedAt ? Date.parse(syncConfig.lastSyncedAt) || 0 : 0;
    const pubTime = Date.parse(db.publishedAt) || 0;
    return pubTime > syncedTime;
  }, [db, syncConfig.lastSyncedAt]);

  const value: CMSValue = {
    ready,
    error,
    db,
    draft: db?.draft ?? defaultSiteContent(),
    live: db?.published ?? defaultSiteContent(),
    hasUnpublished,
    needsRemoteSync,
    syncConfig,
    saveSyncConfig,
    mutate,
    update,
    publishNow,
    restoreRevision,
    setAutoPublish,
    addMessage,
    replaceDB,
  };

  return <CMSContext.Provider value={value}>{children}</CMSContext.Provider>;
}

export function useCMS(): CMSValue {
  const ctx = useContext(CMSContext);
  if (!ctx) throw new Error("useCMS must be used inside CMSProvider");
  return ctx;
}
