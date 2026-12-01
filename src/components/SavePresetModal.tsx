import React, { useState } from 'react';

interface SavePresetModalProps {
  isOpen: boolean;
  defaultDevice: string;
  onClose: () => void;
  onSave: (title: string) => void;
}

export const SavePresetModal: React.FC<SavePresetModalProps> = ({
  isOpen,
  defaultDevice,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave(trimmed);
    setTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/80 backdrop-blur-xl"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-preset-title"
    >
      <div
        className="relative w-full max-w-sm rounded-xl glass-panel-cyan p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-[10px] text-[#00f0ff] uppercase tracking-widest block">
              DSP Vault Snapshot
            </span>
            <h3 id="save-preset-title" className="font-display text-lg font-bold text-[#e2e2ea]">
              Save Custom EQ Preset
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#b9cacb] hover:text-[#e2e2ea] hover:bg-white/10 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="preset-name-input" className="font-mono text-[11px] text-[#b9cacb] uppercase">
              Preset Title
            </label>
            <input
              id="preset-name-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Late Night Studio Reference"
              autoFocus
              className="w-full h-11 px-4 rounded-xl glass-inner border border-[#00f0ff]/30 text-[#e2e2ea] placeholder:text-[#849495] text-sm focus:outline-none focus:border-[#00f0ff]"
            />
          </div>
          <p className="font-mono text-[10px] text-[#849495]">
            Target Hardware: <span className="text-[#00dbe9]">{defaultDevice}</span>
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full glass-pill text-[#b9cacb] hover:text-[#e2e2ea] font-mono text-[11px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-4 py-2 rounded-full bg-[#00f0ff] text-[#002022] font-mono text-[11px] font-bold shadow-[0_0_12px_rgba(0,240,255,0.4)] hover:brightness-110 disabled:opacity-40 cursor-pointer"
            >
              Save to My Presets
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
