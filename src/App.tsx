import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { CMSProvider, useCMS } from "@/lib/cms";
import { ToastProvider } from "@/components/ui";
import { Loader } from "@/components/public/chrome";
import { useRoute } from "@/lib/router";
import { applyTheme } from "@/lib/theme";
import { PublicSite } from "@/pages/Public";
import { AdminLoginPage } from "@/admin/AdminLogin";
import { AdminDashboard } from "@/admin/AdminDashboard";

const MODE_KEY = "ykm_theme_mode";

export default function App() {
  return (
    <CMSProvider>
      <ToastProvider>
        <Root />
      </ToastProvider>
    </CMSProvider>
  );
}

function Root() {
  const { ready, error, live } = useCMS();
  const route = useRoute();
  const [storedMode, setStoredMode] = useState<"dark" | "light" | null>(() => {
    const v = localStorage.getItem(MODE_KEY);
    return v === "dark" || v === "light" ? v : null;
  });

  const mode: "dark" | "light" = (live.theme.allowThemeToggle && storedMode) || live.theme.defaultMode || "dark";

  useEffect(() => {
    if (ready) applyTheme(live.theme, mode);
  }, [ready, live.theme, mode]);

  useEffect(() => {
    document.documentElement.dataset.animations = live.animations.enabled ? "on" : "off";
  }, [live.animations.enabled]);

  useEffect(() => {
    const t = live.seo.title || live.profile.name;
    if (route.name.startsWith("admin")) document.title = "Admin | " + t;
  }, [route, live.seo.title, live.profile.name]);

  const toggleMode = () => {
    const next = mode === "dark" ? "light" : "dark";
    localStorage.setItem(MODE_KEY, next);
    setStoredMode(next);
  };

  if (!ready) return <Loader />;

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] p-6 text-center text-slate-200">
        <div>
          <h1 className="text-xl font-semibold">Browser storage is unavailable</h1>
          <p className="mt-2 max-w-md text-sm text-slate-400">{error}. Enable IndexedDB / site data in your browser settings and reload.</p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {route.name === "admin-login" || route.name === "admin-forgot" ? (
        <AdminLoginPage mode={route.name === "admin-forgot" ? "forgot" : "login"} />
      ) : route.name === "admin-dashboard" ? (
        <AdminDashboard panel={route.panel} />
      ) : (
        <PublicSite route={route} content={live} mode={mode} onToggleMode={toggleMode} />
      )}
    </MotionConfig>
  );
}
