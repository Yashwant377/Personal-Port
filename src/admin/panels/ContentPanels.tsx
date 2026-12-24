// Content panels: profile, hero, about, skills, certifications, projects, experience, social links, SEO.
import { Image as ImageIcon } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { CredentialMark, SkillMark, SocialMark } from "@/components/ui/Marks";
import { publicSocials } from "@/lib/social";
import { useCMS } from "@/lib/cms";
import { EXPERIENCE_TYPES, PROJECT_CATEGORIES, SOCIAL_PLATFORMS, type About, type Certification, type Experience, type Hero, type Profile, type Project, type Seo, type Skill, type SkillCategory, type Social } from "@/types";
import { CollectionEditor, DataForm, FieldDef, PanelHeader, StatusBadge } from "../shared";
import { ProfilePhotos } from "../ProfilePhotos";

const toOptions = (arr: readonly string[]) => arr.map((v) => ({ value: v, label: v }));

export function ProfilePanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Profile>[] = [
    { key: "name", label: "Full name", type: "text", required: true, maxLength: 120 },
    { key: "headline", label: "Professional headline", type: "text", required: true, full: true, maxLength: 200 },
    { key: "professionalIdentity", label: "Professional identity", type: "lines", full: true, hint: "One item per line. Shown under About Me." },
    { key: "introduction", label: "Introduction", type: "textarea", full: true, maxLength: 1200 },
    { key: "location", label: "Location", type: "text", maxLength: 160 },
    { key: "email", label: "Public email address", type: "email", hint: "Used for the email link and contact details. Leave blank to hide it." },
    { key: "education", label: "Education", type: "text", maxLength: 200 },
    { key: "college", label: "College", type: "text", maxLength: 200 },
    { key: "logoText", label: "Logo text (initials)", type: "text", maxLength: 4, hint: "Shown in the navbar when no logo image is set." },
    { key: "logoImage", label: "Logo image", type: "image", full: true, accept: "image" },
  ];
  return (
    <>
      <PanelHeader title="Profile Management" description="Name, headline, introduction, contact location and logo shown across the website." />
      <ProfilePhotos />
      <Card className="p-6">
        <DataForm<Profile>
          initial={draft.profile}
          fields={fields}
          submitLabel="Save profile"
          onSubmit={(p) => update("Updated profile details", (d) => { d.profile = { ...p, photos: d.profile.photos }; })}
        />
      </Card>
    </>
  );
}

export function HeroPanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Hero>[] = [
    { key: "heading", label: "Greeting above your name", type: "text", full: true, maxLength: 160 },
    { key: "description", label: "Description", type: "textarea", required: true, full: true, maxLength: 800 },
    { key: "animatedWords", label: "Animated text (one per line)", type: "lines", full: true, hint: "These phrases rotate under the heading." },
    { key: "backgroundImage", label: "Background image (optional)", type: "image", full: true, accept: "image" },
    { key: "showContactButton", label: "Show 'Contact Me' button", type: "bool" },
    { key: "contactLabel", label: "Contact button label", type: "text", maxLength: 40 },
    { key: "showProjectsButton", label: "Show 'Explore Projects' button", type: "bool" },
    { key: "projectsLabel", label: "Projects button label", type: "text", maxLength: 40 },
    { key: "showResumeButton", label: "Add a resume button below the intro", type: "bool", hint: "The header already links to your resume. All links open the same preview." },
    { key: "resumeLabel", label: "Resume button label", type: "text", maxLength: 40 },
  ];
  return (
    <>
      <PanelHeader title="Hero Section" description="The first screen visitors see: heading, animated text, buttons and background." />
      <Card className="p-6">
        <DataForm<Hero>
          initial={draft.hero}
          fields={fields}
          submitLabel="Save hero section"
          onSubmit={(h) => update("Updated hero section", (d) => { d.hero = h; })}
        />
      </Card>
      <div className="mt-6"><ProfilePhotos /></div>
    </>
  );
}

