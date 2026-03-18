import { type ParsedLlm, serializeLlmCommand } from '../../lib/commandParser';
import { FieldLabel } from '../ui/FieldLabel';

type Props = {
  parsed: ParsedLlm;
  onChange: (command: string) => void;
};

const textareaCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500 resize-none';

export function LlmCommandForm({ parsed, onChange }: Props) {
  const emit = (patch: Partial<ParsedLlm>) =>
    onChange(serializeLlmCommand({ ...parsed, ...patch }));

  return (
    <div className="space-y-3">
      {/* Prompt */}
      <label className="block">
        <FieldLabel
          label="Prompt"
          required
          tip="The text prompt sent directly to the LLM. Use $stepId.stdout to inject output from a previous step into the prompt. Results are cached by lobster."
        />
        <textarea
          className={textareaCls + ' min-h-[100px]'}
          value={parsed.prompt}
          onChange={(e) => emit({ prompt: e.target.value })}
          placeholder="Enter the LLM prompt..."
          spellCheck={false}
          rows={6}
        />
      </label>

      {/* Extra flags */}
      {parsed.extra && (
        <details>
          <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-400">
            Additional flags
          </summary>
          <textarea
            className={textareaCls + ' mt-2 min-h-[48px] font-mono text-xs'}
            value={parsed.extra}
            onChange={(e) => emit({ extra: e.target.value })}
            spellCheck={false}
            rows={3}
          />
        </details>
      )}
    </div>
  );
}
