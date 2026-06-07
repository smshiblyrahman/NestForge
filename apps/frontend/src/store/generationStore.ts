import { create } from 'zustand';

export type ValidationStatus = 'idle' | 'pending' | 'parsing' | 'retry' | 'success' | 'failed';

export interface GeneratedFile {
  filename: string;
  content: string;
  validated: boolean;
}

export interface SecurityAnnotation {
  filename: string;
  line: number;
  severity: 'error' | 'warning' | 'info';
  rule: string;
  message: string;
  suggestion?: string;
}

export interface SecurityReport {
  score: number;
  annotations: SecurityAnnotation[];
  summary: string;
  fixSuggestions: string[];
}

export interface GenerationResult {
  id: string;
  moduleName: string;
  files: GeneratedFile[];
  retryCount: number;
  status: ValidationStatus;
  securityReport?: SecurityReport;
  durationMs: number;
  createdAt: string;
}

interface GenerationState {
  // Input
  spec: string;
  setSpec: (spec: string) => void;

  // Status
  status: ValidationStatus;
  statusMessage: string;
  retryCount: number;

  // Files (stream in progressively)
  files: GeneratedFile[];
  activeFile: GeneratedFile | null;
  setActiveFile: (file: GeneratedFile | null) => void;

  // Result
  result: GenerationResult | null;
  securityReport: SecurityReport | null;

  // Actions
  startGeneration: () => void;
  addFile: (file: GeneratedFile) => void;
  setStatus: (status: ValidationStatus, message?: string, retryCount?: number) => void;
  setSecurityReport: (report: SecurityReport) => void;
  setResult: (result: GenerationResult) => void;
  reset: () => void;
}

export const useGenerationStore = create<GenerationState>((set) => ({
  spec: '',
  setSpec: (spec) => set({ spec }),

  status: 'idle',
  statusMessage: '',
  retryCount: 0,

  files: [],
  activeFile: null,
  setActiveFile: (file) => set({ activeFile: file }),

  result: null,
  securityReport: null,

  startGeneration: () =>
    set({ status: 'pending', statusMessage: 'Starting...', files: [], result: null, securityReport: null, retryCount: 0, activeFile: null }),

  addFile: (file) =>
    set((state) => ({
      files: [...state.files, file],
      activeFile: state.activeFile ?? file, // auto-select first file
    })),

  setStatus: (status, message = '', retryCount) =>
    set((state) => ({
      status,
      statusMessage: message,
      retryCount: retryCount ?? state.retryCount,
    })),

  setSecurityReport: (report) => set({ securityReport: report }),

  setResult: (result) =>
    set({
      result,
      status: result.status as ValidationStatus,
      files: result.files,
      securityReport: result.securityReport,
    }),

  reset: () =>
    set({
      status: 'idle',
      statusMessage: '',
      retryCount: 0,
      files: [],
      activeFile: null,
      result: null,
      securityReport: null,
    }),
}));
