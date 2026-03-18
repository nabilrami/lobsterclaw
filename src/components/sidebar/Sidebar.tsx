import { useWorkflowStore } from '../../store/workflowStore';
import { StepEditor } from './StepEditor';
import { WorkflowMeta } from './WorkflowMeta';

export function Sidebar() {
  const selectedStepId = useWorkflowStore((s) => s.selectedStepId);

  return (
    <div className="h-full flex flex-col bg-slate-900 border-l border-slate-700 overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        {selectedStepId ? (
          <StepEditor stepId={selectedStepId} />
        ) : (
          <WorkflowMeta />
        )}
      </div>
    </div>
  );
}