export function AboutPanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<About>[] = [
    { key: "paragraphs", label: "Biography (one paragraph per line)", type: "lines", full: true },
    { key: "philosophy", label: "Learning philosophy", type: "textarea", full: true, maxLength: 400 },
    { key: "careerGoals", label: "Career goals", type: "textarea", full: true, maxLength: 400 },
    { key: "careerFocus", label: "Career focus", type: "text", maxLength: 200 },
    { key: "currentLearning", label: "Current learning (one per line)", type: "lines" },
    { key: "technicalInterests", label: "Technical interests (comma separated)", type: "tags" },
    { key: "images", label: "Supporting images", type: "images", full: true },
  ];
  return (
    <>
      <PanelHeader title="About Me" description="Biography, learning philosophy, career goals and supporting images." />
      <Card className="p-6">
        <DataForm<About>
          initial={draft.about}
          fields={fields}
          submitLabel="Save about section"
          onSubmit={(a) => update("Updated About Me section", (d) => { d.about = a; })}
        />
      </Card>
    </>
  );
}

export function SkillsPanel() {
  const { draft, update } = useCMS();
  const categories = draft.skillCategories;
  const catFields: FieldDef<SkillCategory>[] = [
    { key: "name", label: "Category name", type: "text", required: true },
    { key: "description", label: "Description", type: "textarea", full: true, maxLength: 240 },
  ];
  const skillFields: FieldDef<Skill>[] = [
    { key: "name", label: "Technology name", type: "text", required: true, maxLength: 80 },
    { key: "categoryId", label: "Category", type: "select", required: true, options: categories.map((c) => ({ value: c.id, label: c.name })) },
    { key: "icon", label: "Custom technology icon (optional)", type: "image", full: true, accept: "image", hint: "Leave blank for the built-in logo or networking symbol. Upload a square image to override it." },
    { key: "url", label: "Reference link (optional)", type: "url", full: true },
  ];
  return (
    <>
      <PanelHeader title="Skills Management" description="Create skill categories, then add, edit, hide and reorder technologies within them." />
      <div className="space-y-6">
        <CollectionEditor<SkillCategory>
          title="Skill categories"
          description="Groups shown on the Skills section."
          items={draft.skillCategories}
          fields={catFields}
          itemLabel="Category"
          titleKey="name"
          subtitleKey="description"
          createItem={() => ({ id: `cat-${Date.now().toString(36)}`, visible: true, name: "", description: "" })}
          onChange={(items, label) => update(label, (d) => { d.skillCategories = items; })}
        />
        <CollectionEditor<Skill>
          title="Technologies"
          description="Individual skills. Hidden items stay in the admin but not on the website."
          items={draft.skills}
          fields={skillFields}
          itemLabel="Skill"
          titleKey="name"
          mark={(s) => <SkillMark skill={s} />}
          createItem={() => ({ id: `skill-${Date.now().toString(36)}`, visible: true, name: "", categoryId: categories[0]?.id ?? "", icon: "", url: "" })}
          badges={(s) => <Badge tone="muted">{categories.find((c) => c.id === s.categoryId)?.name ?? "Uncategorised"}</Badge>}
          onChange={(items, label) => update(label, (d) => { d.skills = items; })}
        />
      </div>
    </>
  );
}

export function CertificationsPanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Certification>[] = [
    { key: "name", label: "Certification name", type: "text", required: true, full: true, maxLength: 200 },
    { key: "issuer", label: "Issuing organisation", type: "text", required: true, maxLength: 120 },
    { key: "status", label: "Status", type: "select", required: true, options: [{ value: "completed", label: "Completed" }, { value: "in-progress", label: "In progress" }] },
    { key: "issueDate", label: "Issue date", type: "text", placeholder: "e.g. March 2025", hint: "Leave blank if you do not want to show a date." },
    { key: "credentialId", label: "Credential ID", type: "text", maxLength: 120 },
    { key: "verifyUrl", label: "Verification link", type: "url", full: true, placeholder: "https://…" },
    { key: "technologies", label: "Technologies (comma separated)", type: "tags", full: true },
    { key: "description", label: "Short description", type: "textarea", full: true, maxLength: 400 },
    { key: "badge", label: "Certification badge / certificate image", type: "image", full: true, accept: "image+pdf", hint: "Optional. Images are compressed automatically." },
  ];
  return (
    <>
      <PanelHeader title="Certifications" description="Completed certifications and those in progress. Only add credentials you hold or are working on." />
      <CollectionEditor<Certification>
        title="All certifications"
        items={draft.certifications}
        fields={fields}
        itemLabel="Certification"
        titleKey="name"
        subtitleKey="issuer"
        mark={(c) => <CredentialMark cert={c} className="size-11" />}
        createItem={() => ({ id: `cert-${Date.now().toString(36)}`, visible: true, name: "", issuer: "", issueDate: "", credentialId: "", verifyUrl: "", status: "completed", technologies: [], badge: "", description: "" })}
        badges={(c) => <StatusBadge status={c.status} />}
        onChange={(items, label) => update(label, (d) => { d.certifications = items; })}
      />
    </>
  );
}

