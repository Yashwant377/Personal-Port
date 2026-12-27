// Admin sign-in, forgot-password (recovery code) and session start.
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { Button, Card, Field, Input, Notice, useToast } from "@/components/ui";
import { useCMS, uid, nowIso } from "@/lib/cms";
import {
  checkPassword,
  checkRecoveryCode,
  clearFailedLogins,
  getLockRemainingMs,
  getSession,
  recordFailedLogin,
  startSession,
} from "@/lib/auth";
import { hashSecret, randomHex } from "@/lib/crypto";
import { navigate } from "@/lib/router";
import { cn } from "@/utils/cn";

/** Minimum policy for any admin password. */
export function validateNewPassword(pw: string): string | null {
  if (pw.length < 10) return "Password must be at least 10 characters long.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Password must contain both letters and numbers.";
  return null;
}

export function AdminLoginPage({ mode }: { mode: "login" | "forgot" }) {
  const { db, mutate, ready } = useCMS();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recovery, setRecovery] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lockMs, setLockMs] = useState(getLockRemainingMs());

  useEffect(() => {
    if (getSession()) navigate("/admin/dashboard");
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setLockMs(getLockRemainingMs()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const locked = lockMs > 0;
  const lockMinutes = Math.ceil(lockMs / 60000);

  const logAttempt = (success: boolean, reason: string, who: string) =>
    mutate(null, (next) => {
      next.loginHistory = [{ id: uid("login"), at: nowIso(), email: who, success, reason }, ...next.loginHistory].slice(0, 200);
    }, "none");

  const onLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!db || locked) return;
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ok = await checkPassword(db.admin, email, password);
      if (ok) {
        clearFailedLogins();
        startSession(db.admin.email);
        await logAttempt(true, "Signed in", db.admin.email);
        toast.success("Welcome back.");
        navigate("/admin/dashboard");
      } else {
        recordFailedLogin();
        await logAttempt(false, "Invalid email or password", email.trim());
        setError("Invalid email or password.");
      }
    } catch {
      setError("Sign-in failed. Please try again.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  };

  const onRecover = async (e: FormEvent) => {
    e.preventDefault();
    if (!db) return;
    const policy = validateNewPassword(newPassword);
    if (policy) return setError(policy);
    if (newPassword !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    setError(null);
    try {
      if (!(await checkRecoveryCode(db.admin, recovery))) {
        await logAttempt(false, "Wrong recovery code", db.admin.email);
        setError("The recovery code is incorrect.");
        return;
      }
      const salt = randomHex(16);
      const rsalt = randomHex(16);
      const hash = await hashSecret(newPassword, salt);
      // Rotate the recovery code as well so a used code cannot be reused.
      const newRecovery = `RECOVERY-${randomHex(6).toUpperCase()}`;
      const rhash = await hashSecret(newRecovery, rsalt);
      await mutate("Admin password reset via recovery code", (next) => {
        next.admin = { ...next.admin, passwordSalt: salt, passwordHash: hash, recoverySalt: rsalt, recoveryHash: rhash, updatedAt: nowIso() };
        next.loginHistory = [{ id: uid("login"), at: nowIso(), email: next.admin.email, success: true, reason: "Password reset via recovery code" }, ...next.loginHistory];
      }, "none");
      setRecovery("");
      setNewPassword("");
      setConfirm("");
      window.alert(`Password reset. Your NEW recovery code is:\n\n${newRecovery}\n\nSave it somewhere safe. The old recovery code no longer works.`);
      toast.success("Password reset. Please sign in with your new password.");
      navigate("/admin/login");
    } catch {
      setError("Could not reset password. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="grid-bg absolute inset-0 opacity-60" />
        <div className="glow-orb absolute -top-32 left-1/4 h-96 w-96 bg-[var(--primary)]" />
        <div className="glow-orb absolute -bottom-32 right-1/4 h-96 w-96 bg-[var(--secondary)] opacity-30" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] text-white shadow-xl">
            {mode === "forgot" ? <KeyRound className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[var(--fg)]">{mode === "forgot" ? "Reset admin password" : "Admin sign in"}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {mode === "forgot" ? "Use your recovery code to set a new password." : "Manage your portfolio content securely."}
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          {!ready || !db ? (
            <p className="text-sm text-[var(--muted)]">Loading…</p>
          ) : mode === "login" ? (
            <form onSubmit={onLogin} className="space-y-5" noValidate>
              {locked && (
                <Notice tone="error">Too many failed attempts. Try again in about {lockMinutes} minute{lockMinutes > 1 ? "s" : ""}.</Notice>
              )}
              <Field label="Email" htmlFor="admin-email">
                <Input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" disabled={locked} />
              </Field>
              <Field label="Password" htmlFor="admin-password">
                <Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={locked} />
              </Field>
              {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
              <Button type="submit" className="w-full" loading={busy} disabled={locked}>Sign in</Button>
              <div className="flex items-center justify-between text-sm">
                <a href="#/admin/forgot" className="text-[var(--accent)] hover:underline">Forgot password?</a>
                <a href="#/" className="text-[var(--muted)] hover:text-[var(--fg)]">Back to website</a>
              </div>
            </form>
          ) : (
            <form onSubmit={onRecover} className="space-y-5" noValidate>
              <Field label="Recovery code" htmlFor="rec-code" hint="The recovery code was set when the admin account was created or last changed.">
                <Input id="rec-code" value={recovery} onChange={(e) => setRecovery(e.target.value)} autoComplete="off" />
              </Field>
              <Field label="New password" htmlFor="rec-new" hint="At least 10 characters with letters and numbers.">
                <Input id="rec-new" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </Field>
              <Field label="Confirm new password" htmlFor="rec-confirm">
                <Input id="rec-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
              {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
              <Button type="submit" className="w-full" loading={busy}>Reset password</Button>
              <a href="#/admin/login" className={cn("flex items-center justify-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)]")}>
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </a>
            </form>
          )}
        </Card>

        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
          <ShieldCheck className="h-3.5 w-3.5" /> Sessions expire automatically after 8 hours. All sign-in attempts are logged.
        </p>
      </div>
    </div>
  );
}
