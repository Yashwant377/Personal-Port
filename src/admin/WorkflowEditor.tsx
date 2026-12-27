import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { MAX_STEPS, ProjectFlow } from "@/components/public/ProjectFlow";
import { Button, Input, Select } from "@/components/ui";
import { useCMS } from "@/lib/cms";
import type { WorkflowStep } from "@/types";

interface Props {
  id: string;
  steps: WorkflowStep[];
  onChange: (steps: WorkflowStep[]) => void;
}

const extraMarks = ["AWS", "Azure", "Google Cloud", "Oracle", "Git", "GitHub", "Flask", "Cisco", "Wireshark"];

export function WorkflowEditor({ id, steps, onChange }: Props) {
  const { draft } = useCMS();
  const options = [...new Set([
    ...extraMarks, ...draft.skills.map((s) => s.name), ...steps.map((s) => s.technology),
  ])].sort();

  const edit = (at: number, patch: Partial<WorkflowStep>) => {
    onChange(steps.map((step, index) => index === at ? { ...step, ...patch } : step));
  };
  const move = (from: number, to: number) => {
    const next = steps.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {steps.length > 0 && (
        <div className="work-style overflow-hidden rounded-xl border border-[var(--line)]">
          <ProjectFlow steps={steps} skills={draft.skills} playing={draft.animations.enabled} />
        </div>
      )}
      <ol className="space-y-2">
        {steps.map((step, i) => (
          <li key={i} className="grid grid-cols-1 items-center gap-2 rounded-xl border border-[var(--line)] p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:border-none sm:p-0">
            <Select id={i === 0 ? id : undefined} aria-label={`Technology for step ${i + 1}`} value={step.technology}
              onChange={(e) => edit(i, { technology: e.target.value })}>
              {options.map((name) => <option key={name} value={name}>{name}</option>)}
            </Select>
            <Input aria-label={`Caption for step ${i + 1}`} maxLength={30} placeholder={step.technology} value={step.label}
              onChange={(e) => edit(i, { label: e.target.value })} />
            <div className="flex justify-end text-[var(--muted)] [&>button]:grid [&>button]:size-9 [&>button]:place-items-center [&>button]:rounded-md [&>button:disabled]:opacity-30 [&>button:enabled:hover]:bg-[var(--surface)]">
              <button type="button" aria-label={`Move step ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={16} /></button>
              <button type="button" aria-label={`Move step ${i + 1} later`} disabled={i === steps.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={16} /></button>
              <button type="button" aria-label={`Remove step ${i + 1}`} className="hover:text-red-400" onClick={() => onChange(steps.filter((_, index) => index !== i))}><X size={17} /></button>
            </div>
          </li>
        ))}
      </ol>
      <Button size="sm" variant="secondary" icon={<Plus size={15} />} disabled={steps.length >= MAX_STEPS}
        onClick={() => onChange([...steps, { technology: "Git", label: "" }])}>
        Add step ({steps.length}/{MAX_STEPS})
      </Button>
    </div>
  );
}