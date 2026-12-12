import React from 'react';
import { X } from 'lucide-react';
import { INSTRUMENT_LABELS } from '../services/musicEngine';
import type { AppSettings, InstrumentId, MusicMode, ScaleId } from '../types/music';
import { SCALES } from '../utils/pitchMapping';

interface InstrumentSelectorProps {
  open: boolean;
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
}

const MODES: Array<{ id: MusicMode; label: string; desc: string }> = [
  { id: 'free_play', label: 'Free Play', desc: 'Independent free air melodies & sustain' },
  { id: 'melody', label: 'Melody Mode', desc: 'Quantized scale steps for clean melodies' },
  { id: 'guitar', label: 'Guitar Mode', desc: 'Karplus-Strong plucked guitar dynamics' },
  { id: 'synth', label: 'Synth Mode', desc: 'Continuous pitch glide & ambient sweep' },
];

const INSTRUMENTS = Object.entries(INSTRUMENT_LABELS) as Array<[InstrumentId, string]>;
const SCALE_OPTIONS = Object.values(SCALES);

export const InstrumentSelector: React.FC<InstrumentSelectorProps> = ({
  open,
  settings,
  onUpdate,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Music Mode, Instrument, and Scale"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0b1120] p-5 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-lg font-bold text-white">
            Sound & Playing Mode
          </h2>
          <button
            type="button"
            aria-label="Close Sound and Mode Selector"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 Playing Modes */}
        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-400">Playing Mode</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {MODES.map((m) => {
              const active = settings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    const patch: Partial<AppSettings> = { mode: m.id };
                    if (
                      m.id === 'guitar' &&
                      !settings.instrument.includes('guitar')
                    ) {
                      patch.instrument = 'acoustic_guitar';
                    } else if (m.id === 'synth' && settings.instrument.includes('guitar')) {
                      patch.instrument = 'synth';
                    }
                    onUpdate(patch);
                  }}
                  className={`min-h-[56px] rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <p className="text-sm font-semibold">{m.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{m.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 7 Instruments */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-slate-400">Instrument</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {INSTRUMENTS.map(([id, label]) => {
              const active = settings.instrument === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdate({ instrument: id })}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-fuchsia-400 bg-fuchsia-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Musical Scale */}
        <div className="mt-5">
          <label
            htmlFor="instrument-scale-select"
            className="block text-xs font-semibold text-slate-400"
          >
            Musical Scale
          </label>
          <select
            id="instrument-scale-select"
            value={settings.scaleId}
            onChange={(e) => onUpdate({ scaleId: e.target.value as ScaleId })}
            className="mt-2 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#060911] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
          >
            {SCALE_OPTIONS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
        >
          Done
        </button>
      </div>
    </div>
  );
};
