import type { LintIssue } from '../../hooks/useWorkflowRunner';

type Props = {
  status: 'running' | 'done' | 'error';
  output?: string;
  error?: string;
  warnings?: LintIssue[];
  onDismiss: () => void;
};

export function RunPanel({ status, output, error, warnings = [], onDismiss }: Props) {
  const isActive = status === 'running';

  return (
    <div className="shrink-0 border-t border-slate-700 bg-slate-900 flex flex-col" style={{ height: warnings.length > 0 ? 260 : 200 }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700 shrink-0">
        {isActive && (
          <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        )}
        {status === 'done' && (
          <span className="inline-block w-2 h-2 rounded-full bg-cyan-400" />
        )}
        {status === 'error' && (
          <span className="inline-block w-2 h-2 rounded-full bg-red-400" />
        )}
        <span className="text-xs font-medium text-slate-400 flex-1">
          {status === 'running' && 'Workflow running — waiting for agent response…'}
          {status === 'done' && 'Workflow complete'}
          {status === 'error' && 'Workflow error'}
        </span>
        {!isActive && (
          <button
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
            onClick={onDismiss}
          >
            ✕ Dismiss
          </button>
        )}
      </div>

      {/* Lint warnings */}
      {warnings.length > 0 && (
        <div className="shrink-0 border-b border-slate-700 px-3 py-2 space-y-1.5 max-h-24 overflow-y-auto">
          {warnings.map((w, i) => (
            <div key={i} className="flex gap-2 text-xs">
              <span className="text-yellow-400 shrink-0">⚠</span>
              <div>
                <span className="text-yellow-300">{w.message}</span>
                {w.suggestion && (
                  <div className="text-slate-500 mt-0.5">{w.suggestion}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-xs">
        {isActive && (
          <span className="text-slate-500 italic">Agent is processing the workflow…</span>
        )}
        {status === 'done' && output && (
          <pre className="text-slate-300 whitespace-pre-wrap leading-relaxed">{output}</pre>
        )}
        {status === 'error' && (
          <pre className="text-red-400 whitespace-pre-wrap">{error}</pre>
        )}
      </div>
    </div>
  );
}
