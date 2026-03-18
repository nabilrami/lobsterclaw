import { useRef, useCallback } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { deserialize } from '../lib/yaml';

export function useFileImport() {
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow);
  const inputRef = useRef<HTMLInputElement>(null);

  const openFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        const workflow = deserialize(text);
        if (workflow) {
          loadWorkflow(workflow);
        } else {
          alert('Invalid lobster workflow YAML. Make sure the file has a `steps:` array.');
        }
        // Reset input so the same file can be re-imported
        if (inputRef.current) inputRef.current.value = '';
      };
      reader.readAsText(file);
    },
    [loadWorkflow],
  );

  return { inputRef, openFilePicker, handleFileChange };
}
