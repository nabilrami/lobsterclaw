import { create } from 'zustand';
import type { Edge, Node, XYPosition } from '@xyflow/react';
import type { WorkflowFile, WorkflowStep, StepNodeData } from '../types/workflow';
import {
  buildEdgesFromSteps,
  buildNodesFromSteps,
  getOrderedConnectedSteps,
  getStepsWithOutgoingEdge,
  computeLinearPositions,
  wouldCreateCycle,
  type ExplicitConnection,
} from '../lib/graph';
import { removeStepRefs } from '../lib/commandParser';
import { DEFAULT_WORKFLOW } from '../lib/defaultWorkflow';

type WorkflowStore = {
  // Source of truth
  meta: Omit<WorkflowFile, 'steps'>;
  steps: WorkflowStep[];

  // Visual-only connections (not stored in YAML)
  explicitConnections: ExplicitConnection[];

  // ReactFlow derived state
  nodes: Node<StepNodeData>[];
  edges: Edge[];

  // Steps in connection-chain order, lone nodes excluded — used for YAML output
  orderedConnectedSteps: WorkflowStep[];

  // UI state
  selectedStepId: string | null;
  nodePositions: Record<string, XYPosition>;

  // Actions
  setMeta: (patch: Partial<Omit<WorkflowFile, 'steps'>>) => void;
  addStep: () => void;
  updateStep: (id: string, patch: Partial<WorkflowStep>) => void;
  deleteStep: (id: string) => void;
  moveStep: (fromIndex: number, toIndex: number) => void;
  loadWorkflow: (file: WorkflowFile) => void;
  resetWorkflow: () => void;
  selectStep: (id: string | null) => void;
  updateNodePosition: (id: string, position: XYPosition) => void;
  addConnection: (source: string, target: string) => void;
  removeConnection: (edgeId: string) => void;
};

function derive(
  steps: WorkflowStep[],
  positions: Record<string, XYPosition>,
  explicitConnections: ExplicitConnection[],
) {
  return {
    nodes: buildNodesFromSteps(steps, positions),
    edges: buildEdgesFromSteps(steps, explicitConnections),
    orderedConnectedSteps: getOrderedConnectedSteps(steps, explicitConnections),
  };
}

const { steps: defaultSteps, ...defaultMeta } = DEFAULT_WORKFLOW;

