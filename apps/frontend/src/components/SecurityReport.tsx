import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, Info, AlertCircle, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { useGenerationStore, SecurityAnnotation } from '../store/generationStore';

function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--error)';

  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: '90px', height: '90px' }}>
      <svg width="90" height="90" viewBox="0 0 90 90">
        {/* Background circle */}
        <circle cx="45" cy="45" r="36" fill="none" stroke="var(--border-subtle)" strokeWidth="7" />
        {/* Score arc */}
        <circle
          cx="45"
          cy="45"
          r="36"
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 45 45)"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      {/* Score label */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: '1.25rem', fontWeight: 800, color }}>{score}</span>
        <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', fontWeight: 500 }}>
          /100
        </span>
      </div>
    </div>
  );
}

function AnnotationRow({ ann, index }: { ann: SecurityAnnotation; index: number }) {
  const [expanded, setExpanded] = useState(false);

  const severityConfig = {
    error:   { color: 'var(--error)',   bg: 'rgba(239,68,68,0.08)',   Icon: AlertCircle,   label: 'Error' },
    warning: { color: 'var(--warning)', bg: 'rgba(245,158,11,0.08)', Icon: AlertTriangle, label: 'Warning' },
    info:    { color: 'var(--info)',    bg: 'rgba(6,182,212,0.08)',   Icon: Info,          label: 'Info' },
  };

  const config = severityConfig[ann.severity];
  const IconComp = config.Icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      style={{
        background: config.bg,
        border: `1px solid ${config.color}33`,
        borderRadius: 'var(--radius-sm)',
        overflow: 'hidden',
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 14px',
          width: '100%',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <IconComp size={14} color={config.color} style={{ flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              fontSize: '0.8125rem',
              color: 'var(--text-primary)',
              fontWeight: 500,
              display: 'block',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {ann.message}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {ann.filename}{ann.line ? `:${ann.line}` : ''}
            {ann.rule ? ` · ${ann.rule}` : ''}
          </span>
        </div>
        {expanded ? (
          <ChevronUp size={14} color="var(--text-muted)" />
        ) : (
          <ChevronDown size={14} color="var(--text-muted)" />
        )}
      </button>

      {expanded && ann.suggestion && (
        <div
          style={{
            padding: '10px 14px 12px 38px',
            borderTop: `1px solid ${config.color}22`,
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{ color: config.color }}>Fix: </strong>
          {ann.suggestion}
        </div>
      )}
    </motion.div>
  );
}

export function SecurityReport() {
  const { securityReport } = useGenerationStore();

  if (!securityReport) return null;

  const { score, annotations, summary, fixSuggestions } = securityReport;
  const errors   = annotations.filter((a) => a.severity === 'error');
  const warnings = annotations.filter((a) => a.severity === 'warning');
  const infos    = annotations.filter((a) => a.severity === 'info');

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(securityReport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'security-report.json';
    a.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} color="var(--brand-primary)" />
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Security Review</h3>
        </div>
        <button onClick={exportJSON} className="btn btn-ghost" style={{ fontSize: '0.8125rem', padding: '6px 12px' }}>
          <Download size={13} />
          Export JSON
        </button>
      </div>

      {/* Score + summary row */}
      <div
        style={{
          display: 'flex',
          gap: '20px',
          alignItems: 'center',
          padding: '16px',
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
        }}
      >
        <ScoreRing score={score} />
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {summary}
          </p>
          <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
            {errors.length > 0 && (
              <span className="badge badge-error">{errors.length} error{errors.length !== 1 ? 's' : ''}</span>
            )}
            {warnings.length > 0 && (
              <span className="badge badge-warning">{warnings.length} warning{warnings.length !== 1 ? 's' : ''}</span>
            )}
            {infos.length > 0 && (
              <span className="badge badge-info">{infos.length} info</span>
            )}
            {annotations.length === 0 && (
              <span className="badge badge-success">No issues found</span>
            )}
          </div>
        </div>
      </div>

      {/* Fix suggestions */}
      {fixSuggestions.length > 0 && (
        <div>
          <h4 style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Recommendations
          </h4>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '6px', listStyle: 'none', padding: 0 }}>
            {fixSuggestions.map((fix, i) => (
              <li key={i} style={{ display: 'flex', gap: '8px', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                <span style={{ color: 'var(--brand-primary)', flexShrink: 0 }}>→</span>
                {fix}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Annotations */}
      {annotations.length > 0 && (
        <div>
          <h4 style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Findings ({annotations.length})
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {annotations.map((ann, i) => (
              <AnnotationRow key={i} ann={ann} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
