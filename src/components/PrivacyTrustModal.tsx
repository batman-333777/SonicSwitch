import React from 'react';
import { PrivacySettings } from '../types/audio';

interface PrivacyTrustModalProps {
  isOpen: boolean;
  privacy: PrivacySettings;
  deviceMappingsCount: number;
  savedPresetsCount: number;
  onToggleTelemetry: () => void;
  onClose: () => void;
}

export const PrivacyTrustModal: React.FC<PrivacyTrustModalProps> = ({
  isOpen,
  privacy,
  deviceMappingsCount,
  savedPresetsCount,
  onToggleTelemetry,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/80 backdrop-blur-xl"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div
        className="relative w-full max-w-md rounded-2xl glass-panel-cyan p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#00f982]/15 border border-[#00f982]/40 flex items-center justify-center text-[#61ff97]">
              <span
                className="material-symbols-outlined text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                verified_user
              </span>
            </div>
            <div>
              <span className="font-mono text-[10px] text-[#00f0ff] uppercase tracking-widest block">
                Local-First &amp; Trust Plan
              </span>
              <h3 id="privacy-modal-title" className="font-display text-lg font-bold text-[#e2e2ea]">
                Zero Audio Capture Guarantee
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy modal"
            className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#b9cacb] hover:text-[#e2e2ea] hover:bg-white/10 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="glass-inner rounded-xl p-3 border border-white/5 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[#61ff97] text-[18px] mt-0.5 shrink-0">
              mic_off
            </span>
            <div>
              <p className="font-sans text-[13px] font-semibold text-[#e2e2ea]">
                Inline Stream DSP Only
              </p>
              <p className="font-sans text-[12px] text-[#b9cacb] leading-relaxed">
                No microphone permissions are requested, and zero audio buffers are written to disk
                or transmitted over the network.
              </p>
            </div>
          </div>

          <div className="glass-inner rounded-xl p-3 border border-white/5 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[#00f0ff] text-[18px] mt-0.5 shrink-0">
              storage
            </span>
            <div>
              <p className="font-sans text-[13px] font-semibold text-[#e2e2ea]">
                Local-First On-Device Storage
              </p>
              <p className="font-sans text-[12px] text-[#b9cacb] leading-relaxed">
                Full functionality works offline without login. Currently storing{' '}
                <span className="text-[#dbfcff] font-mono tabular-nums">{savedPresetsCount}</span>{' '}
                presets and{' '}
                <span className="text-[#dbfcff] font-mono tabular-nums">{deviceMappingsCount}</span>{' '}
                device smart mappings locally.
              </p>
            </div>
          </div>

          <div className="glass-inner rounded-xl p-3 border border-white/5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-sans text-[13px] font-semibold text-[#e2e2ea]">
                Opt-In Anonymous Diagnostics
              </p>
              <p className="font-sans text-[11px] text-[#849495]">
                Device model popularity &amp; crash traces (off by default)
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={privacy.optInTelemetry}
              aria-label="Toggle opt-in telemetry"
              onClick={onToggleTelemetry}
              className={`w-11 h-6 rounded-full p-1 flex items-center transition-all cursor-pointer shrink-0 ${
                privacy.optInTelemetry
                  ? 'bg-[#00f0ff] justify-end shadow-[0_0_12px_rgba(0,240,255,0.6)]'
                  : 'glass-button justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-[#0c0e13]" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-white/10 font-mono text-[10px] text-[#849495]">
          <span>WEB AUDIO 32-BIT FLOAT / APO READY</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#00f0ff] text-[#002022] font-bold cursor-pointer hover:brightness-110"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
