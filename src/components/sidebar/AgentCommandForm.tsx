import { type ParsedAgent, serializeAgentCommand } from '../../lib/commandParser';
import { FieldLabel } from '../ui/FieldLabel';

type Props = {
  parsed: ParsedAgent;
  onChange: (command: string) => void;
};

const inputCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500';
const textareaCls =
  'w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500 resize-none';

export function AgentCommandForm({ parsed, onChange }: Props) {
  const emit = (patch: Partial<ParsedAgent>) =>
    onChange(serializeAgentCommand({ ...parsed, ...patch }));

  return (
    <div className="space-y-3">
      {/* Agent ID */}
      <label className="block">
        <FieldLabel
          label="Agent ID"
          required
          tip="The identifier of the openclaw agent to invoke (e.g. researcher, writer). Must match an agent defined in your openclaw instance."
        />
        <input
          type="text"
          className={inputCls + ' font-mono'}
          value={parsed.agentId}
          onChange={(e) => emit({ agentId: e.target.value })}
          placeholder="researcher"
        />
      </label>

      {/* Message */}
      <label className="block">
        <FieldLabel
          label="Message"
          required
          tip="The prompt or instruction sent to the agent. You can reference previous step output using $stepId.stdout."
        />
        <textarea
          className={textareaCls + ' min-h-[80px]'}
          value={parsed.message}
          onChange={(e) => emit({ message: e.target.value })}
          placeholder="Describe what the agent should do..."
          spellCheck={false}
          rows={4}
        />
      </label>

      {/* Session ID */}
      <label className="block">
        <FieldLabel
          label="Session ID"
          tip="Optional session identifier. Use a fixed value (e.g. blog_run_1) to keep context between runs. Leave blank for a fresh isolated session each time."
        />
        <input
          type="text"
          className={inputCls + ' font-mono'}
          value={parsed.sessionId}
          onChange={(e) => emit({ sessionId: e.target.value })}
          placeholder="Leave blank for a fresh session"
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
