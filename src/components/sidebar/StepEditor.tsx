import { useState, useEffect, type ChangeEvent } from 'react';
import { useWorkflowStore } from '../../store/workflowStore';
import type { WorkflowStep } from '../../types/workflow';
import { detectCommandType, type CommandType, COMMAND_TYPE_ICON } from '../../types/workflow';
import { FieldLabel } from '../ui/FieldLabel';
import { PathInput } from '../ui/PathInput';
import {
  parseAgentCommand,
  serializeAgentCommand,
  parseInvokeCommand,
  serializeInvokeCommand,
  parseLlmCommand,
  serializeLlmCommand,
  parseApproveCommand,
  serializeApproveCommand,
} from '../../lib/commandParser';
import { AgentCommandForm } from './AgentCommandForm';
import { InvokeCommandForm } from './InvokeCommandForm';
import { LlmCommandForm } from './LlmCommandForm';
import { ApproveCommandForm } from './ApproveCommandForm';

type Props = { stepId: string };

// Known fields — extras go in the "Extra fields" section
const KNOWN_FIELDS = new Set(['id', 'name', 'command', 'env', 'cwd', 'stdin', 'approval', 'condition', 'when']);

const COMMAND_TYPE_LABEL: Record<CommandType, string> = {
  agent: '🤖 Agent (openclaw agent)',
  invoke: '🔧 Tool invoke (openclaw.invoke)',
  llm: '🧠 LLM task (llm_task.invoke)',
  approve: '✋ Approval gate (approve)',
  shell: '$ Shell script',
};

const inputCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500';
const selectCls = inputCls;

// Parse the condition/when value into a select-friendly token
function parseConditionValue(step: WorkflowStep): string {
  return (step.condition ?? step.when ?? '') as string;
}

