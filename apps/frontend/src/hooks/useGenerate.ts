import { useCallback, useRef } from 'react';
import { useGenerationStore, GeneratedFile, SecurityReport } from '../store/generationStore';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function useGenerate() {
  const {
    spec,
    startGeneration,
    addFile,
    setStatus,
    setSecurityReport,
    setResult,
    reset,
  } = useGenerationStore();

  const abortRef = useRef<AbortController | null>(null);

  const generate = useCallback(async () => {
    if (!spec.trim()) return;

    // Cancel any in-progress generation
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    startGeneration();

    try {
      const response = await fetch(`${API_BASE}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          spec,
          outputFormat: 'stream',
          includeTests: true,
          includeSecurityReview: true,
        }),
        signal: abortRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!abortRef.current?.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        let eventType = '';
        let dataLine = '';

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            dataLine = line.slice(6).trim();
          } else if (line === '' && eventType && dataLine) {
            // Parse the SSE event
            try {
              const parsed = JSON.parse(dataLine);
              handleEvent(eventType, parsed);
            } catch {
              // ignore malformed events
            }
            eventType = '';
            dataLine = '';
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setStatus('failed', `Error: ${err.message}`);
    }
  }, [spec, startGeneration, addFile, setStatus, setSecurityReport, setResult]);

  function handleEvent(type: string, event: any) {
    const data = event.data || event;

    switch (type) {
      case 'status':
        setStatus(
          data.status || 'parsing',
          data.message || '',
          data.retryCount,
        );
        break;

      case 'file':
        if (data.file) {
          addFile(data.file as GeneratedFile);
        }
        break;

      case 'security':
        if (data.securityReport) {
          setSecurityReport(data.securityReport as SecurityReport);
        }
        break;

      case 'done':
        setResult(data);
        break;

      case 'error':
        setStatus('failed', data.message || 'Generation failed');
        break;
    }
  }

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    reset();
  }, [reset]);

  return { generate, cancel };
}
