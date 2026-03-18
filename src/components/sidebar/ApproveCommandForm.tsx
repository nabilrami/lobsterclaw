import { type ParsedApprove, serializeApproveCommand } from '../../lib/commandParser';
import { FieldLabel } from '../ui/FieldLabel';

type Props = {
  parsed: ParsedApprove;
  onChange: (command: string) => void;
};

const textareaCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500 resize-none';

export function ApproveCommandForm({ parsed, onChange }: Props) {
  const emit = (patch: Partial<ParsedApprove>) =>
    onChange(serializeApproveCommand({ ...parsed, ...patch }));

  return (
    <div className="space-y-3">
      {/* Prompt */}
      <label className="block">
        <FieldLabel
          label="Approval prompt"
          required
          tip="The message shown to the user when this step pauses and waits for manual approval. Be descriptive so the reviewer knows what they are approving."
        />
        <textarea
          className={textareaCls + ' min-h-[80px]'}
          value={parsed.prompt}
          onChange={(e) => emit({ prompt: e.target.value })}
          placeholder="Please review the output and approve to continue."
          spellCheck={false}
          rows={4}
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
