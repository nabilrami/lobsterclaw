import { useState, useCallback } from 'react';

const STORAGE_KEY = 'lobsterclaw_recent_paths';
const MAX = 8;

function load(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function save(paths: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(paths));
}

export function useRecentPaths() {
  const [recentPaths, setRecentPaths] = useState<string[]>(load);

  const addPath = useCallback((path: string) => {
    const trimmed = path.trim();
    if (!trimmed || trimmed === '.' || trimmed === '/') return;
    setRecentPaths((prev) => {
      const next = [trimmed, ...prev.filter((p) => p !== trimmed)].slice(0, MAX);
      save(next);
      return next;
    });
  }, []);

  return { recentPaths, addPath };
}
