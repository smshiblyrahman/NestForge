import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { History, Trash2, Clock, CheckCircle, XCircle, ChevronRight, RefreshCw } from 'lucide-react';
import { useHistory, HistoryEntry } from '../hooks/useHistory';
import { useNavigate } from 'react-router-dom';
import { useGenerationStore } from '../store/generationStore';

function StatusBadge({ status }: { status: string }) {
  if (status === 'success') return <span className="badge badge-success"><CheckCircle size={10} /> Success</span>;
  if (status === 'failed') return <span className="badge badge-error"><XCircle size={10} /> Failed</span>;
  return <span className="badge badge-warning">{status}</span>;
}

export function HistoryPage() {
  const { entries, total, loading, error, fetchHistory, deleteEntry } = useHistory();
  const { setSpec } = useGenerationStore();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleReplay = (entry: HistoryEntry) => {
    setSpec(entry.spec);
    navigate('/');
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    await deleteEntry(id);
    setDeleting(null);
  };

  return (
    <div style={{ minHeight: '100vh', padding: '48px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '32px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <History size={24} color="var(--brand-primary)" />
            <div>
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Generation History</h1>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                {total} generation{total !== 1 ? 's' : ''} saved
              </p>
            </div>
          </div>

          <button
            onClick={() => fetchHistory()}
            className="btn btn-ghost"
            disabled={loading}
            style={{ padding: '8px 14px', fontSize: '0.875rem' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              padding: '14px 18px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--error)',
              marginBottom: '20px',
              fontSize: '0.875rem',
            }}
          >
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && entries.length === 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              padding: '60px',
              textAlign: 'center',
            }}
          >
            <History size={48} strokeWidth={1} color="var(--text-muted)" />
            <div>
              <h3 style={{ margin: '0 0 8px', color: 'var(--text-secondary)' }}>No history yet</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                Generate your first module to see it here
              </p>
            </div>
          </div>
        )}

        {/* History list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {entries.map((entry, i) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              style={{
                padding: '20px',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {/* Top row */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.9375rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {entry.moduleName}Module
                    </span>
                    <StatusBadge status={entry.status} />
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.8125rem',
                      color: 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {entry.spec}
                  </p>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                  <button
                    onClick={() => handleReplay(entry)}
                    className="btn btn-ghost"
                    style={{ padding: '7px 12px', fontSize: '0.8125rem' }}
                    title="Replay this spec"
                  >
                    <ChevronRight size={14} />
                    Replay
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    disabled={deleting === entry.id}
                    className="btn btn-danger"
                    style={{ padding: '7px 10px' }}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Stats row */}
              <div
                style={{
                  display: 'flex',
                  gap: '16px',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '10px',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={11} />
                  {new Date(entry.createdAt).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
                <span>{entry.files?.length || 0} files</span>
                {entry.retryCount > 0 && (
                  <span style={{ color: 'var(--warning)' }}>{entry.retryCount} retr{entry.retryCount === 1 ? 'y' : 'ies'}</span>
                )}
                <span>{(entry.durationMs / 1000).toFixed(1)}s</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
