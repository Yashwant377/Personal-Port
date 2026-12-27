import type { SiteContent, SectionId } from "@/types";
import { publicSocials } from "./social";
import { DB_VERSION } from "./db";

const FORMAT = "ykm-public-content-1";
const SYNC_STORAGE_KEY = "ykm_github_sync_v1";
export const DEFAULT_GITHUB_REPO = "Yashwant377/Personal-Port";
export const DEFAULT_GITHUB_BRANCH = "main";

export interface Publication {
  format: typeof FORMAT;
  version?: number;
  publishedAt: string;
  content: SiteContent;
}

export interface GitHubSyncConfig {
  repo: string;
  branch: string;
  token: string;
  lastSyncedAt?: string;
}

export function readGitHubSync(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY);
    if (!raw) return { repo: DEFAULT_GITHUB_REPO, branch: DEFAULT_GITHUB_BRANCH, token: "" };
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      repo: (parsed.repo || DEFAULT_GITHUB_REPO).trim(),
      branch: (parsed.branch || DEFAULT_GITHUB_BRANCH).trim(),
      token: (parsed.token || "").trim(),
      lastSyncedAt: parsed.lastSyncedAt,
    };
  } catch {
    return { repo: DEFAULT_GITHUB_REPO, branch: DEFAULT_GITHUB_BRANCH, token: "" };
  }
}

export function writeGitHubSync(next: GitHubSyncConfig) {
  localStorage.setItem(
    SYNC_STORAGE_KEY,
    JSON.stringify({
      repo: (next.repo || DEFAULT_GITHUB_REPO).trim(),
      branch: (next.branch || DEFAULT_GITHUB_BRANCH).trim(),
      token: next.token.trim(),
      lastSyncedAt: next.lastSyncedAt,
    }),
  );
}

/** Builds a sanitized, public-only snapshot (never includes admin credentials, drafts, messages, or private keys). */
export function buildPublication(site: SiteContent, publishedAt: string): Publication {
  const enabled = (id: SectionId) => site.sections.some((section) => section.id === id && section.visible);
  const categories = enabled("skills") ? site.skillCategories.filter((c) => c.visible) : [];
  const content: SiteContent = {
    updatedAt: site.updatedAt,
    profile: {
      ...site.profile,
      photos: enabled("hero") ? site.profile.photos : [],
      professionalIdentity: enabled("about") ? site.profile.professionalIdentity : [],
    },
    socials: enabled("contact") || enabled("hero") || site.footer.showSocials ? publicSocials(site.socials) : [],
    hero: enabled("hero") ? site.hero : {
      heading: "", description: "", backgroundImage: "", animatedWords: [],
      showResumeButton: false, showContactButton: false, showProjectsButton: false,
      resumeLabel: "", projectsLabel: "", contactLabel: "",
    },
    about: enabled("about") ? site.about : {
      paragraphs: [], images: [], philosophy: "", careerGoals: "", careerFocus: "", currentLearning: [], technicalInterests: [],
    },
    skillCategories: categories,
    skills: site.skills.filter((s) => s.visible && categories.some((c) => c.id === s.categoryId)),
    projects: enabled("projects") ? site.projects.filter((p) => p.visible) : [],
    certifications: enabled("certifications") ? site.certifications.filter((c) => c.visible) : [],
    experience: enabled("experience") ? site.experience.filter((e) => e.visible) : [],
    events: enabled("events") ? site.events.filter((e) => e.status === "published") : [],
    resume: enabled("resume") ? site.resume : {
      dataUrl: "", fileName: "", updatedAt: "", size: 0, requireUnlock: true, showDownload: false,
    },
    sections: site.sections.map((s) => s.visible ? s : { ...s, heading: "", description: "" }),
    navItems: site.navItems.filter((n) => n.visible && enabled(n.target)),
    footer: site.footer,
    animations: site.animations,
    theme: site.theme,
    seo: site.seo,
    integrations: { githubUsername: site.integrations.githubUsername, web3formsKey: "" },
  };
  return { format: FORMAT, version: DB_VERSION, publishedAt, content };
}

