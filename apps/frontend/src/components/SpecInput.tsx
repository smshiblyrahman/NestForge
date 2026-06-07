import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wand2, ChevronDown, Sparkles } from 'lucide-react';
import { useGenerationStore } from '../store/generationStore';

const PRESET_SPECS = [
  {
    label: 'JWT Auth',
    emoji: '🔐',
    spec: 'create a user authentication module with JWT, refresh tokens, and role-based guards (admin, user, moderator)',
  },
  {
    label: 'Product Catalogue',
    emoji: '🛍️',
    spec: 'create a product catalogue module with CRUD, pagination, slug-based routing, and Stripe price IDs',
  },
  {
    label: 'Order Management',
    emoji: '📦',
    spec: 'create an order management module with status tracking (pending, processing, shipped, delivered, cancelled), order items, and total calculation',
  },
  {
    label: 'Notifications',
    emoji: '🔔',
    spec: 'create a notifications module with email and in-app notifications, read/unread status, and notification preferences per user',
  },
  {
    label: 'User Management',
    emoji: '👥',
    spec: 'create a user management module with profile CRUD, avatar upload, role management, and soft delete',
  },
];

export function SpecInput() {
  const { spec, setSpec, status } = useGenerationStore();
  const [showPresets, setShowPresets] = useState(false);
  const isGenerating = status === 'pending' || status === 'parsing' || status === 'retry';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Label */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <label
          htmlFor="spec-input"
          style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}
        >
          Module Specification
        </label>
        <button
          onClick={() => setShowPresets(!showPresets)}
          className="btn btn-ghost"
          style={{ fontSize: '0.8125rem', padding: '6px 12px' }}
          disabled={isGenerating}
        >
          <Sparkles size={14} />
          Examples
          <ChevronDown
            size={14}
            style={{
              transform: showPresets ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s',
            }}
          />
        </button>
      </div>

      {/* Preset gallery */}
      <AnimatePresence>
        {showPresets && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '12px',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {PRESET_SPECS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => {
                    setSpec(preset.spec);
                    setShowPresets(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.8125rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    fontFamily: 'var(--font-sans)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--brand-primary)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <span>{preset.emoji}</span>
                  {preset.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Textarea */}
      <div style={{ position: 'relative' }}>
        <textarea
          id="spec-input"
          className="input"
          value={spec}
          onChange={(e) => setSpec(e.target.value)}
          placeholder="Describe the NestJS module you want to generate...

e.g. 'create a user authentication module with JWT, refresh tokens, and role-based guards'"
          style={{
            minHeight: '160px',
            fontSize: '0.9375rem',
            lineHeight: '1.7',
            paddingRight: '48px',
            resize: 'vertical',
          }}
          disabled={isGenerating}
        />

        {/* Magic wand icon */}
        <div
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            color: spec.trim() ? 'var(--brand-primary)' : 'var(--text-muted)',
            transition: 'color 0.2s',
          }}
        >
          <Wand2 size={18} />
        </div>
      </div>

      {/* Character count */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
        }}
      >
        <span>{spec.length > 0 ? `${spec.length} characters` : 'Describe any NestJS module in plain English'}</span>
        <span style={{ color: spec.length > 1800 ? 'var(--warning)' : 'var(--text-muted)' }}>
          {spec.length}/2000
        </span>
      </div>
    </div>
  );
}
