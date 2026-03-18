import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import type { StepNodeData } from '../../types/workflow';
import { detectCommandType, COMMAND_TYPE_ICON } from '../../types/workflow';
import { useWorkflowStore } from '../../store/workflowStore';

type StepNodeType = Node<StepNodeData, 'stepNode'>;

export function StepNode({ data, selected }: NodeProps<StepNodeType>) {
  const { step, index } = data;
  const deleteStep = useWorkflowStore((s) => s.deleteStep);

  const cmdType = detectCommandType(step.command || '');
  const icon = COMMAND_TYPE_ICON[cmdType];
  const hasApproval = step.approval === true || step.approval === 'required';
  const hasCondition = step.condition != null || step.when != null;

  // Command preview: first non-empty line, max 60 chars
  const cmdPreview = (step.command || '').split('\n').find((l: string) => l.trim()) ?? '';
  const previewText = cmdPreview.length > 60 ? cmdPreview.slice(0, 60) + '…' : cmdPreview;

  return (
    <div
      className={[
        'w-72 bg-slate-800 rounded-lg border transition-all select-none',
        selected
          ? 'border-cyan-400 shadow-lg shadow-cyan-500/20'
          : 'border-slate-600 hover:border-slate-400',
      ].join(' ')}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-cyan-500 !border-slate-900 !w-3 !h-3"
      />

      {/* Header */}
      <div className="drag-handle flex items-center gap-2 px-3 py-2 cursor-grab active:cursor-grabbing border-b border-slate-700">
        <span className="text-slate-500 text-xs font-mono tabular-nums w-5 shrink-0">
          {String(Number(index) + 1).padStart(2, '0')}
        </span>
        <span className="text-slate-200 text-sm font-medium truncate flex-1">
          {step.id}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {hasApproval && (
            <span className="text-xs bg-orange-500/20 text-orange-300 border border-orange-500/40 px-1.5 py-0.5 rounded-full">
              APPROVAL
            </span>
          )}
          {hasCondition && (
            <span className="text-xs bg-purple-500/20 text-purple-300 border border-purple-500/40 px-1.5 py-0.5 rounded-full">
              COND
            </span>
          )}
          <button
            className="text-slate-600 hover:text-red-400 transition-colors ml-1 text-xs leading-none p-0.5"
            onClick={(e) => {
              e.stopPropagation();
              deleteStep(step.id);
            }}
            title="Delete step"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="px-3 py-2">
        {step.name && (
          <p className="text-slate-400 text-xs mb-1 truncate">{String(step.name)}</p>
        )}
        <p className="text-slate-300 text-xs font-mono flex items-start gap-1.5">
          <span className="shrink-0 mt-0.5">{icon}</span>
          <span className="truncate text-slate-400">
            {previewText || <em className="text-slate-600">empty command</em>}
          </span>
        </p>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-cyan-500 !border-slate-900 !w-3 !h-3"
      />
    </div>
  );
}
