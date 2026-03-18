import { useState } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { useYAMLSync } from '../../hooks/useYAMLSync';
import { useWorkflowStore } from '../../store/workflowStore';
import { useMemo } from 'react';

export function YAMLPanel() {
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const { yamlText, yamlError, handleYamlChange } = useYAMLSync();
  const meta = useWorkflowStore((s) => s.meta);
  const orderedConnectedSteps = useWorkflowStore((s) => s.orderedConnectedSteps);
  const workflowFile = useMemo(
    () => ({ ...meta, steps: orderedConnectedSteps }),
    [meta, orderedConnectedSteps],
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(yamlText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    const filename = `${workflowFile.name ?? 'workflow'}.yaml`;
    const blob = new Blob([yamlText], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col bg-slate-900 border-l border-slate-700">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700 shrink-0">
        <span className="text-xs text-slate-400 font-medium flex-1">YAML</span>
        {yamlError && (
          <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 px-1.5 py-0.5 rounded">
            Invalid
          </span>
        )}
        <button
          className={[
            'text-xs px-2 py-0.5 rounded border transition-colors',
            isEditing
              ? 'bg-cyan-600 border-cyan-500 text-white'
              : 'border-slate-600 text-slate-400 hover:border-slate-400 hover:text-slate-200',
          ].join(' ')}
          onClick={() => setIsEditing((v) => !v)}
          title={isEditing ? 'Switch to read-only' : 'Edit YAML directly'}
        >
          {isEditing ? '✏ Editing' : '✏ Edit'}
        </button>
        <button
          className="text-xs px-2 py-0.5 rounded border border-slate-600 text-slate-400 hover:border-slate-400 hover:text-slate-200 transition-colors"
          onClick={handleCopy}
          title="Copy to clipboard"
        >
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
        <button
          className="text-xs px-2 py-0.5 rounded border border-slate-600 text-slate-400 hover:border-slate-400 hover:text-slate-200 transition-colors"
          onClick={handleDownload}
          title="Download YAML file"
        >
          ⬇ Save
        </button>
      </div>

      {/* Monaco editor */}
      <div className={[
        'flex-1 overflow-hidden',
        yamlError ? 'ring-1 ring-red-500/50 ring-inset' : '',
      ].join(' ')}>
        <MonacoEditor
          height="100%"
          language="yaml"
          theme="vs-dark"
          value={yamlText}
          onChange={isEditing ? handleYamlChange : undefined}
          options={{
            readOnly: !isEditing,
            minimap: { enabled: false },
            fontSize: 12,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'off',
            folding: true,
            renderLineHighlight: isEditing ? 'line' : 'none',
            cursorStyle: isEditing ? 'line' : 'line-thin',
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            padding: { top: 8, bottom: 8 },
          }}
        />
      </div>
    </div>
  );
}
