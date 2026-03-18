import { useWorkflowStore } from '../../store/workflowStore';
import { FieldLabel } from '../ui/FieldLabel';
import { PathInput } from '../ui/PathInput';

export function WorkflowMeta() {
  const meta = useWorkflowStore((s) => s.meta);
  const setMeta = useWorkflowStore((s) => s.setMeta);

  const inputCls =
    'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500';

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
        Workflow
      </h2>

      <div className="space-y-3">
        <label className="block">
          <FieldLabel
            label="Name"
            tip="Unique identifier for this workflow. Used as the filename when downloading the YAML file. Alphanumeric, underscores, and dashes only."
          />
          <input
            type="text"
            className={inputCls}
            value={meta.name ?? ''}
            onChange={(e) => setMeta({ name: e.target.value || undefined })}
            placeholder="my_pipeline"
          />
        </label>

        <label className="block">
          <FieldLabel
            label="Description"
            tip="Human-readable description of what this workflow does. Shown in the openclaw UI and included in the exported YAML."
          />
          <textarea
            className={inputCls + ' resize-none'}
            rows={3}
            value={meta.description ?? ''}
            onChange={(e) => setMeta({ description: e.target.value || undefined })}
            placeholder="Describe what this workflow does…"
          />
        </label>

        <label className="block">
          <FieldLabel
            label="Working Directory (cwd)"
            tip="Default folder where step commands run. Only needed if your commands use relative file paths. Individual steps can override this."
          />
          <PathInput
            value={meta.cwd ?? ''}
            onChange={(v) => setMeta({ cwd: v || undefined })}
            className={inputCls + ' font-mono'}
          />
        </label>
      </div>

      <p className="text-xs text-slate-600 pt-2">
        Click a step node on the canvas to edit it.
      </p>
    </div>
  );
}
