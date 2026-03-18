import { useCallback, useMemo, useState, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  applyEdgeChanges,
  type NodeChange,
  type NodePositionChange,
  type EdgeChange,
  type Connection,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useWorkflowStore } from '../../store/workflowStore';
import { wouldCreateCycle } from '../../lib/graph';
import { StepNode } from './StepNode';
import { DataEdge } from './DataEdge';

const nodeTypes = { stepNode: StepNode } as const;
const edgeTypes = { dataEdge: DataEdge } as const;

export function WorkflowCanvas() {
  const storeEdges = useWorkflowStore((s) => s.edges);
  const nodes = useWorkflowStore((s) => s.nodes);
  const selectStep = useWorkflowStore((s) => s.selectStep);
  const updateNodePosition = useWorkflowStore((s) => s.updateNodePosition);
  const addConnection = useWorkflowStore((s) => s.addConnection);
  const removeConnection = useWorkflowStore((s) => s.removeConnection);
  const steps = useWorkflowStore((s) => s.steps);
  const explicitConnections = useWorkflowStore((s) => s.explicitConnections);

  // Local edge state so ReactFlow can manage selection/hover internally.
  // We sync from the store whenever the authoritative edges change.
  const [edges, setEdges] = useState<Edge[]>(storeEdges);
  useEffect(() => { setEdges(storeEdges); }, [storeEdges]);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: { id: string }) => selectStep(node.id),
    [selectStep],
  );

  const onPaneClick = useCallback(() => selectStep(null), [selectStep]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const change of changes) {
        if (change.type === 'position') {
          const c = change as NodePositionChange;
          if (c.position) updateNodePosition(c.id, c.position);
        }
      }
    },
    [updateNodePosition],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      // Let ReactFlow apply selection/highlight changes locally
      setEdges((prev) => applyEdgeChanges(changes, prev));
      // Only propagate removals to the store
      for (const change of changes) {
        if (change.type === 'remove') removeConnection(change.id);
      }
    },
    [removeConnection],
  );

  const isValidConnection = useCallback(
    (connection: Connection | Edge) => {
      const { source, target } = connection;
      if (!source || !target || source === target) return false;
      return !wouldCreateCycle(steps, explicitConnections, source, target);
    },
    [steps, explicitConnections],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const { source, target } = connection;
      if (!source || !target || source === target) return;
      addConnection(source, target);
      selectStep(target);
    },
    [addConnection, selectStep],
  );

  const stableNodeTypes = useMemo(() => nodeTypes, []);
  const stableEdgeTypes = useMemo(() => edgeTypes, []);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={stableNodeTypes}
        edgeTypes={stableEdgeTypes}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        deleteKeyCode={['Delete', 'Backspace']}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        colorMode="dark"
        className="bg-slate-950"
        defaultEdgeOptions={{ animated: true }}
      >
        <Background variant={BackgroundVariant.Dots} color="#334155" gap={20} size={1} />
        <Controls className="!bg-slate-800 !border-slate-600" />
      </ReactFlow>
    </div>
  );
}