export function StepEditor({ stepId }: Props) {
  const step = useWorkflowStore((s) => s.steps.find((st) => st.id === stepId));
  const steps = useWorkflowStore((s) => s.steps);
  const updateStep = useWorkflowStore((s) => s.updateStep);
  const deleteStep = useWorkflowStore((s) => s.deleteStep);

  // Local command type — derived from the command string, but overridable by the dropdown
  const [cmdType, setCmdType] = useState<CommandType>(() =>
    step ? detectCommandType(step.command) : 'shell',
  );

  // When the selected step changes, re-detect command type
  useEffect(() => {
    if (step) setCmdType(detectCommandType(step.command));
  }, [stepId]); // only on stepId change, not every keystroke

  if (!step) return null;

  const update = (patch: Partial<WorkflowStep>) => updateStep(stepId, patch);
  const updateCommand = (command: string) => update({ command });

  // All other steps (for condition/stdin dropdowns)
  const otherSteps = steps.filter((s) => s.id !== stepId);

  // Current condition value (from store)
  const conditionValue = parseConditionValue(step);

  // Build condition options from other steps
  const conditionOptions: { value: string; label: string }[] = [{ value: '', label: '— None —' }];
  for (const s of otherSteps) {
    conditionOptions.push({ value: `$${s.id}.approved`, label: `$${s.id}.approved` });
    conditionOptions.push({ value: `$${s.id}.skipped`, label: `$${s.id}.skipped` });
  }
  const isCustomCondition =
    conditionValue !== '' && !conditionOptions.some((o) => o.value === conditionValue);
  if (isCustomCondition) {
    conditionOptions.push({ value: conditionValue, label: `${conditionValue} (custom)` });
  }

  // Build stdin options from other steps
  const stdinValue = (step.stdin ?? '') as string;
  const stdinOptions: { value: string; label: string }[] = [{ value: '', label: '— None —' }];
  for (const s of otherSteps) {
    stdinOptions.push({ value: `$${s.id}.stdout`, label: `$${s.id}.stdout` });
    stdinOptions.push({ value: `$${s.id}.json`, label: `$${s.id}.json` });
  }
  const isCustomStdin =
    stdinValue !== '' && !stdinOptions.some((o) => o.value === stdinValue);
  if (isCustomStdin) {
    stdinOptions.push({ value: stdinValue, label: `${stdinValue} (custom)` });
  }

  // Extra (unknown) fields
  const extraEntries = Object.entries(step).filter(([k]) => !KNOWN_FIELDS.has(k));

  // Handle command type dropdown change
  const handleTypeChange = (newType: CommandType) => {
    const oldType = cmdType;
    setCmdType(newType);
    if (newType === oldType) return;
    if (newType === 'shell') return; // keep existing command string as-is
    if (newType === 'agent') {
      const parsed = oldType === 'agent'
        ? parseAgentCommand(step.command)
        : { agentId: '', message: '', sessionId: '', extra: '' };
      updateCommand(serializeAgentCommand(parsed));
    } else if (newType === 'invoke') {
      const parsed = oldType === 'invoke'
        ? parseInvokeCommand(step.command)
        : { tool: '', action: '', argsJson: '{}', extra: '' };
      updateCommand(serializeInvokeCommand(parsed));
    } else if (newType === 'llm') {
      const parsed = oldType === 'llm'
        ? parseLlmCommand(step.command)
        : { prompt: '', extra: '' };
      updateCommand(serializeLlmCommand(parsed));
    } else if (newType === 'approve') {
      const parsed = oldType === 'approve'
        ? parseApproveCommand(step.command)
        : { prompt: '', extra: '' };
      updateCommand(serializeApproveCommand(parsed));
    }
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Step</h2>
        <button
          className="text-xs text-red-500 hover:text-red-400 transition-colors"
          onClick={() => deleteStep(stepId)}
          title="Permanently remove this step from the workflow"
        >
          Delete step
        </button>
      </div>

      {/* id */}
      <label className="block">
        <FieldLabel
          label="ID"
          required
          tip="Unique identifier for this step. Referenced by other steps as $stepId.stdout. Only letters, numbers, underscores, and dashes allowed."
        />
        <input
          type="text"
          className={inputCls + ' font-mono'}
          value={step.id}
          onChange={(e) => {
            const val = e.target.value.replace(/\s/g, '_');
            if (/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(val) || val === '') {
              update({ id: val || step.id });
            }
          }}
          placeholder="step_id"
        />
      </label>

      {/* name */}
      <label className="block">
        <FieldLabel
          label="Name"
          tip="Optional human-readable label shown on the canvas node. Does not affect workflow execution."
        />
        <input
          type="text"
          className={inputCls}
          value={step.name ?? ''}
          onChange={(e) => update({ name: e.target.value || undefined })}
          placeholder="Human-readable name"
        />
      </label>

      {/* ── Command section ── */}
      <div className="pt-1 border-t border-slate-700">
        <FieldLabel
          label="Command"
          required
          tip="The shell command executed by this step. Choose a type for a guided form, or use Shell for a raw script."
          className="mb-2"
        />

        {/* Command type dropdown */}
        <label className="block mb-3">
          <FieldLabel
            label="Type"
            tip="Select the kind of command to build. Each type shows a tailored form. Switch to Shell for full control."
          />
          <select
            className={selectCls}
            value={cmdType}
            onChange={(e) => handleTypeChange(e.target.value as CommandType)}
          >
            {(Object.entries(COMMAND_TYPE_LABEL) as [CommandType, string][]).map(([type, label]) => (
              <option key={type} value={type}>{label}</option>
            ))}
          </select>
        </label>

        {/* Type-specific form */}
        {cmdType === 'agent' && (
          <AgentCommandForm parsed={parseAgentCommand(step.command)} onChange={updateCommand} />
        )}
        {cmdType === 'invoke' && (
          <InvokeCommandForm parsed={parseInvokeCommand(step.command)} onChange={updateCommand} />
        )}
        {cmdType === 'llm' && (
          <LlmCommandForm parsed={parseLlmCommand(step.command)} onChange={updateCommand} />
        )}
        {cmdType === 'approve' && (
          <ApproveCommandForm parsed={parseApproveCommand(step.command)} onChange={updateCommand} />
        )}
        {cmdType === 'shell' && (
          <label className="block">
            <textarea
              className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 resize-none min-h-[80px]"
              value={step.command}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => updateCommand(e.target.value)}
              placeholder={'echo "Hello, world!"'}
              spellCheck={false}
              rows={5}
            />
            <p className="text-xs text-slate-600 mt-1">
              Use <code className="text-cyan-400 bg-slate-800 px-1 rounded">$stepId.stdout</code> to reference previous step output
            </p>
          </label>
        )}
      </div>

      {/* ── approval ── */}
      <label className="block">
        <FieldLabel
          label="Approval gate"
          tip="Pause workflow execution after this step and wait for a human to approve before continuing. 'required' will fail the workflow if approval is not granted."
        />
        <select
          className={selectCls}
          value={step.approval === true ? 'true' : step.approval === 'required' ? 'required' : 'none'}
          onChange={(e) => {
            const v = e.target.value;
            update({ approval: v === 'none' ? undefined : v === 'true' ? true : 'required' });
          }}
        >
          <option value="none">None</option>
          <option value="true">true — pause for approval</option>
          <option value="required">required — strict approval</option>
        </select>
      </label>

      {/* ── condition/when ── */}
      <label className="block">
        <FieldLabel
          label="Run condition"
          tip="Only run this step if the selected previous step was approved or skipped. Leave as None to always run this step."
        />
        <select
          className={selectCls}
          value={conditionValue}
          onChange={(e) => {
            const v = e.target.value;
            update({ condition: v || undefined, when: undefined });
          }}
        >
          {conditionOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {otherSteps.length === 0 && (
          <p className="text-xs text-slate-600 mt-1">Add more steps to enable conditions</p>
        )}
      </label>

      {/* ── stdin ── */}
      <label className="block">
        <FieldLabel
          label="Stdin input"
          tip="Pipe the selected step's output directly into this step's standard input (stdin). Useful for commands that read from stdin instead of command-line arguments."
        />
        <select
          className={selectCls}
          value={stdinValue}
          onChange={(e) => {
            const v = e.target.value;
            update({ stdin: v || undefined });
          }}
        >
          {stdinOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>

      {/* ── cwd ── */}
      <label className="block">
        <FieldLabel
          label="Working directory"
          tip="Sets the folder where this step's shell command runs. Only needed if your command uses relative file paths. Leave blank to inherit the workflow-level setting."
        />
        <PathInput
          value={step.cwd ?? ''}
          onChange={(v) => update({ cwd: v || undefined })}
          className={inputCls + ' font-mono'}
        />
      </label>

      {/* ── Extra fields (read-only) ── */}
      {extraEntries.length > 0 && (
        <details className="pt-1">
          <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-400">
            Extra fields ({extraEntries.length})
          </summary>
          <div className="mt-2 bg-slate-900 border border-slate-700 rounded p-2 text-xs font-mono text-slate-400 space-y-1">
            {extraEntries.map(([k, v]) => (
              <div key={k}>
                <span className="text-slate-500">{k}:</span>{' '}
                <span>{JSON.stringify(v)}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* ── Command preview (collapsible) ── */}
      {cmdType !== 'shell' && step.command && (
        <details>
          <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-400">
            {COMMAND_TYPE_ICON[cmdType]} Raw command
          </summary>
          <pre className="mt-2 bg-slate-950 border border-slate-700 rounded p-2 text-xs font-mono text-slate-400 whitespace-pre-wrap break-all">
            {step.command}
          </pre>
        </details>
      )}
    </div>
  );
}
