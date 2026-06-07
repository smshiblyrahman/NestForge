import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { File, Folder, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useGenerationStore, GeneratedFile } from '../store/generationStore';

// File type icons by extension
function FileIcon({ filename }: { filename: string }) {
  const ext = filename.split('.').pop();
  const colors: Record<string, string> = {
    ts: '#3b82f6',
    spec: '#f59e0b',
    json: '#10b981',
    md: '#94a3b8',
  };

  const color = filename.includes('.spec.') ? colors.spec : (colors[ext || ''] || '#7c3aed');

  return (
    <div
      style={{
        width: '16px',
        height: '16px',
        borderRadius: '3px',
        background: `${color}22`,
        border: `1px solid ${color}44`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <File size={9} color={color} />
    </div>
  );
}

function ValidationIcon({ validated }: { validated: boolean }) {
  return validated ? (
    <CheckCircle size={13} color="var(--success)" />
  ) : (
    <Clock size={13} color="var(--text-muted)" />
  );
}

// Group files by directory
function groupFiles(files: GeneratedFile[]): Map<string, GeneratedFile[]> {
  const groups = new Map<string, GeneratedFile[]>();

  for (const file of files) {
    const parts = file.filename.split('/');
    const dir = parts.length > 1 ? parts[0] : '__root__';
    if (!groups.has(dir)) groups.set(dir, []);
    groups.get(dir)!.push(file);
  }

  return groups;
}

interface FileRowProps {
  file: GeneratedFile;
  isActive: boolean;
  onClick: () => void;
  delay: number;
}

function FileRow({ file, isActive, onClick, delay }: FileRowProps) {
  const basename = file.filename.split('/').pop() || file.filename;

  return (
    <motion.button
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay }}
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '7px 12px',
        width: '100%',
        background: isActive ? 'rgba(124, 58, 237, 0.12)' : 'transparent',
        border: `1px solid ${isActive ? 'rgba(124, 58, 237, 0.3)' : 'transparent'}`,
        borderRadius: 'var(--radius-sm)',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'all 0.15s',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.8125rem',
        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = 'var(--bg-glass)';
          e.currentTarget.style.color = 'var(--text-primary)';
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = 'var(--text-secondary)';
        }
      }}
    >
      <FileIcon filename={basename} />
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {basename}
      </span>
      <ValidationIcon validated={file.validated} />
    </motion.button>
  );
}

export function FileTree() {
  const { files, activeFile, setActiveFile, status } = useGenerationStore();
  const groups = groupFiles(files);
  const isGenerating = status === 'parsing' || status === 'retry' || status === 'pending';

  if (files.length === 0 && !isGenerating) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '200px',
          gap: '12px',
          color: 'var(--text-muted)',
        }}
      >
        <Folder size={36} strokeWidth={1} />
        <p style={{ fontSize: '0.875rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Generated files will appear here
        </p>
      </div>
    );
  }

  let fileIndex = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px' }}>
      {/* Show skeleton loading rows during generation */}
      {isGenerating && files.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '4px' }}>
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: '32px', borderRadius: 'var(--radius-sm)', animationDelay: `${i * 0.1}s` }}
            />
          ))}
        </div>
      )}

      {/* File groups */}
      {Array.from(groups.entries()).map(([dir, dirFiles]) => (
        <div key={dir} style={{ marginBottom: '4px' }}>
          {dir !== '__root__' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px 3px',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              <Folder size={12} />
              {dir}/
            </div>
          )}

          {dirFiles.map((file) => {
            const delay = fileIndex++ * 0.04;
            return (
              <FileRow
                key={file.filename}
                file={file}
                isActive={activeFile?.filename === file.filename}
                onClick={() => setActiveFile(file)}
                delay={delay}
              />
            );
          })}
        </div>
      ))}

      {/* Stats footer */}
      {files.length > 0 && (
        <div
          style={{
            marginTop: '8px',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            padding: '8px 12px 4px',
          }}
        >
          <span>{files.length} files</span>
          <span style={{ color: 'var(--success)' }}>
            {files.filter((f) => f.validated).length} validated
          </span>
        </div>
      )}
    </div>
  );
}
