// GitHub REST API client with caching (30 min), stale-cache fallback, and rate-limit handling.

export interface GitHubProfile {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  location: string | null;
}

export interface GitHubRepo {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  homepage: string | null;
  fork: boolean;
  topics?: string[];
}

export interface GitHubData {
  profile: GitHubProfile;
  repos: GitHubRepo[];
  cachedAt: number;
}

const TTL_MS = 30 * 60 * 1000;
const RETRY_KEY = "ykm_github_retry_after";

export class GitHubError extends Error {
  kind: "rate-limit" | "not-found" | "network" | "unknown";
  retryAt?: number;
  constructor(message: string, kind: GitHubError["kind"], retryAt?: number) {
    super(message);
    this.kind = kind;
    this.retryAt = retryAt;
  }
}

function rateLimit(until: number) {
  const when = new Date(until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return new GitHubError(`GitHub rate limit reached. Try again after ${when}.`, "rate-limit", until);
}

function cacheKey(username: string) {
  return `ykm_github_cache_${username.toLowerCase()}`;
}

function readCache(username: string): GitHubData | null {
  try {
    const raw = localStorage.getItem(cacheKey(username));
    return raw ? (JSON.parse(raw) as GitHubData) : null;
  } catch {
    return null;
  }
}

export async function fetchGitHub(username: string, force = false): Promise<GitHubData> {
  const cached = readCache(username);
  if (cached && !force && Date.now() - cached.cachedAt < TTL_MS) return cached;

  try {
    const retryAt = Number(localStorage.getItem(RETRY_KEY));
    if (retryAt > Date.now()) throw rateLimit(retryAt);
    const [pRes, rRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { Accept: "application/vnd.github+json" },
      }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`, {
        headers: { Accept: "application/vnd.github+json" },
      }),
    ]);

    for (const res of [pRes, rRes]) {
      if (res.status === 403 || res.status === 429) {
        const wait = Number(res.headers.get("retry-after"));
        const resetAt = Number(res.headers.get("x-ratelimit-reset")) * 1000;
        const until = wait > 0 ? Date.now() + wait * 1000 : resetAt > Date.now() ? resetAt : Date.now() + 60_000;
        localStorage.setItem(RETRY_KEY, String(until));
        throw rateLimit(until);
      }
      if (res.status === 404) throw new GitHubError("GitHub user not found.", "not-found");
      if (!res.ok) throw new GitHubError(`GitHub request failed (${res.status}).`, "unknown");
    }

    const profile = (await pRes.json()) as GitHubProfile;
    const repos = ((await rRes.json()) as GitHubRepo[])
      .filter((r) => !r.fork)
      .sort((a, b) => b.stargazers_count - a.stargazers_count || b.updated_at.localeCompare(a.updated_at));
    const data: GitHubData = { profile, repos, cachedAt: Date.now() };
    try {
      localStorage.setItem(cacheKey(username), JSON.stringify(data));
    } catch {
      /* storage full: ignore */
    }
    return data;
  } catch (e) {
    if (e instanceof GitHubError) {
      // Fall back to stale cache if available, so the page still shows data.
      if (cached && e.kind !== "not-found") return cached;
      throw e;
    }
    if (cached) return cached;
    throw new GitHubError("Could not reach GitHub. Check your connection and try again.", "network");
  }
}
