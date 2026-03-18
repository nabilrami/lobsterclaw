export type WorkflowStep = {
  id: string;
  name?: string;
  command: string;
  env?: Record<string, string>;
  cwd?: string;
  stdin?: unknown;
  approval?: boolean | 'required';
  condition?: unknown;
  when?: unknown;
  [key: string]: unknown;
};

export type WorkflowArg = {
  default?: unknown;
  description?: string;
};

export type WorkflowFile = {
  name?: string;
  description?: string;
  args?: Record<string, WorkflowArg>;
  env?: Record<string, string>;
  cwd?: string;
  steps: WorkflowStep[];
};

export type StepNodeData = {
  step: WorkflowStep;
  index: number;
  [key: string]: unknown; // required by @xyflow/react Node constraint
};

export type CommandType = 'agent' | 'invoke' | 'llm' | 'approve' | 'shell';

export function detectCommandType(command: string): CommandType {
  const trimmed = command.trimStart();
  if (/^openclaw\s+agent\b/.test(trimmed)) return 'agent';
  if (/^(openclaw\.invoke|clawd\.invoke)\b/.test(trimmed)) return 'invoke';
  if (/^llm_task\.invoke\b/.test(trimmed)) return 'llm';
  if (/^approve\b/.test(trimmed)) return 'approve';
  return 'shell';
}

export const COMMAND_TYPE_ICON: Record<CommandType, string> = {
  agent: '🤖',
  invoke: '🔧',
  llm: '🧠',
  approve: '✋',
  shell: '$',
};
