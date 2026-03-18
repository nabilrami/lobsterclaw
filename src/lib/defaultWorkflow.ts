import type { WorkflowFile } from '../types/workflow';

export const DEFAULT_WORKFLOW: WorkflowFile = {
  name: 'my_pipeline',
  description: 'A two-step pipeline example. The researcher step outputs a file path that the writer step reads via $research.stdout.',
  steps: [
    {
      id: 'research',
      name: 'Research step',
      command: [
        'openclaw agent --agent researcher \\',
        '  --message "Research the topic and output the result file path."',
      ].join('\n'),
    },
    {
      id: 'write',
      name: 'Write step',
      command: [
        "RFILE=$(printf '%s' '$research.stdout' | tr -d '\\n\\r')",
        'openclaw agent --agent writer \\',
        '  --message "Read the file at $RFILE and write a blog post."',
      ].join('\n'),
    },
  ],
};
