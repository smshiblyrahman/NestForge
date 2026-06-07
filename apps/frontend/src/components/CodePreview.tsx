import React, { useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useGenerationStore } from '../store/generationStore';
import { Code2 } from 'lucide-react';

export function CodePreview() {
  const { activeFile } = useGenerationStore();

  if (!activeFile) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          gap: '16px',
          color: 'var(--text-muted)',
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
        }}
      >
        <Code2 size={48} strokeWidth={1} />
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', margin: 0 }}>
            Select a file from the tree
          </p>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Generated TypeScript will appear here with full syntax highlighting
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* File header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-elevated)',
        }}
      >
        <div
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: activeFile.validated ? 'var(--success)' : 'var(--text-muted)',
          }}
        />
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.8125rem',
            color: 'var(--text-primary)',
          }}
        >
          {activeFile.filename}
        </span>
        {activeFile.validated && (
          <span
            className="badge badge-success"
            style={{ marginLeft: 'auto', fontSize: '0.6875rem' }}
          >
            ✓ Valid TS
          </span>
        )}
      </div>

      {/* Monaco Editor */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <Editor
          height="100%"
          language="typescript"
          value={activeFile.content}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 22,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            fontLigatures: true,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            renderLineHighlight: 'none',
            selectionHighlight: false,
            padding: { top: 16, bottom: 16 },
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
          }}
          beforeMount={(monaco) => {
            // Use a clean dark theme
            monaco.editor.defineTheme('nestforge-dark', {
              base: 'vs-dark',
              inherit: true,
              rules: [
                { token: 'keyword', foreground: 'a78bfa' },
                { token: 'type', foreground: '67e8f9' },
                { token: 'string', foreground: '86efac' },
                { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
                { token: 'decorator', foreground: 'fbbf24' },
              ],
              colors: {
                'editor.background': '#111128',
                'editor.selectionBackground': '#7c3aed33',
                'editorLineNumber.foreground': '#374151',
                'editorCursor.foreground': '#7c3aed',
              },
            });
            monaco.editor.setTheme('nestforge-dark');
          }}
        />
      </div>
    </div>
  );
}