export const useWorkflowStore = create<WorkflowStore>((set) => {
  const initialPositions: Record<string, XYPosition> = {};
  const initialConnections: ExplicitConnection[] = [];

  return {
    meta: defaultMeta,
    steps: defaultSteps,
    explicitConnections: initialConnections,
    ...derive(defaultSteps, initialPositions, initialConnections),
    selectedStepId: null,
    nodePositions: initialPositions,

    setMeta: (patch) =>
      set((s) => ({ meta: { ...s.meta, ...patch } })),

    addStep: () =>
      set((s) => {
        const index = s.steps.length + 1;

        // Auto-connect from the last step with no outgoing edge
        const withOutgoing = getStepsWithOutgoingEdge(s.steps, s.explicitConnections);
        const lastUnconnected = [...s.steps].reverse().find((st) => !withOutgoing.has(st.id));

        // Auto-set stdin so the derived edge is anchored immediately
        const newStep: WorkflowStep = {
          id: `step_${index}`,
          command: '',
          ...(lastUnconnected ? { stdin: `$${lastUnconnected.id}.stdout` } : {}),
        };
        const steps = [...s.steps, newStep];

        const explicitConnections = lastUnconnected
          ? [...s.explicitConnections, { source: lastUnconnected.id, target: newStep.id }]
          : s.explicitConnections;

        // Arrange connected chain linearly
        const nodePositions = computeLinearPositions(steps, explicitConnections, s.nodePositions);

        return { steps, explicitConnections, nodePositions, ...derive(steps, nodePositions, explicitConnections) };
      }),

    updateStep: (id, patch) =>
      set((s) => {
        const steps = s.steps.map((step) =>
          step.id === id ? { ...step, ...patch } : step,
        );
        let nodePositions = s.nodePositions;
        let explicitConnections = s.explicitConnections;
        if (patch.id && patch.id !== id) {
          if (nodePositions[id]) {
            const { [id]: pos, ...rest } = nodePositions;
            nodePositions = { ...rest, [patch.id]: pos };
          }
          explicitConnections = explicitConnections.map((c) => ({
            source: c.source === id ? patch.id! : c.source,
            target: c.target === id ? patch.id! : c.target,
          }));
        }
        const selectedStepId =
          patch.id && s.selectedStepId === id ? patch.id : s.selectedStepId;
        return { steps, nodePositions, explicitConnections, selectedStepId, ...derive(steps, nodePositions, explicitConnections) };
      }),

    deleteStep: (id) =>
      set((s) => {
        const steps = s.steps.filter((step) => step.id !== id);
        const { [id]: _, ...nodePositions } = s.nodePositions;
        const explicitConnections = s.explicitConnections.filter(
          (c) => c.source !== id && c.target !== id,
        );
        return {
          steps,
          nodePositions,
          explicitConnections,
          selectedStepId: s.selectedStepId === id ? null : s.selectedStepId,
          ...derive(steps, nodePositions, explicitConnections),
        };
      }),

    moveStep: (fromIndex, toIndex) =>
      set((s) => {
        const steps = [...s.steps];
        const [item] = steps.splice(fromIndex, 1);
        steps.splice(toIndex, 0, item);
        return { steps, ...derive(steps, s.nodePositions, s.explicitConnections) };
      }),

    loadWorkflow: (file) => {
      const { steps, ...meta } = file;
      const nodePositions: Record<string, XYPosition> = {};
      const explicitConnections: ExplicitConnection[] = [];
      // Derive explicit connections from command references in imported YAML
      // so the chain layout is computed correctly on load
      const linearPositions = computeLinearPositions(steps, explicitConnections, nodePositions);
      set({
        meta,
        steps,
        nodePositions: linearPositions,
        explicitConnections,
        selectedStepId: null,
        ...derive(steps, linearPositions, explicitConnections),
      });
    },

    resetWorkflow: () => {
      const { steps, ...meta } = DEFAULT_WORKFLOW;
      const nodePositions: Record<string, XYPosition> = {};
      const explicitConnections: ExplicitConnection[] = [];
      set({
        meta,
        steps,
        nodePositions,
        explicitConnections,
        selectedStepId: null,
        ...derive(steps, nodePositions, explicitConnections),
      });
    },

    selectStep: (id) => set({ selectedStepId: id }),

    updateNodePosition: (id, position) =>
      set((s) => {
        const nodePositions = { ...s.nodePositions, [id]: position };
        return { nodePositions, nodes: buildNodesFromSteps(s.steps, nodePositions) };
      }),

    addConnection: (source, target) =>
      set((s) => {
        if (wouldCreateCycle(s.steps, s.explicitConnections, source, target)) return s;

        // Track which explicit incoming was replaced so we can update stdin
        const oldExplicitIncoming = s.explicitConnections.find((c) => c.target === target);

        // Enforce one-in, one-out for explicit connections
        const explicitConnections = [
          ...s.explicitConnections.filter(
            (c) => c.source !== source && c.target !== target,
          ),
          { source, target },
        ];

        // Also clean up derived edges that now violate one-in, one-out
        let steps = s.steps;
        const derivedEdges = buildEdgesFromSteps(s.steps, []);
        const oldOutgoing = derivedEdges.find((e) => e.source === source && e.target !== target);
        const oldIncoming = derivedEdges.find((e) => e.target === target && e.source !== source);

        if (oldOutgoing || oldIncoming) {
          steps = s.steps.map((step) => {
            let { command } = step;
            if (oldOutgoing && step.id === oldOutgoing.target)
              command = removeStepRefs(command, source);
            if (oldIncoming && step.id === target)
              command = removeStepRefs(command, oldIncoming.source);
            return command !== step.command ? { ...step, command } : step;
          });
        }

        // Auto-set stdin on the target step so lobster can pipe output correctly
        steps = steps.map((step) => {
          if (step.id !== target) return step;
          const replacedStdin = oldExplicitIncoming
            ? `$${oldExplicitIncoming.source}.stdout`
            : undefined;
          if (!step.stdin || step.stdin === replacedStdin) {
            return { ...step, stdin: `$${source}.stdout` };
          }
          return step;
        });

        // Re-arrange connected chain linearly
        const nodePositions = computeLinearPositions(steps, explicitConnections, s.nodePositions);

        return { steps, explicitConnections, nodePositions, ...derive(steps, nodePositions, explicitConnections) };
      }),

    removeConnection: (edgeId) =>
      set((s) => {
        // Edge IDs are either "explicit:source→target" or "source→target" (derived)
        const isExplicit = edgeId.startsWith('explicit:');
        const pair = isExplicit ? edgeId.slice('explicit:'.length) : edgeId;
        const [source, target] = pair.split('→');
        if (!source || !target) return s;

        let steps = s.steps;
        let explicitConnections = s.explicitConnections;

        if (isExplicit) {
          explicitConnections = explicitConnections.filter(
            (c) => !(c.source === source && c.target === target),
          );
          // Clear stdin on target if it was auto-set from this connection
          steps = s.steps.map((step) =>
            step.id === target && step.stdin === `$${source}.stdout`
              ? { ...step, stdin: undefined }
              : step,
          );
        } else {
          // Remove the $source.ref reference from the target step's command
          steps = s.steps.map((step) =>
            step.id === target
              ? { ...step, command: removeStepRefs(step.command, source) }
              : step,
          );
        }

        return { steps, explicitConnections, ...derive(steps, s.nodePositions, explicitConnections) };
      }),
  };
});
