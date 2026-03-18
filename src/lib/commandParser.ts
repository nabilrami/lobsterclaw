/**
 * Parse structured CLI flags out of each lobster command type,
 * and serialize them back to a command string.
 *
 * The command string in the Zustand store is always the source of truth.
 * These functions are a pure UI convenience layer.
 */

// ---------------------------------------------------------------------------
// Shared helper: extract the value of a named flag from a command string.
// Handles: --flag "value", --flag 'value', --flag value (unquoted until next --)
// Returns [value, remainingString] so callers can strip matched portions.
// ---------------------------------------------------------------------------
function extractFlag(cmd: string, flag: string): [string, string] {
  // Try quoted value: --flag "..." or --flag '...'
  const quotedRe = new RegExp(
    `--${flag}\\s+("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')`,
    's',
  );
  const quotedMatch = cmd.match(quotedRe);
  if (quotedMatch) {
    const raw = quotedMatch[1];
    const value = raw.slice(1, -1); // strip surrounding quotes
    return [value, cmd.replace(quotedMatch[0], '')];
  }

  // Try unquoted value: --flag value (up to next -- or end)
  const unquotedRe = new RegExp(`--${flag}\\s+([^\\s-][^\\s]*)(?=\\s|$)`);
  const unquotedMatch = cmd.match(unquotedRe);
  if (unquotedMatch) {
    return [unquotedMatch[1], cmd.replace(unquotedMatch[0], '')];
  }

  return ['', cmd];
}

/**
 * Remove all references to a given step ID from a command string.
 * Handles $stepId.stdout / .json / .approved / .skipped and also removes
 * whole lines that consist only of a PREV=... capture using that reference.
 */
export function removeStepRefs(command: string, stepId: string): string {
  // Remove PREV=$(printf '%s' '$stepId.stdout' | tr -d '\n\r') capture lines
  const captureLineRe = new RegExp(
    `^[^\n]*\\$\\{?${stepId}\\}?\\.(?:stdout|json|approved|skipped)[^\n]*\n?`,
    'gm',
  );
  let result = command.replace(captureLineRe, '');

  // Remove bare $stepId.ref occurrences left anywhere
  const refRe = new RegExp(
    `\\$\\{?${stepId}\\}?\\.(?:stdout|json|approved|skipped)`,
    'g',
  );
  result = result.replace(refRe, '');

  // Collapse excess blank lines and trim
  return result.replace(/\n{3,}/g, '\n\n').trim();
}

/** Strip leading/trailing whitespace, line-continuation backslashes, and extra blank lines */
function cleanExtra(s: string): string {
  return s
    .replace(/\\\s*\n/g, '\n') // remove line-continuation backslashes
    .replace(/^[\s\\]+|[\s\\]+$/g, '') // trim
    .replace(/\n{3,}/g, '\n\n'); // collapse runs of blank lines
}

// ---------------------------------------------------------------------------
// openclaw agent --agent <id> --message "<msg>" [--session-id "<sid>"]
// ---------------------------------------------------------------------------
export type ParsedAgent = {
  agentId: string;
  message: string;
  sessionId: string;
  extra: string;
};

export function parseAgentCommand(cmd: string): ParsedAgent {
  // Strip the command prefix and any line-continuation backslashes
  let rest = cmd.replace(/^openclaw\s+agent\b/, '').replace(/\\\n/g, ' ');
  let agentId: string;
  let message: string;
  let sessionId: string;

  [agentId, rest] = extractFlag(rest, 'agent');
  [message, rest] = extractFlag(rest, 'message');
  [sessionId, rest] = extractFlag(rest, 'session-id');

  return { agentId, message, sessionId, extra: cleanExtra(rest) };
}

export function serializeAgentCommand(p: ParsedAgent): string {
  const parts = ['openclaw agent'];
  if (p.agentId) parts.push(`--agent "${p.agentId}"`);
  if (p.message) parts.push(`--message "${p.message.replace(/"/g, '\\"')}"`);
  if (p.sessionId) parts.push(`--session-id "${p.sessionId}"`);
  if (p.extra) parts.push(p.extra);
  return parts.join(' \\\n  ');
}

// ---------------------------------------------------------------------------
// openclaw.invoke --tool <name> --action <action> --args-json '<json>'
// ---------------------------------------------------------------------------
export type ParsedInvoke = {
  tool: string;
  action: string;
  argsJson: string;
  extra: string;
};

export function parseInvokeCommand(cmd: string): ParsedInvoke {
  let rest = cmd
    .replace(/^(openclaw\.invoke|clawd\.invoke)\b/, '')
    .replace(/\\\n/g, ' ');
  let tool: string;
  let action: string;
  let argsJson: string;

  [tool, rest] = extractFlag(rest, 'tool');
  [action, rest] = extractFlag(rest, 'action');
  [argsJson, rest] = extractFlag(rest, 'args-json');

  return { tool, action, argsJson: argsJson || '{}', extra: cleanExtra(rest) };
}

export function serializeInvokeCommand(p: ParsedInvoke): string {
  const parts = ['openclaw.invoke'];
  if (p.tool) parts.push(`--tool "${p.tool}"`);
  if (p.action) parts.push(`--action "${p.action}"`);
  if (p.argsJson) parts.push(`--args-json '${p.argsJson}'`);
  if (p.extra) parts.push(p.extra);
  return parts.join(' \\\n  ');
}

// ---------------------------------------------------------------------------
// llm_task.invoke --prompt "<prompt>"
// ---------------------------------------------------------------------------
export type ParsedLlm = {
  prompt: string;
  extra: string;
};

export function parseLlmCommand(cmd: string): ParsedLlm {
  let rest = cmd.replace(/^llm_task\.invoke\b/, '').replace(/\\\n/g, ' ');
  let prompt: string;
  [prompt, rest] = extractFlag(rest, 'prompt');
  return { prompt, extra: cleanExtra(rest) };
}

export function serializeLlmCommand(p: ParsedLlm): string {
  const parts = ['llm_task.invoke'];
  if (p.prompt) parts.push(`--prompt "${p.prompt.replace(/"/g, '\\"')}"`);
  if (p.extra) parts.push(p.extra);
  return parts.join(' \\\n  ');
}

// ---------------------------------------------------------------------------
// approve --prompt "<prompt>"
// ---------------------------------------------------------------------------
export type ParsedApprove = {
  prompt: string;
  extra: string;
};

export function parseApproveCommand(cmd: string): ParsedApprove {
  let rest = cmd.replace(/^approve\b/, '').replace(/\\\n/g, ' ');
  let prompt: string;
  [prompt, rest] = extractFlag(rest, 'prompt');
  return { prompt, extra: cleanExtra(rest) };
}

export function serializeApproveCommand(p: ParsedApprove): string {
  const parts = ['approve'];
  if (p.prompt) parts.push(`--prompt "${p.prompt.replace(/"/g, '\\"')}"`);
  if (p.extra) parts.push(p.extra);
  return parts.join(' \\\n  ');
}
