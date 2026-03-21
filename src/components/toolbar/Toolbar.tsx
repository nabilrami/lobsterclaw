import { useState } from 'react';
import { useWorkflowStore } from '../../store/workflowStore';
import { SettingsPanel } from '../settings/SettingsPanel';
import { useFileImport } from '../../hooks/useFileImport';

type Props = {
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
};

export function Toolbar({ isRunning, onRun, onStop }: Props) {
  const workflowName = useWorkflowStore((s) => s.meta.name);
  const addStep = useWorkflowStore((s) => s.addStep);
  const resetWorkflow = useWorkflowStore((s) => s.resetWorkflow);
  const steps = useWorkflowStore((s) => s.steps);
  const connectedStepCount = useWorkflowStore((s) => s.orderedConnectedSteps.length);
  const [showSettings, setShowSettings] = useState(false);
  const { inputRef, openFilePicker, handleFileChange } = useFileImport();

  const handleNew = () => {
    if (steps.length === 0 || confirm('Start a new workflow? Unsaved changes will be lost.')) {
      resetWorkflow();
    }
  };

  return (
    <>
      <header className="flex items-center gap-3 px-4 py-2.5 bg-slate-900 border-b border-slate-700 shrink-0">
        {/* Logo / title */}
        <div className="flex items-center gap-2 mr-2">
          <span className="text-lg">🦞</span>
          <span className="text-sm font-bold text-slate-100 tracking-tight">LobsterClaw</span>
        </div>

        {/* Workflow name */}
        <span className="text-xs text-slate-500 font-mono hidden sm:block">
          {workflowName ?? 'untitled'}
        </span>

        <div className="flex-1" />

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            className="text-xs px-3 py-1.5 rounded border border-slate-600 text-slate-300 hover:border-slate-400 hover:text-slate-100 transition-colors"
            onClick={handleNew}
            title="New workflow"
          >
            New
          </button>

          <button
            className="text-xs px-3 py-1.5 rounded bg-cyan-700 hover:bg-cyan-600 text-white font-medium transition-colors"
            onClick={addStep}
            title="Add a new step"
          >
            + Add Step
          </button>

          <button
            className="text-xs px-3 py-1.5 rounded border border-slate-600 text-slate-300 hover:border-slate-400 hover:text-slate-100 transition-colors"
            onClick={openFilePicker}
            title="Import YAML file"
          >
            ↑ Import
          </button>

          {/* Run / Stop */}
          {isRunning ? (
            <button
              className="text-xs px-3 py-1.5 rounded bg-red-700 hover:bg-red-600 text-white font-medium transition-colors flex items-center gap-1.5"
              onClick={onStop}
              title="Stop the running workflow"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-red-300 animate-pulse" />
              Stop
            </button>
          ) : (
            <button
              className={[
                'text-xs px-3 py-1.5 rounded font-medium transition-colors',
                connectedStepCount > 0
                  ? 'bg-green-700 hover:bg-green-600 text-white'
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed',
              ].join(' ')}
              onClick={connectedStepCount > 0 ? onRun : undefined}
              title={connectedStepCount > 0 ? 'Run workflow via openclaw agent' : 'No connected steps to run'}
            >
              ▶ Run
            </button>
          )}

          <button
            className="text-xs px-2 py-1.5 rounded border border-slate-600 text-slate-400 hover:border-slate-400 hover:text-slate-200 transition-colors"
            onClick={() => setShowSettings(true)}
            title="Settings"
          >
            ⚙
          </button>
        </div>
      </header>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".yaml,.yml"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Settings drawer */}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </>
  );
}