export function ProjectsPanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Project>[] = [
    { key: "title", label: "Project name", type: "text", required: true, full: true, maxLength: 160 },
    { key: "category", label: "Category", type: "select", required: true, options: toOptions(PROJECT_CATEGORIES) },
    { key: "status", label: "Status", type: "select", required: true, options: [{ value: "completed", label: "Completed" }, { value: "in-progress", label: "In progress" }, { value: "planned", label: "Planned concept" }] },
    { key: "summary", label: "Short summary", type: "textarea", required: true, full: true, maxLength: 300 },
    { key: "description", label: "Detailed description", type: "textarea", full: true, maxLength: 2000 },
    { key: "technologies", label: "Technology stack (comma separated)", type: "tags", full: true },
    { key: "workflow", label: "Animated workflow", type: "workflow", full: true, hint: "Choose a logo and add a short caption per step. With no steps, the card uses your technology stack." },
    { key: "features", label: "Key features (one per line)", type: "lines", full: true },
    { key: "architecture", label: "Architecture overview", type: "textarea", full: true, maxLength: 2000 },
    { key: "learned", label: "What I learned", type: "textarea", full: true, maxLength: 2000 },
    { key: "github", label: "GitHub repository URL", type: "url", placeholder: "https://github.com/…", hint: "Only add a real repository link." },
    { key: "demo", label: "Live demo URL", type: "url", placeholder: "https://…" },
    { key: "thumbnail", label: "Thumbnail or animated GIF", type: "image", full: true, accept: "image", hint: "An uploaded image replaces the workflow on the card. Remove it to use the diagram again." },
    { key: "screenshots", label: "Screenshots", type: "images", full: true },
    { key: "featured", label: "Feature on the website", type: "bool" },
  ];
  return (
    <>
      <PanelHeader title="Projects" description="Featured projects appear first. Edit a project to change its animated workflow, technologies or repository and demo links." />
      <CollectionEditor<Project>
        title="All projects"
        items={draft.projects}
        fields={fields}
        itemLabel="Project"
        titleKey="title"
        subtitleKey="category"
        mark={(project) => project.thumbnail
          ? <img src={project.thumbnail} alt="" className="size-11 rounded-lg object-cover" />
          : <SkillMark skill={{ name: project.technologies[0] || project.workflow[0]?.technology || "", icon: "" }} />}
        createItem={() => ({ id: `project-${Date.now().toString(36)}`, visible: true, title: "", category: "Cloud Computing", status: "planned", summary: "", description: "", technologies: [], workflow: [], features: [], architecture: "", learned: "", github: "", demo: "", thumbnail: "", screenshots: [], featured: false })}
        badges={(p) => (<><StatusBadge status={p.status} />{p.featured && <Badge>Featured</Badge>}</>)}
        onChange={(items, label) => update(label, (d) => { d.projects = items; })}
      />
    </>
  );
}

