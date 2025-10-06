# Funk Prompt Generator MVP

A lightweight standalone React + Vite + Tailwind project that generates structured FUNK music prompts with:

- Style, vibe, instrumentation chips
- 16-step mini DSL validator for melodic/bass pattern
- 16-step drum micro-language (K:/S:/H:)
- Randomizer / Generate / Copy / JSON export

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Build

```bash
npm run build
npm run preview
```

## Tech Stack
- React 18
- TypeScript
- Vite 5
- TailwindCSS 3

## JSON Spec Shape
```ts
interface PromptSpec {
  id: string;
  bpm: number;
  key: string;
  swing: number; // 0–60
  styles: string[];
  vibe: string[];
  instrumentation: string[];
  structure: 'Verse-Chorus' | 'AABA' | 'Jam' | 'Intro-Groove-Break-Outro';
  dsl?: string;
  drums?: string;
  notes?: string;
  createdAt: string;
}
```

## License
MIT (adapt as needed)
