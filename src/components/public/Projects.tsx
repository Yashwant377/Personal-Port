import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ExternalLink, FolderKanban, ListFilter, Pause, Play } from "lucide-react";
import { PROJECT_CATEGORIES, type Project, type ProjectCategory, type SiteContent, type Skill } from "@/types";
import { Button, ButtonLink, Modal } from "@/components/ui";
import { GithubIcon } from "@/components/ui/BrandIcons";
import { isWebUrl } from "@/lib/social";
import { Section, useMotionSettings } from "./motion";
import { ProjectFlow, TechnologyList } from "./ProjectFlow";
import { GitHubSection } from "./GitHub";

const INITIAL_COUNT = 6;
const statusLabels = { completed: "Completed", "in-progress": "In progress", planned: "Planned" };
type Category = ProjectCategory | "all";
type ProjectProps = { project: Project; skills: Skill[]; playing: boolean };

function Status({ status }: Pick<Project, "status">) {
  return <span className="project-status" data-status={status}>{statusLabels[status]}</span>;
}

function isAnimated(project: Project) {
  if (project.thumbnail) return project.thumbnail.startsWith("data:image/gif");
  return (project.workflow?.length || project.technologies.length) > 1;
}

function Playback({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  const label = playing ? "Pause project animations" : "Play project animations";
  return (
    <button type="button" aria-label={label} title={label} className="project-playback" onClick={onToggle}>
      {playing ? <Pause size={16} /> : <Play size={16} />}
    </button>
  );
}

// Browsers don't expose a pause method for a GIF. Paint its poster frame instead.
function ProjectImage({ src, alt, playing }: { src: string; alt: string; playing: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = !playing && src.startsWith("data:image/gif");
  useEffect(() => {
    if (!still) return;
    const image = new Image();
    image.onload = () => {
      const frame = canvas.current;
      if (!frame) return;
      const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
      frame.width = Math.round(image.width * scale);
      frame.height = Math.round(image.height * scale);
      frame.getContext("2d")?.drawImage(image, 0, 0, frame.width, frame.height);
    };
    image.src = src;
    return () => { image.onload = null; };
  }, [src, still]);
  return still ? <canvas ref={canvas} role="img" aria-label={alt} /> : <img src={src} loading="lazy" alt={alt} />;
}

function ProjectPreview({ project, skills, playing }: ProjectProps) {
  if (project.thumbnail) {
    return (
      <div className="project-media">
        <ProjectImage src={project.thumbnail} alt={`${project.title} preview`} playing={playing} />
      </div>
    );
  }
  const steps = project.workflow?.length
    ? project.workflow
    : project.technologies.map((technology) => ({ technology, label: technology }));
  return steps.length
    ? <ProjectFlow steps={steps} skills={skills} playing={playing} />
    : <div className="project-media"><FolderKanban size={44} aria-hidden /></div>;
}

function ProjectCard({ project, skills, playing, onOpen }: ProjectProps & { onOpen: () => void }) {
  const { enabled } = useMotionSettings();
  return (
    <motion.article className="project-card" layout={enabled ? "position" : false}
      initial={enabled ? { opacity: 0, y: 14 } : false} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} transition={{ duration: .35, ease: "easeOut" }}>
      <ProjectPreview project={project} skills={skills} playing={playing} />
      <div className="project-copy">
        <div className="project-heading">
          <h3>
            <button type="button" className="project-open" aria-haspopup="dialog" aria-label={`Open details for ${project.title}`} onClick={onOpen}>
              {project.title}
            </button>
          </h3>
          <Status status={project.status} />
        </div>
        <p>{project.summary}</p>
        <div className="project-foot">
          <TechnologyList names={project.technologies} skills={skills} />
          {isWebUrl(project.demo) && (
            <a href={project.demo} className="work-link relative z-10" target="_blank" rel="noopener noreferrer" aria-label={`${project.title} live demo`}>
              Live demo <ExternalLink size={15} />
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function ProjectDetail({ project, skills, playing, onClose, onToggle }: ProjectProps & { onClose: () => void; onToggle: () => void }) {
  const planned = project.status === "planned";
  const { enabled } = useMotionSettings();
  const hasMotion = isAnimated(project) || project.screenshots.some((src) => src.startsWith("data:image/gif"));
  return (
    <Modal open onClose={onClose} title={project.title} size="xl" footer={
      <>
        {isWebUrl(project.github) && <ButtonLink variant="secondary" href={project.github} icon={<GithubIcon className="size-4" />}>View on GitHub</ButtonLink>}
        {isWebUrl(project.demo) && <ButtonLink href={project.demo} icon={<ExternalLink size={16} />}>Live demo</ButtonLink>}
        <Button variant="ghost" onClick={onClose}>Close</Button>
      </>
    }>
      <div className="work-style project-detail space-y-6">
        <div className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--line)]">
          <ProjectPreview project={project} skills={skills} playing={playing} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
          <Status status={project.status} />{project.category}
          {enabled && hasMotion && <Playback playing={playing} onToggle={onToggle} />}
        </div>
        <p>{project.description || project.summary}</p>
        {project.technologies.length > 0 && (
          <div>
            <h4>Technology stack</h4>
            <TechnologyList names={project.technologies} skills={skills} />
          </div>
        )}
        {project.features.length > 0 && (
          <div>
            <h4>{planned ? "Planned features" : "Key features"}</h4>
            <ul className="list-disc space-y-1 pl-5 marker:text-[var(--accent)]">
              {project.features.map((feature, i) => <li key={i}>{feature}</li>)}
            </ul>
          </div>
        )}
        {project.architecture && (
          <div>
            <h4>{planned ? "Proposed architecture" : "Architecture overview"}</h4>
            <p>{project.architecture}</p>
          </div>
        )}
        {project.learned && <div><h4>{planned ? "Learning goals" : "What I learned"}</h4><p>{project.learned}</p></div>}
        {project.screenshots.length > 0 && (
          <div className="project-screens grid gap-3 sm:grid-cols-2">
            {project.screenshots.map((src, i) => <ProjectImage key={i} src={src} alt={`${project.title} screenshot ${i + 1}`} playing={playing} />)}
          </div>
        )}
      </div>
    </Modal>
  );
}

export function Projects({ content }: { content: SiteContent }) {
  const cfg = content.sections.find((s) => s.id === "projects");
  const [category, setCategory] = useState<Category>("all");
  const [selectedId, setSelectedId] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const { enabled } = useMotionSettings();
  const playing = enabled && !paused;

  const projects = content.projects.filter((p) => p.visible).sort((a, b) => Number(b.featured) - Number(a.featured));
  const categories = PROJECT_CATEGORIES.filter((key) => projects.some((p) => p.category === key));
  const current = category !== "all" && categories.includes(category) ? category : "all";
  const matching = current === "all" ? projects : projects.filter((p) => p.category === current);
  const visible = current === "all" && !expanded ? matching.slice(0, INITIAL_COUNT) : matching;
  const selected = projects.find((p) => p.id === selectedId);
  const togglePlayback = () => setPaused((value) => !value);
  const options = ["all", ...categories] as const;

  return (
    <Section id="projects" className="work-style" title={cfg?.heading || "Projects"} description={cfg?.description}>
      <div className="project-controls">
        <div className="hidden flex-wrap gap-2 sm:flex" role="group" aria-label="Filter projects by category">
          {options.map((c) => (
            <button type="button" key={c} className="project-filter" aria-pressed={current === c} onClick={() => setCategory(c)}>
              {c === "all" ? "All projects" : c}
            </button>
          ))}
        </div>
        <label className="relative flex min-w-0 flex-1 items-center sm:hidden">
          <ListFilter className="pointer-events-none absolute left-4 text-[var(--accent)]" size={18} />
          <select aria-label="Project category" value={current} onChange={(e) => setCategory(e.target.value as Category)}
            className="w-full appearance-none rounded-xl border border-[var(--line)] bg-[var(--surface)] px-11 py-3 text-base">
            {options.map((c) => <option key={c} value={c}>{c === "all" ? "All projects" : c}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 text-[var(--muted)]" size={18} />
        </label>
        {enabled && visible.some(isAnimated) && <Playback playing={playing} onToggle={togglePlayback} />}
      </div>
      {!visible.length ? <p className="text-[var(--muted)]">No projects to display yet.</p> : (
        <div className="project-grid">
          {visible.map((project) => (
            <ProjectCard key={project.id} project={project} skills={content.skills} playing={playing && !selected} onOpen={() => setSelectedId(project.id)} />
          ))}
        </div>
      )}
      {visible.length < matching.length && (
        <div className="mt-6 text-center">
          <Button variant="secondary" icon={<ChevronDown size={16} />} onClick={() => setExpanded(true)}>Show all {matching.length} projects</Button>
        </div>
      )}
      {selected && <ProjectDetail project={selected} skills={content.skills} playing={playing} onToggle={togglePlayback} onClose={() => setSelectedId("")} />}
      {content.integrations.githubUsername && (
        <div className="mt-20">
          <GitHubSection key={content.integrations.githubUsername} username={content.integrations.githubUsername} />
        </div>
      )}
    </Section>
  );
}