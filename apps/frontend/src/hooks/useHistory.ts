import { useState, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export interface HistoryEntry {
  id: string;
  moduleName: string;
  spec: string;
  retryCount: number;
  status: string;
  durationMs: number;
  createdAt: string;
  files: Array<{ filename: string; content: string; validated: boolean }>;
  securityReport?: object;
}

interface UseHistoryReturn {
  entries: HistoryEntry[];
  total: number;
  loading: boolean;
  error: string | null;
  fetchHistory: (limit?: number, offset?: number) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
}

export function useHistory(): UseHistoryReturn {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async (limit = 20, offset = 0) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/history?limit=${limit}&offset=${offset}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setEntries(data.items || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    try {
      await fetch(`${API_BASE}/history/${id}`, { method: 'DELETE' });
      setEntries((prev) => prev.filter((e) => e.id !== id));
      setTotal((t) => t - 1);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  return { entries, total, loading, error, fetchHistory, deleteEntry };
}
