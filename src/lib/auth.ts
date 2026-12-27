// Admin session handling, login rate limiting and credential checks.
import type { AdminAccount } from "@/types";
import { hashSecret, randomHex, safeEqual } from "./crypto";

const SESSION_KEY = "ykm_admin_session";
const LOCK_KEY = "ykm_login_lock";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

export interface Session {
  token: string;
  email: string;
  createdAt: number;
  expiresAt: number;
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s.token || !s.expiresAt || Date.now() > s.expiresAt) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function startSession(email: string): Session {
  const s: Session = {
    token: randomHex(32),
    email,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  return s;
}

export function endSession() {
  localStorage.removeItem(SESSION_KEY);
}

interface LockState {
  failures: number[];
}

function readLock(): LockState {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY) || '{"failures":[]}') as LockState;
  } catch {
    return { failures: [] };
  }
}

/** Returns milliseconds remaining in the lockout window (0 if not locked). */
export function getLockRemainingMs(): number {
  const now = Date.now();
  const recent = readLock().failures.filter((t) => now - t < LOCK_WINDOW_MS);
  if (recent.length >= MAX_ATTEMPTS) {
    return LOCK_WINDOW_MS - (now - recent[recent.length - MAX_ATTEMPTS]);
  }
  return 0;
}

export function recordFailedLogin() {
  const now = Date.now();
  const failures = readLock().failures.filter((t) => now - t < LOCK_WINDOW_MS);
  failures.push(now);
  localStorage.setItem(LOCK_KEY, JSON.stringify({ failures }));
}

export function clearFailedLogins() {
  localStorage.removeItem(LOCK_KEY);
}

export async function checkPassword(account: AdminAccount, email: string, password: string): Promise<boolean> {
  if (email.trim().toLowerCase() !== account.email.trim().toLowerCase()) {
    // Still hash to keep timing similar for unknown emails.
    await hashSecret(password, account.passwordSalt);
    return false;
  }
  const hash = await hashSecret(password, account.passwordSalt);
  return safeEqual(hash, account.passwordHash);
}

export async function checkRecoveryCode(account: AdminAccount, code: string): Promise<boolean> {
  const hash = await hashSecret(code.trim(), account.recoverySalt);
  return safeEqual(hash, account.recoveryHash);
}
