import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { serialize, deserialize } from '../lib/yaml';

export function useYAMLSync() {
  const meta = useWorkflowStore((s) => s.meta);
  const orderedConnectedSteps = useWorkflowStore((s) => s.orderedConnectedSteps);
  // YAML only contains connected steps in chain order; lone nodes are excluded
  const workflowFile = useMemo(
    () => ({ ...meta, steps: orderedConnectedSteps }),
    [meta, orderedConnectedSteps],
  );
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow);

  const [yamlText, setYamlText] = useState(() => serialize(workflowFile));
  const [yamlError, setYamlError] = useState(false);

  // When we set Monaco's value programmatically it fires onChange.
  // This flag suppresses that spurious callback so it doesn't call loadWorkflow.
  const suppressMonacoChange = useRef(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Canvas → YAML: serialize whenever workflowFile changes
  useEffect(() => {
    suppressMonacoChange.current = true;
    setYamlText(serialize(workflowFile));
    setYamlError(false);
    // Monaco onChange fires asynchronously; clear the suppress flag after
    // the current tick so legitimate user edits aren't blocked.
    const timer = setTimeout(() => {
      suppressMonacoChange.current = false;
    }, 50);
    return () => clearTimeout(timer);
  }, [workflowFile]);

  // YAML → Canvas: parse Monaco edits with 400ms debounce
  const handleYamlChange = useCallback(
    (text: string | undefined) => {
      if (suppressMonacoChange.current) return;
      const value = text ?? '';
      setYamlText(value);

      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(() => {
        const parsed = deserialize(value);
        if (parsed) {
          setYamlError(false);
          loadWorkflow(parsed);
        } else {
          setYamlError(true);
        }
      }, 400);
    },
    [loadWorkflow],
  );

  return { yamlText, yamlError, handleYamlChange };
}
