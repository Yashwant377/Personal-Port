import {
  ArrowRightLeft, Award, Braces, Cable, CodeXml, Globe2, Link2, Network, Route,
  Router, Server, ShieldCheck, type LucideIcon,
} from "lucide-react";
import { SOCIAL_PLATFORMS, type Certification, type Skill } from "@/types";
import { cn } from "@/utils/cn";

const has = (values: object, key: string) => Object.prototype.hasOwnProperty.call(values, key);

const technologies: Record<string, string> = {
  amazonwebservicesaws: "aws", amazonwebservices: "aws", aws: "aws",
  microsoftazure: "azure", azure: "azure", azureappservice: "azure", googlecloudplatformgcp: "gcp",
  gcp: "gcp", googlecloud: "gcp", googlecloudplatform: "gcp",
  oraclecloudinfrastructureoci: "oracle", oraclecloudinfrastructure: "oracle", oci: "oracle", oracle: "oracle",
  docker: "docker", kubernetes: "kubernetes", k8s: "kubernetes", jenkins: "jenkins",
  githubactions: "github-actions", terraform: "terraform", ansible: "ansible", maven: "maven",
  apachemaven: "maven", sonarqube: "sonarqube", ccnaconcepts: "cisco", ccna: "cisco",
  linux: "linux", redhat: "redhat", rhel: "redhat", windows: "windows", kalilinux: "kali",
  python: "python", "c++": "cpp", javascript: "javascript", bash: "bash", yaml: "yaml",
  css: "css", css3: "css", html: "html", html5: "html", react: "react", reactjs: "react",
  nextjs: "nextjs", nodejs: "nodejs", expressjs: "express", mongodb: "mongodb",
  postgresql: "postgresql", postgres: "postgresql", github: "github", git: "git",
  flask: "flask", cisco: "cisco", wireshark: "wireshark", express: "express",
};

// Protocols and concepts don't have official product logos.
const concepts: Record<string, [LucideIcon, string]> = {
  vlan: [Network, "#48baf1"], routingswitching: [Router, "#7e92ff"],
  ospf: [Route, "#ac80fc"], nat: [ArrowRightLeft, "#23b9aa"],
  dhcp: [Server, "#6090fc"], dns: [Globe2, "#1ca9d7"], tcpip: [Cable, "#49b4f8"],
  networksecurity: [ShieldCheck, "#35c097"], restapis: [Braces, "#ed9558"],
};

function BrandMark({ name, className }: { name: string; className?: string }) {
  return (
    <img src={`logos/${name}.svg`} loading="lazy" alt="" aria-hidden="true" data-brand={name}
      className={cn("brand-mark size-8 shrink-0 object-contain", className)} />
  );
}

export function SkillMark({ skill, className }: { skill: Pick<Skill, "name" | "icon">; className?: string }) {
  const slug = skill.name.toLowerCase().replace(/[^a-z0-9+]/g, "");
  if (skill.icon) return <img src={skill.icon} alt="" loading="lazy" className={cn("size-8 shrink-0 object-contain", className)} />;
  if (has(technologies, slug)) return <BrandMark name={technologies[slug]} className={className} />;
  const [Icon, color] = has(concepts, slug) ? concepts[slug] : [CodeXml, "var(--primary)"];
  return <Icon aria-hidden className={cn("size-8 shrink-0", className)} color={color} strokeWidth={1.75} />;
}

export function SocialMark({ platform, className }: { platform: string; className?: string }) {
  const name = platform === "twitter" ? "x" : platform;
  if (name === "website" || name === "other" || !has(SOCIAL_PLATFORMS, name)) {
    return <Link2 aria-hidden className={cn("size-5", className)} />;
  }
  return <BrandMark name={name} className={cn("size-5", className)} />;
}

export function CredentialMark({ cert, className }: { cert: Certification; className?: string }) {
  const size = cn("size-16 object-contain", className);
  if (cert.badge && !cert.badge.startsWith("data:application/pdf")) {
    return <img src={cert.badge} alt="" className={size} loading="lazy" />;
  }
  if (cert.id === "cert-aws-ccp" && cert.name === "AWS Certified Cloud Practitioner") {
    return <img src="certifications/aws-practitioner.webp" className={size} loading="lazy" alt="AWS Certified Cloud Practitioner badge" />;
  }
  if (/oracle/i.test(cert.issuer)) return <BrandMark name="oracle" className={size} />;
  if (/cisco/i.test(cert.issuer)) return <BrandMark name="cisco" className={size} />;
  if (/amazon web services|aws/i.test(cert.issuer)) return <BrandMark name="aws" className={size} />;
  return <Award className={cn(size, "text-[var(--primary)]")} aria-hidden />;
}