import React, { useMemo, useState } from 'react';

// --- Tiny domain types ---
interface PromptSpec {
  id: string;
  bpm: number;
  key: string;
  swing: number; // 0–60
  styles: string[];
  vibe: string[];
  instrumentation: string[];
  structure: 'Verse-Chorus' | 'AABA' | 'Jam' | 'Intro-Groove-Break-Outro';
  dsl?: string; // Pattern DSL for melodic line (16-step)
  drums?: string; // 16-step K/S/H triplet notation e.g., K:x... S..x. H:xxxx...
  notes?: string; // free-form extra guidance
  createdAt: string;
}

// --- FUNK preset data ---
const FUNK_STYLES = [
  'Classic Funk',
  'P-Funk',
  'G-Funk',
  'Funk Rock',
  'Nu-Disco',
  'Boogie',
  'Afro-Funk',
  'Jazz-Funk',
];

const FUNK_VIBE = [
  'tight pocket',
  'syncopated grooves',
  'sticky clav',
  'wah-wah rhythm guitar',
  'slap bass accents',
  'brass stabs',
  'call-and-response',
  'party crowd energy',
  'gritty tape feel',
  'clean, modern polish',
];

const INSTRUMENTS = [
  'Slap Bass',
  'Clavinet',
  'Wah Guitar',
  'Rhodes',
  'Horn Section',
  'Talkbox/Voice Synth',
  'Analog Drumkit',
  'Congas/Cowbell',
  'Synth Strings',
];

const STRUCTURES: PromptSpec['structure'][] = [
  'Verse-Chorus',
  'AABA',
  'Jam',
  'Intro-Groove-Break-Outro',
];

const KEYS = [
  'E minor',
  'A minor',
  'G minor',
  'D minor',
  'C minor',
  'F minor',
  'B minor',
  'E Dorian',
  'A Dorian',
];

// --- Helpers ---
const nowIso = () => new Date().toISOString();
const rid = () => Math.random().toString(36).slice(2, 10);

