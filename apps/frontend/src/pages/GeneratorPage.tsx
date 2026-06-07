import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Loader, X, Shield, Code2, FolderTree } from 'lucide-react';
import { SpecInput } from '../components/SpecInput';
import { FileTree } from '../components/FileTree';
import { CodePreview } from '../components/CodePreview';
import { ValidationStatus } from '../components/ValidationStatus';
import { SecurityReport } from '../components/SecurityReport';
import { DownloadButton } from '../components/DownloadButton';
import { useGenerationStore } from '../store/generationStore';
import { useGenerate } from '../hooks/useGenerate';

type Tab = 'code' | 'security';

export function GeneratorPage() {
  const { spec, status, files, securityReport, result } = useGenerationStore();
  const { generate, cancel } = useGenerate();
  const [activeTab, setActiveTab] = useState<Tab>('code');

  const isGenerating = status === 'pending' || status === 'parsing' || status === 'retry';
  const isDone = status === 'success' || status === 'failed';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        padding: '0',
      }}
    >
      {/* ─── Hero Header ─────────────────────────────────── */}
      <header
        style={{
          padding: '48px 48px 32px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'linear-gradient(180deg, rgba(124,58,237,0.05) 0%, transparent 100%)',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'var(--brand-gradient)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-glow)',
                }}
              >
                <Zap size={20} color="#fff" />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.5rem' }}>
                  Nest<span className="gradient-text">Forge</span>
                </h1>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  AI-Powered NestJS Module Generator
                </p>
              </div>
            </div>

            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '1rem',
                maxWidth: '640px',
                margin: 0,
                lineHeight: 1.6,
              }}
            >
              Type a plain-English spec. Watch a complete, typed, wired NestJS module appear in real
              time — controller, service, DTOs, guards, tests, Swagger.
            </p>
          </motion.div>
        </div>
      </header>

      {/* ─── Main Layout ─────────────────────────────────── */}
      <main
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '420px 1fr',
          gap: '0',
          maxWidth: '100%',
          overflow: 'hidden',
        }}
      >
        {/* ── Left Panel: Input + Controls ───────────────── */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            padding: '28px',
            borderRight: '1px solid var(--border-subtle)',
            overflowY: 'auto',
            background: 'rgba(0,0,0,0.1)',
          }}
        >
          <SpecInput />

          {/* Generate / Cancel button */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={isGenerating ? cancel : generate}
              disabled={!spec.trim() && !isGenerating}
              className="btn btn-primary"
              id="generate-btn"
              style={{ flex: 1, justifyContent: 'center', padding: '13px', fontSize: '0.9375rem' }}
            >
              {isGenerating ? (
                <>
                  <Loader size={16} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Zap size={16} />
                  Generate Module
                </>
              )}
            </button>

            {isGenerating && (
              <button onClick={cancel} className="btn btn-ghost" style={{ padding: '13px' }} title="Cancel">
                <X size={16} />
              </button>
            )}
          </div>

          {/* Status */}
          <ValidationStatus />

          {/* Download — show after generation */}
          {isDone && files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <DownloadButton singleFile />
            </motion.div>
          )}

          {/* Duration + stats */}
          {result && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                padding: '12px 16px',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8125rem',
                color: 'var(--text-muted)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Module</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {result.moduleName}Module
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Files</span>
                <span style={{ color: 'var(--text-primary)' }}>{result.files.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Retries</span>
                <span style={{ color: result.retryCount > 0 ? 'var(--warning)' : 'var(--success)' }}>
                  {result.retryCount}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Duration</span>
                <span style={{ color: 'var(--text-primary)' }}>
                  {(result.durationMs / 1000).toFixed(1)}s
                </span>
              </div>
            </motion.div>
          )}

          {/* File tree */}
          {(files.length > 0 || isGenerating) && (
            <div
              className="glass"
              style={{
                flex: 1,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <FolderTree size={14} color="var(--brand-primary)" />
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Generated Files</span>
              </div>
              <div style={{ overflow: 'auto', flex: 1, maxHeight: '320px' }}>
                <FileTree />
              </div>
            </div>
          )}
        </div>

        {/* ── Right Panel: Code + Security ───────────────── */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Tab bar */}
          <div
            style={{
              display: 'flex',
              borderBottom: '1px solid var(--border-subtle)',
              padding: '0 24px',
              background: 'rgba(0,0,0,0.1)',
            }}
          >
            {[
              { id: 'code' as Tab, label: 'Code Preview', Icon: Code2 },
              { id: 'security' as Tab, label: 'Security Review', Icon: Shield },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '14px 16px',
                  background: 'none',
                  border: 'none',
                  borderBottom: `2px solid ${activeTab === id ? 'var(--brand-primary)' : 'transparent'}`,
                  color: activeTab === id ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.875rem',
                  fontWeight: activeTab === id ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  marginBottom: '-1px',
                }}
              >
                <Icon size={14} />
                {label}
                {id === 'security' && securityReport && (
                  <span
                    className={`badge ${securityReport.score >= 80 ? 'badge-success' : securityReport.score >= 60 ? 'badge-warning' : 'badge-error'}`}
                    style={{ fontSize: '0.6875rem', padding: '2px 7px' }}
                  >
                    {securityReport.score}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, overflow: 'auto', padding: activeTab === 'security' ? '24px' : '16px' }}>
            {activeTab === 'code' ? (
              <div style={{ height: 'calc(100vh - 280px)' }}>
                <CodePreview />
              </div>
            ) : (
              <SecurityReport />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
