import React, { useState } from 'react';
import { Download, Copy, Check } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { useGenerationStore } from '../store/generationStore';

interface DownloadButtonProps {
  /** If set, shows copy button for a single file's content */
  singleFile?: boolean;
}

export function DownloadButton({ singleFile }: DownloadButtonProps) {
  const { files, activeFile, result } = useGenerationStore();
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const downloadZip = async () => {
    if (!files.length) return;
    setDownloading(true);

    try {
      const zip = new JSZip();
      const moduleName = result?.moduleName?.toLowerCase() || 'module';
      const folder = zip.folder(`src/${moduleName}`)!;

      for (const file of files) {
        // Handle nested paths (e.g. dto/create-auth.dto.ts)
        const parts = file.filename.split('/');
        if (parts.length > 1) {
          const subFolder = folder.folder(parts.slice(0, -1).join('/'))!;
          subFolder.file(parts[parts.length - 1], file.content);
        } else {
          folder.file(file.filename, file.content);
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      saveAs(blob, `nestforge-${moduleName}.zip`);
    } finally {
      setDownloading(false);
    }
  };

  const copyFile = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      {/* Download zip */}
      <button
        onClick={downloadZip}
        disabled={!files.length || downloading}
        className="btn btn-primary"
        style={{ fontSize: '0.875rem', padding: '10px 18px' }}
        id="download-zip-btn"
      >
        <Download size={15} />
        {downloading ? 'Packaging...' : `Download Zip (${files.length} files)`}
      </button>

      {/* Copy current file */}
      {singleFile && activeFile && (
        <button
          onClick={copyFile}
          className="btn btn-ghost"
          style={{ fontSize: '0.875rem', padding: '10px 14px' }}
          id="copy-file-btn"
        >
          {copied ? (
            <>
              <Check size={14} color="var(--success)" />
              <span style={{ color: 'var(--success)' }}>Copied!</span>
            </>
          ) : (
            <>
              <Copy size={14} />
              Copy File
            </>
          )}
        </button>
      )}
    </div>
  );
}
