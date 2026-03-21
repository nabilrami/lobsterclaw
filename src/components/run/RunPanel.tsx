type Props = {
  status: 'running' | 'done' | 'error';
  output?: string;
  error?: string;
  onDismiss: () => void;
};

export function RunPanel({ status, output, error, onDismiss }: Props) {
  const isActive = status === 'running';

  return (
    <div className="shrink-0 border-t border-slate-700 bg-slate-900 flex flex-col" style={{ height: 200 }}>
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