// Simple 16-step DSL validator: tokens separated by spaces
const NOTE_RE = /^(?:[A-G](?:#|b)?[0-8]|\.|-|_|!|\?)$/;
function validateDSL(dsl: string): { ok: boolean; reason?: string } {
  const parts = dsl.trim().split(/\s+/).filter(Boolean);
  if (parts.length !== 16) return { ok: false, reason: `16-step required, got ${parts.length}` };
  for (const p of parts) {
    if (!NOTE_RE.test(p)) return { ok: false, reason: `Invalid token: ${p}` };
  }
  return { ok: true };
}

// Drum pattern tiny language: K:/S:/H: each 16 chars of x or .
function validateDrums(s: string): { ok: boolean; reason?: string } {
  const mK = s.match(/K:([x.]{16})/i);
  const mS = s.match(/S:([x.]{16})/i);
  const mH = s.match(/H:([x.]{16})/i);
  if (!mK || !mS || !mH) return { ok: false, reason: 'Requires K:/S:/H: with 16 steps each' };
  return { ok: true };
}

// Some pre-baked funk grooves
const PRESET_DSL = {
  bass_1: 'E2 . E2 _ . . G2 _ _ . A2 . . _ G2 _',
  bass_2: 'E2 ! . . _ G2 . A2 _ . . G2 _ E2 _ .',
};
const PRESET_DRUMS = {
  groove_1: 'K:x..x..x...x..x. S:..x...x...x...x. H:xxxxxxxxxxxxxxxx',
  groove_2: 'K:x...x...x.x...x. S:..x...x...x...x. H:xx.xx.xx.xx.xx.xx',
};

function randomPick<T>(arr: T[], n: number) {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function buildPrompt(spec: Omit<PromptSpec, 'id' | 'createdAt'>) {
  const tags = spec.styles.join(', ');
  const vibe = spec.vibe.join(', ');
  const inst = spec.instrumentation.join(', ');
  const header = `[Style: ${tags}] [Key: ${spec.key}] [BPM: ${spec.bpm}] [Swing: ${spec.swing}%]`;
  const body = [
    `Vibe: ${vibe}.`,
    `Instrumentation: ${inst}.`,
    `Structure: ${spec.structure}.`,
    spec.dsl ? `Pattern DSL (bass/melody 16-step): ${spec.dsl}` : undefined,
    spec.drums ? `Drums 16-step (K/S/H): ${spec.drums}` : undefined,
    spec.notes ? `Notes: ${spec.notes}` : undefined,
  ]
    .filter(Boolean)
    .join('\n');
  return `${header}\n${body}`.trim();
}

export default function FunkPromptMVP() {
  const [bpm, setBpm] = useState(98);
  const [key, setKey] = useState(KEYS[0]);
  const [swing, setSwing] = useState(12);
  const [selStyles, setSelStyles] = useState<string[]>(['Classic Funk', 'P-Funk']);
  const [vibe, setVibe] = useState<string[]>(['tight pocket', 'wah-wah rhythm guitar', 'brass stabs']);
  const [inst, setInst] = useState<string[]>(['Slap Bass', 'Clavinet', 'Wah Guitar', 'Analog Drumkit']);
  const [structure, setStructure] = useState<PromptSpec['structure']>('Verse-Chorus');
  const [dsl, setDsl] = useState(PRESET_DSL.bass_1);
  const [drums, setDrums] = useState(PRESET_DRUMS.groove_1);
  const [notes, setNotes] = useState(
    'Keep the bass ghost notes and leave space on beat 2-and; avoid over-quantizing.'
  );

  const [out, setOut] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const dslCheck = useMemo(() => (dsl ? validateDSL(dsl) : { ok: true }), [dsl]);
  const drumCheck = useMemo(() => (drums ? validateDrums(drums) : { ok: true }), [drums]);

  function toggle<T>(v: T, arr: T[], set: (s: T[]) => void) {
    set(arr.includes(v as any) ? arr.filter(x => x !== v) : [...arr, v as any]);
  }

  function randomize() {
    setBpm(90 + Math.floor(Math.random() * 21));
    setKey(randomPick(KEYS, 1)[0]);
    setSwing([8, 10, 12, 14, 16, 18, 22][Math.floor(Math.random() * 7)]);
    setSelStyles(randomPick(FUNK_STYLES, 2));
    setVibe(randomPick(FUNK_VIBE, 3));
    setInst(randomPick(INSTRUMENTS, 4));
    setStructure(randomPick(STRUCTURES, 1)[0]);
    setDsl(Math.random() > 0.5 ? PRESET_DSL.bass_1 : PRESET_DSL.bass_2);
    setDrums(Math.random() > 0.5 ? PRESET_DRUMS.groove_1 : PRESET_DRUMS.groove_2);
    setNotes('Syncopate 16th-note ghost notes; leave drum fill for bar 4.');
    setOut('');
    setErr(null);
  }

  function generate() {
    const spec: Omit<PromptSpec, 'id' | 'createdAt'> = {
      bpm,
      key,
      swing,
      styles: selStyles,
      vibe,
      instrumentation: inst,
      structure,
      dsl,
      drums,
      notes,
    };
    const d1 = dsl ? validateDSL(dsl) : { ok: true };
    const d2 = drums ? validateDrums(drums) : { ok: true };
    if (!d1.ok) return setErr(`DSL Error: ${d1.reason}`);
    if (!d2.ok) return setErr(`Drums Error: ${d2.reason}`);
    setErr(null);
    setOut(buildPrompt(spec));
  }

  function copyOut() {
    navigator.clipboard.writeText(out || '');
  }

  function downloadJSON() {
    const spec: PromptSpec = {
      id: `ps_${rid()}`,
      bpm,
      key,
      swing,
      styles: selStyles,
      vibe,
      instrumentation: inst,
      structure,
      dsl,
      drums,
      notes,
      createdAt: nowIso(),
    };
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${spec.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-6 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h1 className="text-2xl font-bold tracking-tight">FUNK Prompt Generator (MVP)</h1>
          <div className="flex flex-wrap gap-2">
            <button className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700" onClick={randomize}>
              Randomize
            </button>
            <button className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700" onClick={generate}>
              Generate
            </button>
            <button
              className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40"
              disabled={!out}
              onClick={copyOut}
            >
              Copy
            </button>
            <button className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700" onClick={downloadJSON}>
              Export JSON
            </button>
          </div>
        </header>

        <section className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <label className="col-span-1 text-sm opacity-80">
                BPM
                <input
                  type="number"
                  min={70}
                  max={140}
                  value={bpm}
                  onChange={e => setBpm(parseInt(e.target.value || '0'))}
                  className="mt-1 w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2"
                />
              </label>
              <label className="col-span-1 text-sm opacity-80">
                Key
                <select
                  value={key}
                  onChange={e => setKey(e.target.value)}
                  className="mt-1 w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2"
                >
                  {KEYS.map(k => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
              <label className="col-span-1 text-sm opacity-80">
                Swing %
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={swing}
                  onChange={e => setSwing(parseInt(e.target.value || '0'))}
                  className="mt-1 w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2"
                />
              </label>
            </div>

            <div>
              <div className="text-sm mb-1 opacity-80">Styles</div>
              <div className="flex flex-wrap gap-2">
                {FUNK_STYLES.map(s => (
                  <button
                    key={s}
                    onClick={() => toggle(s, selStyles, setSelStyles)}
                    className={`px-3 py-1 rounded-full border ${selStyles.includes(s) ? 'bg-emerald-600/20 border-emerald-500' : 'bg-neutral-900 border-neutral-700'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm mb-1 opacity-80">Vibe tags</div>
              <div className="flex flex-wrap gap-2">
                {FUNK_VIBE.map(s => (
                  <button
                    key={s}
                    onClick={() => toggle(s, vibe, setVibe)}
                    className={`px-3 py-1 rounded-full border ${vibe.includes(s) ? 'bg-fuchsia-600/20 border-fuchsia-500' : 'bg-neutral-900 border-neutral-700'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm mb-1 opacity-80">Instrumentation</div>
              <div className="flex flex-wrap gap-2">
                {INSTRUMENTS.map(s => (
                  <button
                    key={s}
                    onClick={() => toggle(s, inst, setInst)}
                    className={`px-3 py-1 rounded-full border ${inst.includes(s) ? 'bg-sky-600/20 border-sky-500' : 'bg-neutral-900 border-neutral-700'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm opacity-80">
                Structure
                <select
                  value={structure}
                  onChange={e => setStructure(e.target.value as any)}
                  className="mt-1 w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2"
                >
                  {STRUCTURES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm opacity-80">
                Pattern DSL (16-step) — allowed tokens: C4/G#2/.,-,_,!,?
                <textarea
                  value={dsl}
                  onChange={e => setDsl(e.target.value)}
                  rows={3}
                  className={`mt-1 w-full bg-neutral-900 border rounded-xl p-2 ${dslCheck.ok ? 'border-neutral-800' : 'border-red-500'}`}
                ></textarea>
              </label>
              {!dslCheck.ok && <p className="text-xs text-red-400 mt-1">{dslCheck.reason}</p>}
            </div>

            <div>
              <label className="text-sm opacity-80">
                Drums 16-step (K/S/H) — e.g., K:x..x..x...x..x. S:..x...x...x...x. H:xxxxxxxxxxxxxxxx
                <textarea
                  value={drums}
                  onChange={e => setDrums(e.target.value)}
                  rows={3}
                  className={`mt-1 w-full bg-neutral-900 border rounded-xl p-2 ${drumCheck.ok ? 'border-neutral-800' : 'border-red-500'}`}
                ></textarea>
              </label>
              {!drumCheck.ok && <p className="text-xs text-red-400 mt-1">{drumCheck.reason}</p>}
            </div>

            <div>
              <label className="text-sm opacity-80">
                Notes (optional)
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={3}
                  className="mt-1 w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2"
                ></textarea>
              </label>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">Output</h2>
            {err && <span className="text-sm text-red-400">{err}</span>}
          </div>
          <pre className="bg-neutral-900 border border-neutral-800 rounded-xl p-3 text-sm whitespace-pre-wrap min-h-[120px]">
            {out || '(Press Generate to produce a FUNK prompt…)'}
          </pre>
        </section>

        <footer className="text-xs opacity-60">
          FUNK Prompt Generator MVP • 16-step DSL & K/S/H drum micro-language • {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
