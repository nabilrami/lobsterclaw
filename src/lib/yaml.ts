import yaml from 'js-yaml';
import type { WorkflowFile } from '../types/workflow';

export function serialize(file: WorkflowFile): string {
  // Build a plain object preserving field order: name, description, args, env, cwd, steps
  const out: Record<string, unknown> = {};
  if (file.name !== undefined) out.name = file.name;
  if (file.description !== undefined) out.description = file.description;
  if (file.args !== undefined) out.args = file.args;
  if (file.env !== undefined) out.env = file.env;
  if (file.cwd !== undefined) out.cwd = file.cwd;
  out.steps = file.steps.map((step) => {
    // Preserve all fields; put known fields first for readability
    const s: Record<string, unknown> = {};
    if (step.id !== undefined) s.id = step.id;
    if (step.name !== undefined) s.name = step.name;
    s.command = step.command;
    if (step.env !== undefined) s.env = step.env;
    if (step.cwd !== undefined) s.cwd = step.cwd;
    if (step.stdin !== undefined) s.stdin = step.stdin;
    if (step.approval !== undefined) s.approval = step.approval;
    if (step.condition !== undefined) s.condition = step.condition;
    if (step.when !== undefined) s.when = step.when;
    // Append unknown extra fields
    for (const [k, v] of Object.entries(step)) {
      if (!(k in s)) s[k] = v;
    }
    return s;
  });
  return yaml.dump(out, {
    lineWidth: -1,
    noRefs: true,
    // js-yaml automatically uses block scalar (|) for strings with newlines
  });
}

export function deserialize(text: string): WorkflowFile | null {
  try {
    const raw = yaml.load(text);
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.steps)) return null;
    return obj as unknown as WorkflowFile;
  } catch {
    return null;
  }
}
