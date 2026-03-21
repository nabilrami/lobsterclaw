import type { Edge, Node, XYPosition } from '@xyflow/react';
import type { WorkflowStep, StepNodeData } from '../types/workflow';

// Matches $stepId.stdout, $stepId.json, $stepId.approved, $stepId.skipped
const REF_PATTERN = /\$([a-zA-Z_][a-zA-Z0-9_-]*)\.(?:stdout|json|approved|skipped)/g;

function extractRefs(text: string): string[] {
  const refs: string[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(REF_PATTERN.source, 'g');
  while ((m = re.exec(text)) !== null) refs.push(m[1]);
  return refs;
}

function getStepTextFields(step: WorkflowStep): string[] {
  return [
    step.command ?? '',
    String(step.stdin ?? ''),
    String(step.condition ?? ''),
    String(step.when ?? ''),
  ];
}

export type ExplicitConnection = { source: string; target: string };

export function buildEdgesFromSteps(
  steps: WorkflowStep[],
  explicitConnections: ExplicitConnection[] = [],
): Edge[] {
  const knownIds = new Set(steps.map((s) => s.id));
  const edges: Edge[] = [];
  const seen = new Set<string>();

  // ── Derived edges from $stepId references in commands ────────────────────
  for (const step of steps) {
    const fields = getStepTextFields(step);
    const refLabels: Record<string, string[]> = {};

    for (const field of fields) {
      for (const sourceId of extractRefs(field)) {
        if (!knownIds.has(sourceId) || sourceId === step.id) continue;
        const pairKey = `${sourceId}→${step.id}`;
        if (!refLabels[pairKey]) refLabels[pairKey] = [];
        const re = new RegExp(`\\$${sourceId}\\.(stdout|json|approved|skipped)`, 'g');
        let m: RegExpExecArray | null;
        while ((m = re.exec(field)) !== null) {
          const label = `$${sourceId}.${m[1]}`;
          if (!refLabels[pairKey].includes(label)) refLabels[pairKey].push(label);
        }
      }
    }

    for (const [pairKey, labels] of Object.entries(refLabels)) {
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);
      const [sourceId] = pairKey.split('→');
      edges.push({
        id: pairKey,
        source: sourceId,
        target: step.id,
        type: 'dataEdge',
        animated: true,
        label: labels.join(', '),
        data: { labels, isExplicit: false },
      });
    }
  }

  // ── Explicit (ordering-only) connections ─────────────────────────────────
  for (const conn of explicitConnections) {
    if (!knownIds.has(conn.source) || !knownIds.has(conn.target)) continue;
    const pairKey = `${conn.source}→${conn.target}`;
    if (seen.has(pairKey)) continue;
    seen.add(pairKey);
    edges.push({
      id: `explicit:${pairKey}`,
      source: conn.source,
      target: conn.target,
      type: 'dataEdge',
      animated: true,
      data: { labels: [], isExplicit: true },
    });
  }

  return edges;
}

/**
 * Returns steps that are part of at least one connection, ordered by chain
 * (root first, then each successive target). Multiple chains are concatenated.
 * Lone nodes (no edges at all) are excluded.
 */
export function getOrderedConnectedSteps(
  steps: WorkflowStep[],
  explicitConnections: ExplicitConnection[],
): WorkflowStep[] {
  const edges = buildEdgesFromSteps(steps, explicitConnections);
  if (edges.length === 0) return [];

  const knownIds = new Set(steps.map((s) => s.id));
  const stepMap = new Map(steps.map((s) => [s.id, s]));
  const next: Record<string, string> = {};
  const hasIncoming = new Set<string>();
  const connectedIds = new Set<string>();

  for (const e of edges) {
    next[e.source] = e.target;
    hasIncoming.add(e.target);
    connectedIds.add(e.source);
    connectedIds.add(e.target);
  }

  // Explicit connections always override derived ones in the chain order.
  // buildEdgesFromSteps deduplicates by pairKey so an explicit edge with the
  // same source→target as a derived edge gets skipped. We re-apply them here
  // so that derived edges from other fields (e.g. stdin on a downstream step)
  // cannot silently overwrite the intended explicit ordering.
  for (const c of explicitConnections) {
    if (!knownIds.has(c.source) || !knownIds.has(c.target)) continue;
    next[c.source] = c.target;
    hasIncoming.add(c.target);
    connectedIds.add(c.source);
    connectedIds.add(c.target);
  }

  // Roots: connected but no incoming edge — start of a chain
  const roots = steps.filter((s) => connectedIds.has(s.id) && !hasIncoming.has(s.id));

  const ordered: WorkflowStep[] = [];
  for (const root of roots) {
    let current: string | undefined = root.id;
    const visited = new Set<string>(); // guard against any residual cycle
    while (current && !visited.has(current)) {
      const step = stepMap.get(current);
      if (step) ordered.push(step);
      visited.add(current);
      current = next[current];
    }
  }

  return ordered;
}

