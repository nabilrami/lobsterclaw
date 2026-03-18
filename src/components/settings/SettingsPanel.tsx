import { useState, useEffect } from 'react';

type Settings = {
  openclawUrl: string;
  openclawToken: string;
};

const STORAGE_KEY = 'lobsterclaw_settings';

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { openclawUrl: 'http://localhost:18789', openclawToken: '' };
}

type Props = { onClose: () => void };

export function SettingsPanel({ onClose }: Props) {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    onClose();
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Drawer */}
      <div className="relative z-10 w-80 h-full bg-slate-900 border-l border-slate-700 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
          <h2 className="text-sm font-semibold text-slate-200">Settings</h2>
          <button
            className="text-slate-400 hover:text-slate-200 transition-colors text-lg leading-none"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <h3 className="text-xs text-slate-400 uppercase tracking-wider mb-3">
              openclaw Connection
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Used in future versions to run workflows directly from the editor.
            </p>

            <label className="block mb-3">
              <span className="text-xs text-slate-400 block mb-1">Server URL</span>
              <input
                type="text"
                className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                value={settings.openclawUrl}
                onChange={(e) => setSettings((s) => ({ ...s, openclawUrl: e.target.value }))}
                placeholder="http://localhost:18789"
              />
            </label>

            <label className="block">
              <span className="text-xs text-slate-400 block mb-1">Auth Token</span>
              <input
                type="password"
                className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                value={settings.openclawToken}
                onChange={(e) => setSettings((s) => ({ ...s, openclawToken: e.target.value }))}
                placeholder="your-auth-token"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-slate-700">
            <h3 className="text-xs text-slate-400 uppercase tracking-wider mb-3">About</h3>
            <p className="text-xs text-slate-500">
              LobsterClaw v0.1.0 — Visual editor for{' '}
              <a href="https://github.com/openclaw/lobster" className="text-cyan-400 hover:underline" target="_blank" rel="noreferrer">
                lobster
              </a>{' '}
              workflows.
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Open source — MIT license.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-700">
          <button
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium py-2 rounded transition-colors"
            onClick={save}
          >
            Save settings
          </button>
        </div>
      </div>
    </div>
  );
}
