// Reusable UI primitives shared by the public site and the admin dashboard.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from "lucide-react";
import { cn } from "@/utils/cn";

/* ---------- Button ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
const variants: Record<Variant, string> = {
  primary:
    "text-white bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] shadow-lg shadow-[rgba(var(--primary-rgb),0.25)] hover:brightness-110",
  secondary: "bg-[var(--surface)] text-[var(--fg)] border border-[var(--line)] hover:border-[var(--accent)]",
  outline: "border border-[var(--accent)]/40 text-[var(--fg)] hover:bg-[var(--accent)]/10",
  ghost: "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface)]",
  danger: "bg-red-600 text-white hover:bg-red-500",
};

export const buttonClass = (variant: Variant = "primary", size: "sm" | "md" = "md", extra?: string) =>
  cn(
    "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap rounded-[var(--btn-radius)] transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
    size === "sm" ? "h-9 px-3.5 text-sm" : "h-11 px-5 text-sm sm:text-[15px]",
    variants[variant],
    extra,
  );

export function Button({
  variant = "primary",
  size = "md",
  loading,
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md"; loading?: boolean; icon?: ReactNode }) {
  return (
    <button type="button" {...rest} className={buttonClass(variant, size, className)} disabled={loading || rest.disabled}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
  target,
}: {
  href: string;
  variant?: Variant;
  size?: "sm" | "md";
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
  target?: string;
}) {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      target={target ?? (external ? "_blank" : undefined)}
      rel={external ? "noopener noreferrer" : undefined}
      className={buttonClass(variant, size, className)}
    >
      {icon}
      {children}
    </a>
  );
}

/* ---------- Surfaces ---------- */
export function Card({ className, children, interactive }: { className?: string; children: ReactNode; interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-[var(--card-radius)] border border-[var(--line)] bg-[var(--card-bg)] [backdrop-filter:var(--card-blur)] transition-all duration-300",
        interactive && "hover:-translate-y-1 hover:border-[var(--accent)]/50 hover:shadow-xl hover:shadow-[rgba(var(--accent-rgb),0.08)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = "accent", className }: { children: ReactNode; tone?: "accent" | "muted" | "success" | "warning" | "danger"; className?: string }) {
  const tones = {
    accent: "border-[var(--accent)]/30 bg-[var(--accent)]/10 text-[var(--accent)]",
    muted: "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]",
    success: "border-emerald-400/30 bg-emerald-400/10 text-emerald-500",
    warning: "border-amber-400/30 bg-amber-400/10 text-amber-500",
    danger: "border-red-400/30 bg-red-400/10 text-red-500",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, description, align = "left" }: { eyebrow?: string; title: string; description?: string; align?: "left" | "center" }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">{eyebrow}</p>}
      <h2 className="font-[family-name:var(--font-head)] text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-[var(--muted)] sm:text-lg">{description}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--card-radius)] border border-dashed border-[var(--line)] px-6 py-12 text-center">
      {icon && <div className="text-[var(--accent)]">{icon}</div>}
      <p className="font-medium text-[var(--fg)]">{title}</p>
      {description && <p className="max-w-md text-sm text-[var(--muted)]">{description}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-[var(--surface)]", className)} />;
}

/* ---------- Forms ---------- */
const inputBase =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/70 transition focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 disabled:opacity-60";

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-[var(--fg)]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[var(--muted)]">{hint}</p>}
      {error && <p className="text-xs text-red-500" role="alert">{error}</p>}
    </div>
  );
}

export function Input({ className, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return <input className={cn(inputBase, error && "border-red-400", className)} {...rest} />;
}

export function Textarea({ className, error, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return <textarea className={cn(inputBase, "min-h-[96px] resize-y", error && "border-red-400", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputBase, "pr-8", className)} {...rest}>
      {children}
    </select>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50",
        checked ? "border-transparent bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]" : "border-[var(--line)] bg-[var(--surface)]",
      )}
    >
      <span className={cn("inline-block h-4.5 w-4.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-[3px]")} />
    </button>
  );
}

/* ---------- Modal & confirm ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: "md" | "lg" | "xl";
  footer?: ReactNode;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onClose);
  dismiss.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      const panel = dialog.current;
      const stack = document.querySelectorAll('[role="dialog"]');
      if (!panel || stack[stack.length - 1] !== panel) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        dismiss.current();
      }
      if (e.key !== "Tab") return;
      const focusable = panel.querySelectorAll<HTMLElement>('a[href], button:enabled, input:enabled:not([type="file"]), textarea:enabled, select:enabled');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  // The hero and animated admin panels have their own stacking contexts.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={cn(
              "relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[var(--line)] bg-[var(--bg)] shadow-2xl sm:rounded-3xl",
              size === "md" && "sm:max-w-lg",
              size === "lg" && "sm:max-w-2xl",
              size === "xl" && "sm:max-w-4xl",
            )}
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-5 py-4">
              <h3 id={titleId} className="text-base font-semibold text-[var(--fg)]">{title}</h3>
              <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] px-5 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
  resolve: (v: boolean) => void;
}

/** Returns `ask()` (promise-based confirm dialog) and the dialog node to render once. */
export function useConfirm() {
  const [state, setState] = useState<ConfirmState | null>(null);
  const ask = useCallback(
    (message: string, opts?: { title?: string; confirmLabel?: string; danger?: boolean }) =>
      new Promise<boolean>((resolve) => {
        setState({
          title: opts?.title ?? "Please confirm",
          message,
          confirmLabel: opts?.confirmLabel ?? "Confirm",
          danger: opts?.danger ?? true,
          resolve,
        });
      }),
    [],
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  const dialog = (
    <Modal
      open={!!state}
      onClose={() => close(false)}
      title={state?.title ?? ""}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
          <Button variant={state?.danger ? "danger" : "primary"} onClick={() => close(true)}>
            {state?.confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[var(--muted)]">{state?.message}</p>
    </Modal>
  );
  return { ask, dialog };
}

/* ---------- Toasts ---------- */
type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}
interface ToastApi {
  success: (m: string) => void;
  error: (m: string) => void;
  info: (m: string) => void;
}
const ToastContext = createContext<ToastApi | null>(null);
let toastSeq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((kind: ToastKind, message: string) => {
    const id = toastSeq++;
    setItems((prev) => [...prev.slice(-3), { id, kind, message }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), kind === "error" ? 6000 : 4000);
  }, []);
  const api: ToastApi = {
    success: (m) => push("success", m),
    error: (m) => push("error", m),
    info: (m) => push("info", m),
  };
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 left-4 z-[200] flex flex-col items-end gap-2 sm:left-auto sm:w-96" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => {
            const Icon = t.kind === "success" ? CheckCircle2 : t.kind === "error" ? XCircle : Info;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 40 }}
                className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--bg)]/95 p-4 text-sm text-[var(--fg)] shadow-2xl backdrop-blur"
              >
                <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", t.kind === "success" ? "text-emerald-500" : t.kind === "error" ? "text-red-500" : "text-[var(--accent)]")} />
                <p className="flex-1 leading-snug">{t.message}</p>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "error"; children: ReactNode }) {
  const tones = {
    info: "border-[var(--accent)]/30 bg-[var(--accent)]/10 text-[var(--fg)]",
    warning: "border-amber-400/40 bg-amber-400/10 text-[var(--fg)]",
    error: "border-red-400/40 bg-red-400/10 text-[var(--fg)]",
  };
  const Icon = tone === "info" ? Info : AlertTriangle;
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-3.5 text-sm leading-relaxed", tones[tone])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