export function ExperiencePanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Experience>[] = [
    { key: "type", label: "Type", type: "select", required: true, options: EXPERIENCE_TYPES.map((t) => ({ value: t.value, label: t.label })) },
    { key: "title", label: "Title / role / qualification", type: "text", required: true, full: true, maxLength: 200 },
    { key: "organization", label: "Organisation / institution", type: "text", maxLength: 200 },
    { key: "location", label: "Location", type: "text", maxLength: 120 },
    { key: "period", label: "Period", type: "text", placeholder: "e.g. Jun 2024 – Aug 2024", maxLength: 80 },
    { key: "description", label: "Description", type: "textarea", full: true, maxLength: 1000 },
    { key: "url", label: "GitHub or reference URL", type: "url", full: true, placeholder: "https://github.com/", hint: "Leave blank to hide the link." },
    { key: "document", label: "Supporting document (optional)", type: "image", full: true, accept: "image+pdf" },
    { key: "documentName", label: "Document name", type: "text", maxLength: 120 },
  ];
  return (
    <>
      <PanelHeader title="Experience & Education" description="Entries are grouped by type. Use the arrows to order them, and add an optional GitHub or reference link to each entry." />
      <CollectionEditor<Experience>
        title="Timeline entries"
        items={draft.experience}
        fields={fields}
        itemLabel="Entry"
        titleKey="title"
        subtitleKey="organization"
        createItem={() => ({ id: `exp-${Date.now().toString(36)}`, visible: true, type: "education", title: "", organization: "", location: "", period: "", description: "", url: "", document: "", documentName: "" })}
        badges={(e) => <Badge tone="muted">{EXPERIENCE_TYPES.find((t) => t.value === e.type)?.label ?? e.type}</Badge>}
        onChange={(items, label) => update(label, (d) => { d.experience = items; })}
      />
    </>
  );
}

export function SocialPanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Social>[] = [
    { key: "platform", label: "Platform", type: "select", required: true, options: Object.entries(SOCIAL_PLATFORMS).map(([value, label]) => ({ value, label })) },
    { key: "label", label: "Display label", type: "text", required: true, maxLength: 60 },
    { key: "url", label: "Profile URL", type: "url", required: true, full: true, placeholder: "https://…" },
  ];
  return (
    <>
      <PanelHeader title="Social Links" description="Edit a platform to add your full profile URL. Only visible links with a valid URL appear in the hero, contact section and footer." />
      <CollectionEditor<Social>
        title="Social profiles"
        description={`${publicSocials(draft.socials).length} active links. Use the arrows to change their order.`}
        items={draft.socials}
        fields={fields}
        itemLabel="Social link"
        titleKey="label"
        subtitleKey="url"
        emptySubtitle="Add profile URL"
        createItem={() => ({ id: `social-${Date.now().toString(36)}`, visible: true, platform: "other", label: "", url: "" })}
        mark={(s) => <SocialMark platform={s.platform} className="size-7" />}
        badges={(s) => !s.visible ? <Badge tone="muted">Hidden</Badge> : null}
        onChange={(items, label) => update(label, (d) => { d.socials = items; })}
      />
    </>
  );
}

export function SeoPanel() {
  const { draft, update } = useCMS();
  const fields: FieldDef<Seo>[] = [
    { key: "title", label: "Page title", type: "text", required: true, full: true, maxLength: 120 },
    { key: "description", label: "Meta description", type: "textarea", required: true, full: true, maxLength: 300, hint: "Recommended 120–160 characters." },
    { key: "keywords", label: "Keywords (comma separated)", type: "text", full: true, maxLength: 400 },
    { key: "siteUrl", label: "Canonical site URL", type: "url", placeholder: "https://your-domain.com", hint: "Used for canonical, Open Graph and schema URLs." },
    { key: "ogImage", label: "Social share image (Open Graph)", type: "image", full: true, accept: "image", hint: "Recommended 1200×630." },
    { key: "twitterHandle", label: "Twitter / X handle", type: "text", placeholder: "@handle", maxLength: 40 },
    { key: "indexable", label: "Allow search engines to index this site", type: "bool" },
  ];
  return (
    <>
      <PanelHeader title="SEO Settings" description="Metadata for search engines and link previews. Updates the page title, meta tags, Open Graph, Twitter cards and JSON-LD schema." />
      <Card className="p-6">
        <DataForm<Seo>
          initial={draft.seo}
          fields={fields}
          submitLabel="Save SEO settings"
          onSubmit={(s) => update("Updated SEO settings", (d) => { d.seo = s; })}
        />
      </Card>
      <p className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]"><ImageIcon className="h-3.5 w-3.5" /> Tip: the social share image should be a real image of your choosing, uploaded here.</p>
    </>
  );
}
