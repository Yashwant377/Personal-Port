import { useRef, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import { SkillMark } from "@/components/ui/Marks";
import type { Skill, WorkflowStep } from "@/types";
import { useMotionSettings } from "./motion";
import "./work.css";

export const MAX_STEPS = 5;

function Mark({ name, skills }: { name: string; skills: Skill[] }) {
  const custom = skills.find((s) => s.visible && s.icon && s.name.toLowerCase() === name.toLowerCase());
  return <SkillMark skill={custom ?? { name, icon: "" }} className="project-mark" />;
}

export function TechnologyList({ names, skills }: { names: string[]; skills: Skill[] }) {
  if (!names.length) return null;
  return (
    <ul className="project-technologies" aria-label="Technology stack">
      {names.map((name, i) => (
        <li key={`${name}-${i}`}><Mark name={name} skills={skills} />{name}</li>
      ))}
    </ul>
  );
}

interface FlowProps {
  steps: WorkflowStep[];
  skills: Skill[];
  playing?: boolean;
}

/** The connectors share a single track, so the pulse crosses every step in order. */
export function ProjectFlow({ steps, skills, playing = true }: FlowProps) {
  const element = useRef<HTMLDivElement>(null);
  const inView = useInView(element);
  const { enabled } = useMotionSettings();
  const nodes = steps.slice(0, MAX_STEPS);
  const running = enabled && inView && playing;
  return (
    <div ref={element} className="workflow" data-running={running}>
      <div className="workflow-track" style={{ "--hops": nodes.length - 1 } as CSSProperties}>
        {nodes.length > 1 && <span className="workflow-line" aria-hidden="true" />}
        <ol aria-label="Project workflow">
          {nodes.map(({ technology, label }, index) => (
            <li key={index}>
              <span className="workflow-node" title={technology}>
                <Mark name={technology} skills={skills} />
              </span>
              <span className="workflow-caption">
                {label && label !== technology && <span className="sr-only">{technology}: </span>}
                {label || technology}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}