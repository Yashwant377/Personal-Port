// Admin dashboard shell: session guard, sidebar navigation, top bar and panel routing.
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award, BookOpen, CalendarRange, Cpu, Globe2, Images, Inbox, KeyRound, LayoutDashboard, LogOut,
  Menu, Palette, Settings2, Share2, ShieldCheck, Sparkles, Image as ImageIcon, FileText, FolderKanban, User, Wand2, X, ExternalLink, Layers,
} from "lucide-react";
import { Badge, Button, useToast } from "@/components/ui";
import { useCMS } from "@/lib/cms";
import { endSession, getSession } from "@/lib/auth";
import { navigate } from "@/lib/router";
import { cn } from "@/utils/cn";
import { OverviewPanel, MessagesPanel, CustomizePanel, AccountPanel, SecurityPanel } from "./panels/SitePanels";
import { ProfilePanel, HeroPanel, AboutPanel, SkillsPanel, CertificationsPanel, ProjectsPanel, ExperiencePanel, SocialPanel, SeoPanel } from "./panels/ContentPanels";
import { EventsPanel, GalleryPanel, ResumePanel, MediaPanel } from "./panels/MediaPanels";
import type { LucideIcon } from "lucide-react";

interface NavEntry {
  id: string;
  label: string;
  icon: LucideIcon;
}
interface NavGroup {
  title: string;
  items: NavEntry[];
}

const NAV: NavGroup[] = [
  { title: "Dashboard", items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }] },
  {
    title: "Content",
    items: [
      { id: "profile", label: "Profile Management", icon: User },
      { id: "hero", label: "Hero Section", icon: Sparkles },
      { id: "about", label: "About Me", icon: BookOpen },
      { id: "skills", label: "Skills Management", icon: Cpu },
      { id: "certifications", label: "Certifications", icon: Award },
      { id: "projects", label: "Projects", icon: FolderKanban },
      { id: "experience", label: "Experience & Education", icon: CalendarRange },
      { id: "events", label: "Events & Memories", icon: Images },
      { id: "gallery", label: "Photo Gallery", icon: ImageIcon },
      { id: "resume", label: "Resume Management", icon: FileText },
      { id: "media", label: "Media Library", icon: Layers },
    ],
  },
  {
    title: "Website",
    items: [
      { id: "messages", label: "Contact Messages", icon: Inbox },
      { id: "social", label: "Social Links", icon: Share2 },
      { id: "customize", label: "Website Customization", icon: Palette },
      { id: "seo", label: "SEO Settings", icon: Globe2 },
    ],
  },
  {
    title: "System",
    items: [
      { id: "account", label: "Account Settings", icon: Settings2 },
      { id: "security", label: "Security & Activity Logs", icon: ShieldCheck },
    ],
  },
];

const PANEL_LABEL: Record<string, string> = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.id, i.label])));

export function AdminDashboard({ panel }: { panel: string }) {
  const { db, hasUnpublished, needsRemoteSync, syncConfig, publishNow, ready } = useCMS();
  const toast = useToast();
  const [session, setSession] = useState(() => getSession());
  const [drawer, setDrawer] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Server-side style guard: every render verifies the session, and it is re-checked periodically.
  useEffect(() => {
    const check = () => {
      const s = getSession();
      setSession(s);
      if (!s) navigate("/admin/login");
    };
    check();
    const t = window.setInterval(check, 30000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    setDrawer(false);
    window.scrollTo({ top: 0 });
  }, [panel]);

  if (!ready || !db) return null;
  if (!session) return null;

  const go = (id: string) => navigate(`/admin/dashboard/${id}`);
  const logout = () => {
    endSession();
    navigate("/admin/login");
  };

  const panels: Record<string, ReactNode> = {
    overview: <OverviewPanel go={go} />,
    profile: <ProfilePanel />,
    hero: <HeroPanel />,
    about: <AboutPanel />,
    skills: <SkillsPanel />,
    certifications: <CertificationsPanel />,
    projects: <ProjectsPanel />,
    experience: <ExperiencePanel />,
    events: <EventsPanel />,
    gallery: <GalleryPanel />,
    resume: <ResumePanel />,
    media: <MediaPanel />,
    messages: <MessagesPanel />,
    social: <SocialPanel />,
    customize: <CustomizePanel />,
    seo: <SeoPanel />,
    account: <AccountPanel />,
    security: <SecurityPanel />,
  };

  const unread = db.messages.filter((m) => !m.read && !m.archived).length;

  const sidebar = (
    <nav aria-label="Admin navigation" className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] text-xs font-bold text-white">YKM</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--fg)]">Admin Dashboard</p>
          <p className="truncate text-[11px] text-[var(--muted)]">{db.admin.email}</p>
        </div>
      </div>
      <div className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {NAV.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = panel === item.id;
                const badge = item.id === "messages" && unread > 0 ? unread : null;
                return (
                  <li key={item.id}>
                    <a
                      href={`#/admin/dashboard/${item.id}`}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                        active ? "text-[var(--fg)]" : "text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]",
                      )}
                    >
                      {active && <motion.span layoutId="admin-active" className="absolute inset-0 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/10" />}
                      <item.icon className="relative h-4 w-4 shrink-0" />
                      <span className="relative flex-1 truncate">{item.label}</span>
                      {badge && <span className="relative rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-black">{badge}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--line)] p-3">
        <a href="#/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]">
          <ExternalLink className="h-4 w-4" /> View public website
        </a>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--surface)] hover:text-red-500">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-[90] bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-[95] w-[85%] max-w-xs border-r border-[var(--line)] bg-[var(--bg)] shadow-2xl lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <button onClick={() => setDrawer(false)} className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)]" aria-label="Close menu"><X className="h-4 w-4" /></button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-8">
            <button onClick={() => setDrawer(true)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] lg:hidden" aria-label="Open admin menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{PANEL_LABEL[panel] ?? "Overview"}</p>
              <p className="hidden text-xs text-[var(--muted)] sm:block">
                {syncConfig.token ? "Connected to GitHub — click Publish Live to update all devices." : "Saved in this browser — connect GitHub in Overview to publish to all devices."}
              </p>
            </div>
            <Badge tone={hasUnpublished || needsRemoteSync ? "warning" : "success"} className="hidden sm:inline-flex">
              {hasUnpublished ? "Unpublished draft" : needsRemoteSync ? "Local only" : syncConfig.lastSyncedAt ? "Live on all devices" : "Published locally"}
            </Badge>
            {(hasUnpublished || needsRemoteSync || !syncConfig.lastSyncedAt) && (
              <Button
                size="sm"
                loading={publishing}
                onClick={async () => {
                  setPublishing(true);
                  try {
                    const res = await publishNow();
                    if (res.syncedRemote) {
                      toast.success("Published live to GitHub! All devices will see your changes.");
                    } else {
                      go("overview");
                      toast.info("Published in this browser. Add your GitHub token below to sync across all devices.");
                    }
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "Could not publish to GitHub.");
                  } finally {
                    setPublishing(false);
                  }
                }}
                icon={<Wand2 className="h-3.5 w-3.5" />}
              >
                Publish Live
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <AnimatePresence mode="wait">
            <motion.div key={panel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {panels[panel] ?? panels.overview}
            </motion.div>
          </AnimatePresence>
          <p className="mt-16 flex items-center gap-2 text-xs text-[var(--muted)]"><KeyRound className="h-3.5 w-3.5" /> Admin pages are protected: a valid sign-in is required on every visit.</p>
        </main>
      </div>
    </div>
  );
}
