import type { WorkflowStep } from '../types/workflow';

export type LintSeverity = 'warning' | 'error';

export type LintIssue = {
  stepId: string;
  severity: LintSeverity;
  message: string;
  suggestion?: string;
};

// Words in a command/message that imply the step expects a file path from stdin
const FILE_PATH_CONSUMER_PATTERNS = [
  /read\s+the\s+file/i,
  /file\s+at\b/i,
  /file\s+path/i,
  /open\s+the\s+file/i,
  /load\s+the\s+file/i,
  /from\s+the\s+file/i,
];

// Words in a command that imply the step will output a confirmation / prose message
// (not a raw file path)
const TEXT_OUTPUT_PATTERNS = [
  /write\s+(a|the|an)\s+(blog|article|post|report|summary|essay)/i,
  /generate\s+(a|the|an)\s+(blog|article|post|report|summary|essay)/i,
  /draft\s+(a|the|an)\s+/i,
  /compose\s+(a|the|an)\s+/i,
  /create\s+(a|the|an)\s+(blog|article|post|report)/i,
];

function commandText(step: WorkflowStep): string {
  return [step.command ?? '', step.name ?? ''].join(' ');
}

function stdinSourceId(step: WorkflowStep): string | null {
  const m = String(step.stdin ?? '').match(/^\$(\w+)\.(stdout|json)$/);
  return m ? m[1] : null;
}

export function lintWorkflow(steps: WorkflowStep[]): LintIssue[] {
  const issues: LintIssue[] = [];
  const stepMap = new Map(steps.map((s) => [s.id, s]));

  for (const step of steps) {
    const sourceId = stdinSourceId(step);
    if (!sourceId) continue;

    const source = stepMap.get(sourceId);
    if (!source) continue;

    const cmd = commandText(step);
    const sourceCmd = commandText(source);

    // Check: this step expects a file path from stdin, but the source step
    // looks like it will output a prose confirmation message
    const consumerExpectsFile = FILE_PATH_CONSUMER_PATTERNS.some((r) => r.test(cmd));
    const sourceOutputsText = TEXT_OUTPUT_PATTERNS.some((r) => r.test(sourceCmd));

    if (consumerExpectsFile && sourceOutputsText) {
      issues.push({
        stepId: step.id,
        severity: 'warning',
        message: `Step "${step.id}" expects a file path via stdin from "${sourceId}", but "${sourceId}" likely outputs a prose confirmation message, not a file path.`,
        suggestion: `Have "${sourceId}" end its message with the saved file path as the last line (e.g. "Output the full file path on the last line of your response"), then update "${step.id}" to extract it.`,
      });
    }

    // Check: stdin is set but step command doesn't reference stdin in any way
    // that suggests it will actually use it
    const cmdUsesStdin = /\$stdin\b|stdin|the\s+input|the\s+output\s+above|above\s+output/i.test(cmd);
    const hasStdin = String(step.stdin ?? '').length > 0;
    if (hasStdin && !cmdUsesStdin && !consumerExpectsFile) {
      issues.push({
        stepId: step.id,
        severity: 'warning',
        message: `Step "${step.id}" has stdin: ${step.stdin} set but its command may not reference it.`,
        suggestion: `Make sure the agent message for "${step.id}" tells the agent to use its stdin input (e.g. "The previous step's output is provided via stdin.").`,
      });
    }
  }

  return issues;
}
