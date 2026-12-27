import { useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import type { Social } from "@/types";
import { SocialMark } from "@/components/ui/Marks";
import { Modal } from "@/components/ui";
import { publicSocials } from "@/lib/social";

interface Props {
  socials: Social[];
  email?: string;
  variant?: "hero" | "contact" | "footer";
}

export function SocialLinks({ socials, email, variant = "footer" }: Props) {
  const [showAll, setShowAll] = useState(false);
  const active = publicSocials(socials);
  const links = email ? [...active, { id: "email", label: "Email", platform: "email", url: `mailto:${email}` }] : active;
  if (!links.length) return null;
  const max = variant === "hero" ? 5 : links.length;

  function renderLink(item: typeof links[number], expanded: boolean) {
    const mail = item.platform === "email";
    return (
      <a key={item.id} href={item.url} target={mail ? undefined : "_blank"} rel="noopener noreferrer"
        aria-label={item.label} title={item.label}
        className={expanded ? "social-link social-link-full" : "social-link social-link-compact"}>
        {mail ? <Mail aria-hidden size={20} /> : <SocialMark platform={item.platform} className={item.platform === "credly" ? "size-7" : undefined} />}
        {expanded && (
          <>
            <span className="min-w-0 flex-1 break-words">{item.label}</span>
            <ArrowUpRight aria-hidden size={15} className="shrink-0 opacity-60" />
          </>
        )}
      </a>
    );
  }

  return (
    <>
      <div className={`social-links social-${variant}`} role="group" aria-label="Social profiles">
        {links.slice(0, max).map((link) => renderLink(link, variant === "contact"))}
        {links.length > max && <button className="social-link social-link-compact text-sm" onClick={() => setShowAll(true)} aria-label="Show all social profiles">+{links.length - max}</button>}
      </div>
      {showAll && (
        <Modal open onClose={() => setShowAll(false)} title="Social profiles">
          <div className="social-links social-contact">{links.map((link) => renderLink(link, true))}</div>
        </Modal>
      )}
    </>
  );
}