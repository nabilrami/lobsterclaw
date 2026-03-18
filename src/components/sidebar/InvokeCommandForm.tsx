import { type ParsedInvoke, serializeInvokeCommand } from '../../lib/commandParser';
import { FieldLabel } from '../ui/FieldLabel';

type Props = {
  parsed: ParsedInvoke;
  onChange: (command: string) => void;
};

const inputCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-cyan-500';
const textareaCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-cyan-500 resize-none';

export function InvokeCommandForm({ parsed, onChange }: Props) {
  const emit = (patch: Partial<ParsedInvoke>) =>
    onChange(serializeInvokeCommand({ ...parsed, ...patch }));

  return (
    <div className="space-y-3">
      {/* Tool */}
      <label className="block">
        <FieldLabel
          label="Tool name"
          required
          tip="The openclaw tool to call (e.g. gmail, github, slack). Must match a tool registered in your openclaw instance."
        />
        <input
          type="text"
          className={inputCls}
          value={parsed.tool}
          onChange={(e) => emit({ tool: e.target.value })}
          placeholder="gmail"
        />
      </label>

      {/* Action */}
      <label className="block">
        <FieldLabel
          label="Action"
          required
          tip="The specific action to perform on the tool (e.g. search, send, list). Refer to the tool's documentation for available actions."
        />
        <input
          type="text"
          className={inputCls}
          value={parsed.action}
          onChange={(e) => emit({ action: e.target.value })}
          placeholder="search"
        />
      </label>

      {/* Args JSON */}
      <label className="block">
        <FieldLabel
          label="Args JSON"
          tip="A JSON object of arguments passed to the tool action. Use {} for no arguments. You can embed $stepId.stdout references inside string values."
        />
        <textarea
          className={textareaCls + ' min-h-[64px] text-xs'}
          value={parsed.argsJson}
          onChange={(e) => emit({ argsJson: e.target.value })}
          placeholder="{}"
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
            className={textareaCls + ' mt-2 min-h-[48px] text-xs'}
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