/** Downloads a portable public-only `portfolio.json` file. */
export function downloadPublication(site: SiteContent, publishedAt: string) {
  const publication = buildPublication(site, publishedAt);
  const url = URL.createObjectURL(new Blob([JSON.stringify(publication)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "portfolio.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function encodeBase64Utf8(json: string): string {
  const bytes = new TextEncoder().encode(json);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Commits `public/portfolio.json` directly to GitHub so GitHub Pages and all devices receive the update. */
export async function pushPublicationToGitHub(
  site: SiteContent,
  publishedAt: string,
  config?: Partial<GitHubSyncConfig>,
): Promise<void> {
  const saved = readGitHubSync();
  const repo = (config?.repo ?? saved.repo).trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/\/$/, "");
  const branch = (config?.branch ?? saved.branch).trim() || DEFAULT_GITHUB_BRANCH;
  const token = (config?.token ?? saved.token).trim();

  if (!repo || !repo.includes("/")) {
    throw new Error("Enter your GitHub repository in owner/repo format (for example, Yashwant377/Personal-Port).");
  }
  if (!token) {
    throw new Error("Add your GitHub Personal Access Token first to publish across all devices.");
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };

  // List `public/` rather than fetching the file body so files >1 MB still return their SHA cleanly.
  let sha: string | undefined;
  const dirRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(repo).replace("%2F", "/")}/contents/public?ref=${encodeURIComponent(branch)}`, {
    headers,
    cache: "no-store",
  });
  if (dirRes.status === 401 || dirRes.status === 403) {
    throw new Error("GitHub rejected the token. Make sure it has 'Contents: Read and write' permission on this repository.");
  }
  if (dirRes.status === 404) {
    throw new Error(`Repository "${repo}" (branch "${branch}") was not found or token lacks access.`);
  }
  if (dirRes.ok) {
    const entries = (await dirRes.json()) as Array<{ name?: string; sha?: string }>;
    if (Array.isArray(entries)) {
      sha = entries.find((e) => e.name === "portfolio.json")?.sha;
    }
  }

  const publication = buildPublication(site, publishedAt);
  const putUrl = `https://api.github.com/repos/${encodeURIComponent(repo).replace("%2F", "/")}/contents/public/portfolio.json`;
  const putRes = await fetch(putUrl, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `Publish portfolio update (${new Date(publishedAt).toISOString()})`,
      content: encodeBase64Utf8(JSON.stringify(publication)),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    const detail = await putRes.json().catch(() => ({} as { message?: string }));
    throw new Error(detail.message || `GitHub publish failed (${putRes.status}).`);
  }

  writeGitHubSync({ repo, branch, token, lastSyncedAt: publishedAt });
}

function isValidPublication(data: unknown): data is Publication {
  if (!data || typeof data !== "object") return false;
  const pub = data as Publication;
  const c = pub.content;
  return Boolean(
    pub.format === FORMAT &&
      pub.publishedAt &&
      c?.profile?.name &&
      Array.isArray(c.profile.photos) &&
      Array.isArray(c.sections) &&
      Array.isArray(c.socials) &&
      c.resume &&
      c.hero &&
      c.theme,
  );
}

async function fetchJsonPublication(url: string, signal: AbortSignal): Promise<Publication | null> {
  try {
    const res = await fetch(url, { cache: "no-cache", signal });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return isValidPublication(data) ? data : null;
  } catch {
    return null;
  }
}

/** Fetches the latest published portfolio for visitors on any device. */
export async function hostedPublication(signal: AbortSignal): Promise<Publication | null> {
  const sync = readGitHubSync();
  const repo = sync.repo || DEFAULT_GITHUB_REPO;
  const branch = sync.branch || DEFAULT_GITHUB_BRANCH;
  const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/public/portfolio.json?t=${Math.floor(Date.now() / 15000)}`;

  const [sameOrigin, rawGitHub] = await Promise.all([
    fetchJsonPublication(`./portfolio.json?t=${Math.floor(Date.now() / 15000)}`, signal),
    fetchJsonPublication(rawUrl, signal),
  ]);

  if (sameOrigin && rawGitHub) {
    return Date.parse(rawGitHub.publishedAt) > Date.parse(sameOrigin.publishedAt) ? rawGitHub : sameOrigin;
  }
  return rawGitHub ?? sameOrigin;
}
