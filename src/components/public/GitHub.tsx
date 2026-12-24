import { useEffect, useState, useCallback, useRef } from "react";
import { useInView } from "framer-motion";
import { BookMarked, GitFork, RefreshCw, Star, Clock, ArrowUpRight } from "lucide-react";
import { fetchGitHub, GitHubError, type GitHubData } from "@/lib/github";
import { Badge, Button, Card, Notice, Skeleton } from "@/components/ui";
import { GithubIcon } from "@/components/ui/BrandIcons";
import { SkillMark } from "@/components/ui/Marks";
import { Stagger, StaggerItem } from "./motion";

// Public pins from github.com/Yashwant377, without any estimated activity metrics.
const pinned = [
  ["Discord-clone", "HTML"], ["jenkins-setup", "Jenkins"], ["modern-chair", "CSS"],
  ["Password-Generator", "JavaScript"], ["Razorpay-Clone", "HTML"], ["Tic-Tac-Toe", "JavaScript"],
];

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Shell: "#89e051", HTML: "#e34c26",
  CSS: "#563d7c", "C++": "#f34b7d", C: "#555555", Dockerfile: "#384d54", HCL: "#844FBA", YAML: "#cb171e",
};

function timeAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return "today";
  if (d < 30) return `${d} day${d > 1 ? "s" : ""} ago`;
  if (d < 365) return `${Math.floor(d / 30)} month${Math.floor(d / 30) > 1 ? "s" : ""} ago`;
  return `${Math.floor(d / 365)} year${Math.floor(d / 365) > 1 ? "s" : ""} ago`;
}

export function GitHubSection({ username }: { username: string }) {
  const region = useRef<HTMLDivElement>(null);
  const nearViewport = useInView(region, { once: true, margin: "320px" });
  const [data, setData] = useState<GitHubData | null>(null);
  const [error, setError] = useState<GitHubError | null>(null);
  const [loading, setLoading] = useState(true);
  const [cooldown, setCooldown] = useState(false);
  const usePins = !data && username.toLowerCase() === "yashwant377" && error?.kind !== "not-found";

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        setData(await fetchGitHub(username, force));
      } catch (e) {
        setError(e instanceof GitHubError ? e : new GitHubError("Unexpected error loading GitHub data.", "unknown"));
      } finally {
        setLoading(false);
      }
    },
    [username],
  );

  useEffect(() => {
    if (nearViewport) void load();
  }, [nearViewport, load]);

  useEffect(() => {
    if (!error?.retryAt) return;
    setCooldown(true);
    const id = setTimeout(() => setCooldown(false), Math.max(0, error.retryAt - Date.now()));
    return () => clearTimeout(id);
  }, [error?.retryAt]);

  return (
    <div ref={region} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">GitHub</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--fg)]">Repository showcase</h3>
          <p className="mt-2 max-w-xl text-sm text-[var(--muted)]">{usePins ? "Selected repositories from my GitHub profile." : `Public repositories from @${username}.`}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => load(true)} loading={loading} disabled={cooldown} title={cooldown ? error?.message : undefined} icon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
          <Button size="sm" onClick={() => window.open(`https://github.com/${username}`, "_blank", "noopener,noreferrer")} icon={<GithubIcon className="h-4 w-4" />}>GitHub profile</Button>
        </div>
      </div>

      {usePins && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pinned.map(([name, tech]) => (
            <a key={name} href={`https://github.com/Yashwant377/${name}`} target="_blank" rel="noopener noreferrer"
              className="flex min-w-0 items-center gap-4 rounded-[var(--card-radius)] border border-[var(--line)] p-5 text-sm font-medium transition-colors hover:border-[var(--primary)]">
              <SkillMark skill={{ name: tech, icon: "" }} className="size-6" />
              <span className="min-w-0 flex-1 truncate">{name}</span>
              <ArrowUpRight size={16} className="shrink-0 text-[var(--muted)]" />
            </a>
          ))}
        </div>
      )}
      {loading && !data && !usePins && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Skeleton className="h-56" />
          <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
        </div>
      )}

      {error && !data && usePins && <p className="text-xs text-[var(--muted)]" role="status">Showing saved links while live GitHub data is unavailable.</p>}
      {error && !data && !usePins && (
        <Notice tone={error.kind === "rate-limit" ? "warning" : "error"}>
          <span className="flex flex-wrap items-center gap-3">
            {error.message}
            {!cooldown && <Button size="sm" variant="secondary" onClick={() => load(true)}>Try again</Button>}
          </span>
        </Notice>
      )}

      {data && (
        <>
          {error && <Notice tone="warning">{error.message} Showing the last cached data.</Notice>}
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <img src={data.profile.avatar_url} alt={`${data.profile.login} avatar`} loading="lazy" className="h-16 w-16 rounded-full ring-2 ring-[var(--line)]" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--fg)]">{data.profile.name || data.profile.login}</p>
                  <a href={data.profile.html_url} target="_blank" rel="noopener noreferrer" className="text-sm text-[var(--accent)] hover:underline">@{data.profile.login}</a>
                </div>
              </div>
              {data.profile.bio && <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">{data.profile.bio}</p>}
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <Stat label="Repos" value={data.profile.public_repos} />
                <Stat label="Followers" value={data.profile.followers} />
                <Stat label="Following" value={data.profile.following} />
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--muted)]"><Clock className="h-3 w-3" /> Updated {timeAgo(new Date(data.cachedAt).toISOString())}</p>
            </Card>

            {data.repos.length === 0 ? (
              <Card className="flex items-center justify-center border-dashed p-10 text-sm text-[var(--muted)]">No public repositories found.</Card>
            ) : (
              <Stagger className="grid gap-4 sm:grid-cols-2">
                {data.repos.slice(0, 10).map((r) => (
                  <StaggerItem key={r.id}>
                    <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="block h-full">
                      <Card interactive className="flex h-full flex-col p-5">
                        <div className="flex items-start gap-2.5">
                          <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                          <p className="truncate text-sm font-semibold text-[var(--fg)]">{r.name}</p>
                        </div>
                        <p className="mt-2 line-clamp-2 flex-1 text-sm text-[var(--muted)]">{r.description || "No description provided."}</p>
                        {r.topics && r.topics.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {r.topics.slice(0, 3).map((t) => <Badge key={t} tone="muted">{t}</Badge>)}
                          </div>
                        )}
                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                          {r.language && (
                            <span className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLORS[r.language] ?? "var(--accent)" }} />
                              {r.language}
                            </span>
                          )}
                          <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5" />{r.stargazers_count}</span>
                          <span className="flex items-center gap-1"><GitFork className="h-3.5 w-3.5" />{r.forks_count}</span>
                          <span>{timeAgo(r.updated_at)}</span>
                        </div>
                      </Card>
                    </a>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2.5">
      <p className="text-lg font-semibold text-[var(--fg)]">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</p>
    </div>
  );
}