/**
 * Re-positions connected nodes in a vertical line (one chain per column).
 * Lone nodes keep their existing positions.
 */
export function computeLinearPositions(
  steps: WorkflowStep[],
  explicitConnections: ExplicitConnection[],
  currentPositions: Record<string, XYPosition>,
): Record<string, XYPosition> {
  const edges = buildEdgesFromSteps(steps, explicitConnections);
  if (edges.length === 0) return currentPositions;

  const next: Record<string, string> = {};
  const hasIncoming = new Set<string>();
  const connectedIds = new Set<string>();

  for (const e of edges) {
    next[e.source] = e.target;
    hasIncoming.add(e.target);
    connectedIds.add(e.source);
    connectedIds.add(e.target);
  }

  // Explicit connections override derived ones (same as getOrderedConnectedSteps)
  const knownIds = new Set(steps.map((s) => s.id));
  for (const c of explicitConnections) {
    if (!knownIds.has(c.source) || !knownIds.has(c.target)) continue;
    next[c.source] = c.target;
    hasIncoming.add(c.target);
    connectedIds.add(c.source);
    connectedIds.add(c.target);
  }

  const roots = steps.filter((s) => connectedIds.has(s.id) && !hasIncoming.has(s.id));
  const positions = { ...currentPositions };

  roots.forEach((root, chainIndex) => {
    const x = 300 + chainIndex * 420;
    let y = 0;
    let current: string | undefined = root.id;
    const visited = new Set<string>();
    while (current && !visited.has(current)) {
      positions[current] = { x, y };
      y += 200;
      visited.add(current);
      current = next[current];
    }
  });

  return positions;
}

/**
 * Returns true if adding source→target would create a cycle.
 */
export function wouldCreateCycle(
  steps: WorkflowStep[],
  explicitConnections: ExplicitConnection[],
  source: string,
  target: string,
): boolean {
  if (source === target) return true;
  const edges = buildEdgesFromSteps(steps, explicitConnections);
  const adj: Record<string, string[]> = {};
  for (const e of edges) {
    if (!adj[e.source]) adj[e.source] = [];
    adj[e.source].push(e.target);
  }
  const visited = new Set<string>();
  const queue = [target];
  while (queue.length > 0) {
    const node = queue.shift()!;
    if (node === source) return true;
    if (visited.has(node)) continue;
    visited.add(node);
    for (const next of adj[node] ?? []) queue.push(next);
  }
  return false;
}

/** Returns the IDs of steps that have at least one outgoing edge */
export function getStepsWithOutgoingEdge(
  steps: WorkflowStep[],
  explicitConnections: ExplicitConnection[],
): Set<string> {
  const result = new Set<string>();
  for (const e of buildEdgesFromSteps(steps, [])) result.add(e.source);
  for (const c of explicitConnections) result.add(c.source);
  return result;
}

export function buildNodesFromSteps(
  steps: WorkflowStep[],
  positions: Record<string, XYPosition>,
): Node<StepNodeData>[] {
  return steps.map((step, index) => ({
    id: step.id,
    type: 'stepNode',
    position: positions[step.id] ?? { x: 300, y: index * 180 },
    data: { step, index },
    dragHandle: '.drag-handle',
  }));
}
