import { useEffect, useRef, useState, type FormEvent } from "react";
import { Copy, Check, Mail, MapPin, Send, ShieldCheck } from "lucide-react";
import type { SiteContent } from "@/types";
import { Button, Card, Field, Input, Textarea, useToast } from "@/components/ui";
import { SocialLinks } from "./SocialLinks";
import { useCMS } from "@/lib/cms";
import { Section } from "./motion";

const RATE_KEY = "ykm_contact_last_sent";
const RATE_MS = 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string; // honeypot: hidden from humans, bots fill it in
}
type Errors = Partial<Record<keyof FormState, string>>;

export function validateContact(v: FormState): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Please enter your name (at least 2 characters).";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.subject.trim().length < 3) e.subject = "Subject should be at least 3 characters.";
  if (v.message.trim().length < 10) e.message = "Message should be at least 10 characters.";
  if (v.message.length > 3000) e.message = "Message is too long (max 3000 characters).";
  return e;
}

async function sendViaWeb3Forms(key: string, v: FormState): Promise<boolean> {
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      access_key: key,
      subject: `[Portfolio] ${v.subject}`,
      from_name: v.name,
      email: v.email,
      replyto: v.email,
      message: v.message,
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { success?: boolean };
  return res.ok && json.success === true;
}

export function Contact({ content }: { content: SiteContent }) {
  const { profile, socials, integrations, sections } = content;
  const cfg = sections.find((s) => s.id === "contact");
  const { addMessage } = useCMS();
  const toast = useToast();
  const [form, setForm] = useState<FormState>({ name: "", email: "", subject: "", message: "", website: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formOpenedAt] = useState(() => Date.now());
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const copyEmail = async () => {
    if (!profile.email) return toast.info("Email address has not been added yet.");
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      toast.success("Email address copied to clipboard.");
    } catch {
      toast.error("Could not copy automatically. Please copy the address manually.");
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    // Spam protection: honeypot filled, or submitted suspiciously fast.
    if (form.website) {
      setSent(true);
      return;
    }
    if (Date.now() - formOpenedAt < 2500) {
      toast.error("Please take a moment before sending your message.");
      return;
    }
    const last = Number(localStorage.getItem(RATE_KEY) || 0);
    if (Date.now() - last < RATE_MS) {
      toast.error("You have just sent a message. Please wait a minute before sending another.");
      return;
    }
    const errs = validateContact(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please correct the highlighted fields.");
      return;
    }

    setSending(true);
    let delivered = false;
    try {
      if (integrations.web3formsKey) {
        delivered = await sendViaWeb3Forms(integrations.web3formsKey, form);
        if (!delivered) throw new Error("Email service rejected the message.");
      }
      await addMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        delivered,
      });
      localStorage.setItem(RATE_KEY, String(Date.now()));
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "", website: "" });
      toast.success(delivered ? "Thank you! Your message has been sent." : "Message saved in this browser's inbox.");
    } catch (err) {
      toast.error(err instanceof Error ? `Message not sent. ${err.message} Please try again or email directly.` : "Message not sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const infoItems = [
    profile.email && { icon: Mail, label: "Email", value: profile.email, href: `mailto:${profile.email}` },
    profile.location && { icon: MapPin, label: "Location", value: profile.location, href: undefined },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  const inputErr = (k: keyof FormState) => !!errors[k];

  return (
    <Section id="contact" eyebrow="Contact" title={cfg?.heading || "Let's Connect"} description={cfg?.description}>
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          {infoItems.map((item) => (
            <Card key={item.label} interactive className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                <item.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{item.label}</p>
                {item.href ? (
                  <a href={item.href} target={item.href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer" className="block truncate text-sm font-medium text-[var(--fg)] hover:text-[var(--accent)]">
                    {item.value}
                  </a>
                ) : (
                  <p className="truncate text-sm font-medium text-[var(--fg)]">{item.value}</p>
                )}
              </div>
              {item.label === "Email" && (
                <button onClick={copyEmail} aria-label="Copy email address" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]">
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              )}
            </Card>
          ))}
          <SocialLinks socials={socials} variant="contact" />
          <p className="flex items-center gap-2 text-xs text-[var(--muted)]"><ShieldCheck className="h-4 w-4 text-[var(--accent)]" />{integrations.web3formsKey ? "Messages are sent by email." : "This browser-only portfolio stores messages on this device."}</p>
        </div>

        <Card className="p-6 sm:p-8">
          {sent ? (
            <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500"><Check className="h-7 w-7" /></span>
              <h3 className="text-xl font-semibold text-[var(--fg)]">{integrations.web3formsKey ? "Message sent" : "Message saved locally"}</h3>
              <p className="max-w-sm text-sm text-[var(--muted)]">{integrations.web3formsKey ? "Thanks for reaching out. I will get back to you as soon as I can." : "Your message is in the inbox on this device. For a direct conversation, use a social link."}</p>
              <Button variant="secondary" onClick={() => setSent(false)}>Send another message</Button>
            </div>
          ) : (
            <form ref={formRef} onSubmit={submit} noValidate className="space-y-5" aria-label="Contact form">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" htmlFor="c-name" error={errors.name}>
                  <Input id="c-name" autoComplete="name" value={form.name} onChange={set("name")} error={inputErr("name")} placeholder="Your name" maxLength={120} />
                </Field>
                <Field label="Email" htmlFor="c-email" error={errors.email}>
                  <Input id="c-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={inputErr("email")} placeholder="you@example.com" maxLength={200} />
                </Field>
              </div>
              <Field label="Subject" htmlFor="c-subject" error={errors.subject}>
                <Input id="c-subject" value={form.subject} onChange={set("subject")} error={inputErr("subject")} placeholder="What would you like to discuss?" maxLength={160} />
              </Field>
              <Field label="Message" htmlFor="c-message" error={errors.message} hint={`${form.message.length}/3000`}>
                <Textarea id="c-message" value={form.message} onChange={set("message")} error={inputErr("message")} rows={6} placeholder="Write your message here…" maxLength={3000} />
              </Field>
              {/* Honeypot field: hidden from people and screen readers */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
                </label>
              </div>
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--muted)]">
                  {integrations.web3formsKey ? "Your message is emailed to me directly." : "Local inbox only. No email will be sent."}
                </p>
                <Button type="submit" loading={sending} icon={<Send className="h-4 w-4" />} className="w-full sm:w-auto">
                  {sending ? "Sending…" : "Send message"}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </Section>
  );
}
