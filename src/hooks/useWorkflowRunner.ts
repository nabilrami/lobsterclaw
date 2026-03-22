import { useState, useCallback } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { serialize } from '../lib/yaml';
import { loadSettings } from '../components/settings/SettingsPanel';
import { lintWorkflow, type LintIssue } from '../lib/workflowLinter';

export type { LintIssue };

type RunState =
  | { status: 'idle' }
  | { status: 'running'; warnings: LintIssue[] }
  | { status: 'done'; output: string; warnings: LintIssue[] }
  | { status: 'error'; message: string; warnings: LintIssue[] };

const BRIDGE_URL = '/api';

function getAgentIds(steps: { command?: string }[]): string[] {
  return steps
    .map((s) => s.command?.match(/openclaw\s+agent\s+--agent\s+(\S+)/)?.[1])
    .filter((id): id is string => !!id);
}

export function useWorkflowRunner() {
  const [runState, setRunState] = useState<RunState>({ status: 'idle' });

  const meta = useWorkflowStore((s) => s.meta);
  const orderedConnectedSteps = useWorkflowStore((s) => s.orderedConnectedSteps);

  const run = useCallback(async () => {
    if (runState.status === 'running') return;

    // Auto-promote $stepId.stdout references from command fields to stdin: so lobster
    // can pipe output correctly. This fixes workflows created without canvas connections.
    const fixedSteps = orderedConnectedSteps.map((step) => {
      if (step.stdin !== undefined) return step; // already has stdin, leave it
      const match = step.command?.match(/\$(\w+)\.(stdout|json)/);
      if (match) {
        return { ...step, stdin: `$${match[1]}.${match[2]}` };
      }
      return step;
    });

    const yaml = serialize({ ...meta, steps: fixedSteps });
    const workflowName = meta.name ?? 'workflow';
    const agentId = loadSettings().agentId || 'main';
    const warnings = lintWorkflow(fixedSteps);

    setRunState({ status: 'running', warnings });

    try {
      const res = await fetch(`${BRIDGE_URL}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ yaml, workflowName, agentId }),
      });

      const data = await res.json() as { output?: string; error?: string; stopped?: boolean };

      if (data.stopped) {
        setRunState({ status: 'idle' });
      } else if (data.error) {
        setRunState({ status: 'error', message: data.error, warnings });
      } else {
        setRunState({ status: 'done', output: data.output ?? '', warnings });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setRunState({ status: 'error', message: msg, warnings });
    }
  }, [runState.status, meta, orderedConnectedSteps]);

  const stop = useCallback(async () => {
    if (runState.status !== 'running') return;
    const agentIds = getAgentIds(orderedConnectedSteps);
    try {
      await fetch(`${BRIDGE_URL}/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentIds }),
      });
    } catch {}
    setRunState({ status: 'idle' });
  }, [runState.status, orderedConnectedSteps]);

  const dismiss = useCallback(() => setRunState({ status: 'idle' }), []);

  return { runState, run, stop, dismiss };
}
