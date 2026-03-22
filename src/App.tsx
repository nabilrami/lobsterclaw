import { useState, useCallback } from 'react';
import { Toolbar } from './components/toolbar/Toolbar';
import { WorkflowCanvas } from './components/canvas/WorkflowCanvas';
import { Sidebar } from './components/sidebar/Sidebar';
import { YAMLPanel } from './components/yaml-panel/YAMLPanel';
import { RunPanel } from './components/run/RunPanel';
import { useWorkflowRunner } from './hooks/useWorkflowRunner';

const MIN_PANEL = 180;
const MAX_PANEL = 700;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/** Returns a mousedown handler that resizes a panel by dragging.
 *  direction: 'shrink-right' → dragging right shrinks the panel (right-side panel)
 *             'grow-right'   → dragging right grows the panel (right-side panel, right handle)
 */
function useResizeHandle(
  width: number,
  setWidth: (w: number) => void,
  direction: 'shrink-right' | 'grow-right' = 'shrink-right',
) {
  return useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = width;

      const onMove = (ev: MouseEvent) => {
        const delta = ev.clientX - startX;
        const next = direction === 'shrink-right'
          ? startWidth - delta   // drag right → panel shrinks
          : startWidth + delta;  // drag right → panel grows
        setWidth(clamp(next, MIN_PANEL, MAX_PANEL));
      };

      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };

      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [width, setWidth, direction],
  );
}

export default function App() {
  const [sidebarWidth, setSidebarWidth] = useState(288); // w-72
  const [yamlWidth, setYamlWidth] = useState(320);       // w-80

  const onSidebarHandleDown = useResizeHandle(sidebarWidth, setSidebarWidth, 'shrink-right');
  const onYamlHandleDown = useResizeHandle(yamlWidth, setYamlWidth, 'shrink-right');

  const { runState, run, stop, dismiss } = useWorkflowRunner();
  const isRunning = runState.status === 'running';
  const showPanel = runState.status !== 'idle';

  return (
    <div className="flex flex-col h-screen bg-slate-950 overflow-hidden">
      <Toolbar isRunning={isRunning} onRun={run} onStop={stop} />
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Canvas — takes remaining space */}
        <div className="flex-1 overflow-hidden min-w-[240px]">
          <WorkflowCanvas />
        </div>

        {/* Drag handle: canvas | sidebar */}
        <DragHandle onMouseDown={onSidebarHandleDown} />

        {/* Sidebar */}
        <div className="shrink-0 overflow-hidden" style={{ width: sidebarWidth }}>
          <Sidebar />
        </div>

        {/* Drag handle: sidebar | yaml */}
        <DragHandle onMouseDown={onYamlHandleDown} />

        {/* YAML panel */}
        <div className="shrink-0 overflow-hidden" style={{ width: yamlWidth }}>
          <YAMLPanel />
        </div>
      </div>

      {/* Run output panel — slides in at the bottom */}
      {showPanel && (
        <RunPanel
          status={runState.status as 'running' | 'done' | 'error'}
          output={'output' in runState ? runState.output : undefined}
          error={'message' in runState ? runState.message : undefined}
          warnings={'warnings' in runState ? runState.warnings : undefined}
          onDismiss={dismiss}
        />
      )}
    </div>
  );
}

function DragHandle({ onMouseDown }: { onMouseDown: (e: React.MouseEvent) => void }) {
  return (
    <div
      className="w-1 shrink-0 bg-slate-700 hover:bg-cyan-500 cursor-col-resize transition-colors duration-150 active:bg-cyan-400"
      onMouseDown={onMouseDown}
      title="Drag to resize"
    />
  );
}
