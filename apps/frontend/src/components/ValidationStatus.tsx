import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, RotateCcw, CheckCircle, XCircle, Loader } from 'lucide-react';
import { useGenerationStore, ValidationStatus as ValidationStatusType } from '../store/generationStore';

const STATUS_CONFIG: Record<
  ValidationStatusType,
  { label: string; color: string; icon: React.ReactNode; pulse?: boolean }
> = {
  idle:    { label: 'Ready',           color: 'var(--text-muted)',    icon: <Zap size={14} /> },
  pending: { label: 'Initializing...', color: 'var(--info)',          icon: <Loader size={14} className="animate-spin" />, pulse: true },
  parsing: { label: 'Generating...',   color: 'var(--brand-accent)',  icon: <Loader size={14} className="animate-spin" />, pulse: true },
  retry:   { label: 'Retrying...',     color: 'var(--warning)',       icon: <RotateCcw size={14} className="animate-spin" />, pulse: true },
  success: { label: 'Complete ✓',      color: 'var(--success)',       icon: <CheckCircle size={14} /> },
  failed:  { label: 'Failed',          color: 'var(--error)',         icon: <XCircle size={14} /> },
};

export function ValidationStatus() {
  const { status, statusMessage, retryCount, files } = useGenerationStore();

  if (status === 'idle') return null;

  const config = STATUS_CONFIG[status];
  const isActive = status === 'parsing' || status === 'retry' || status === 'pending';

  return (
    <AnimatePresence>
      <motion.div
        key={status}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2 }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '16px 20px',
          background: 'var(--bg-glass)',
          border: `1px solid ${isActive ? 'rgba(124,58,237,0.3)' : 'var(--border-subtle)'}`,
          borderRadius: 'var(--radius-md)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {/* Status row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Animated dot */}
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: config.color,
                  animation: isActive ? 'pulse-glow 1.5s infinite' : 'none',
                }}
              />
            </div>
            <span style={{ color: config.color, fontSize: '0.875rem', fontWeight: 600 }}>
              {config.label}
            </span>
            {status === 'retry' && (
              <span className="badge badge-warning">
                Attempt {retryCount + 1}/3
              </span>
            )}
          </div>

          {files.length > 0 && (
            <span className="badge badge-purple">
              {files.length} file{files.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Status message */}
        {statusMessage && (
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0 }}>
            {statusMessage}
          </p>
        )}

        {/* Progress bar for active states */}
        {isActive && (
          <div
            style={{
              height: '3px',
              background: 'var(--border-subtle)',
              borderRadius: '2px',
              overflow: 'hidden',
            }}
          >
            <motion.div
              style={{
                height: '100%',
                background: 'var(--brand-gradient)',
                borderRadius: '2px',
              }}
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        )}

        {/* Retry explanation */}
        {status === 'retry' && (
          <div
            style={{
              padding: '10px 12px',
              background: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.2)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8125rem',
              color: 'var(--warning)',
            }}
          >
            <strong>TypeScript errors detected.</strong> Injecting error context into next prompt...
          </div>
        )}

        {/* Success summary */}
        {status === 'success' && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-success">✓ TypeScript valid</span>
            {retryCount > 0 && (
              <span className="badge badge-warning">
                Fixed in {retryCount} {retryCount === 1 ? 'retry' : 'retries'}
              </span>
            )}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
