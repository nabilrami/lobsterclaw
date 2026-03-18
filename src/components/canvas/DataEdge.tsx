import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/react';

export function DataEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  markerEnd,
  data,
  selected,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // Explicit (ordering-only) connections are slate, dashed, no label.
  // Data-reference connections (from $stepId.stdout in commands) are cyan.
  const isExplicit = (data as { isExplicit?: boolean } | undefined)?.isExplicit ?? false;
  const strokeColor = selected
    ? '#f59e0b'                          // amber-400 when selected
    : isExplicit ? '#64748b' : '#22d3ee'; // slate-500 vs cyan-400
  const strokeWidth = selected ? 3 : 2;
  const strokeDasharray = isExplicit && !selected ? '6 4' : undefined;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{ stroke: strokeColor, strokeWidth, strokeDasharray }}
      />
      {label && !isExplicit && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan"
          >
            <span className="bg-slate-900 border border-cyan-500/40 text-cyan-300 text-xs font-mono px-2 py-0.5 rounded-full whitespace-nowrap">
              {String(label)}
            </span>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
