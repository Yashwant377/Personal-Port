import type { SiteContent, SectionId } from "@/types";
import { publicSocials } from "./social";
import { DB_VERSION } from "./db";

const FORMAT = "ykm-public-content-1";

interface Publication {
  format: typeof FORMAT;
  version?: number;
  publishedAt: string;
  content: SiteContent;
}

/** A portable, public-only copy, separate from the private CMS backup. */
export function downloadPublication(site: SiteContent, publishedAt: string) {
  const enabled = (id: SectionId) => site.sections.some((section) => section.id === id && section.visible);
  const categories = enabled("skills") ? site.skillCategories.filter((c) => c.visible) : [];
  const content: SiteContent = {
    updatedAt: site.updatedAt,
    profile: {
      ...site.profile,
      photos: enabled("hero") ? site.profile.photos : [],
      professionalIdentity: enabled("about") ? site.profile.professionalIdentity : [],
    },
    socials: enabled("contact") || enabled("hero") || site.footer.showSocials ? publicSocials(site.socials) : [],
    hero: enabled("hero") ? site.hero : {
      heading: "", description: "", backgroundImage: "", animatedWords: [],
      showResumeButton: false, showContactButton: false, showProjectsButton: false,
      resumeLabel: "", projectsLabel: "", contactLabel: "",
    },
    about: enabled("about") ? site.about : {
      paragraphs: [], images: [], philosophy: "", careerGoals: "", careerFocus: "", currentLearning: [], technicalInterests: [],
    },
    skillCategories: categories,
    skills: site.skills.filter((s) => s.visible && categories.some((c) => c.id === s.categoryId)),
    projects: enabled("projects") ? site.projects.filter((p) => p.visible) : [],
    certifications: enabled("certifications") ? site.certifications.filter((c) => c.visible) : [],
    experience: enabled("experience") ? site.experience.filter((e) => e.visible) : [],
    events: enabled("events") ? site.events.filter((e) => e.status === "published") : [],
    resume: enabled("resume") ? site.resume : {
      dataUrl: "", fileName: "", updatedAt: "", size: 0, requireUnlock: true, showDownload: false,
    },
    sections: site.sections.map((s) => s.visible ? s : { ...s, heading: "", description: "" }),
    navItems: site.navItems.filter((n) => n.visible && enabled(n.target)),
    footer: site.footer,
    animations: site.animations,
    theme: site.theme,
    seo: site.seo,
    integrations: { githubUsername: site.integrations.githubUsername, web3formsKey: "" },
  };
  const publication: Publication = { format: FORMAT, version: DB_VERSION, publishedAt, content };
  const url = URL.createObjectURL(new Blob([JSON.stringify(publication)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "portfolio.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** The optional static file is checked only on browsers that have no local edits. */
export async function hostedPublication(signal: AbortSignal): Promise<Publication | null> {
  try {
    const response = await fetch("./portfolio.json", { cache: "no-cache", signal });
    if (!response.ok) return null;
    const data = await response.json() as Publication;
    const c = data.content;
    if (data.format !== FORMAT || !data.publishedAt || !c?.profile?.name || !Array.isArray(c.profile.photos)
      || !Array.isArray(c.sections) || !Array.isArray(c.socials) || !c.resume || !c.hero || !c.theme) return null;
    return data;
  } catch {
    // An offline reload can still use the last copy in IndexedDB.
    return null;
  }
}