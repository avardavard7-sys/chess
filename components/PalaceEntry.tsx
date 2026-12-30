import { ChevronRight } from 'lucide-react';

export default function PalaceEntry() {
  return (
    <a href="/palace" className="mx-auto mb-5 flex w-full max-w-4xl min-h-32 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition hover:brightness-110 focus-visible:outline focus-visible:outline-amber-300"
      style={{ background: "linear-gradient(90deg,#102e2a 6%,rgba(16,46,42,.94) 38%,rgba(16,46,42,.18) 83%), url('/school/gallery.webp') center / cover", borderColor: '#bc9c58', color: '#fffaf0', textDecoration: 'none' }}>

      <span className="flex-1">
        <strong className="block text-2xl font-serif">3D-дворец</strong>
        <span className="block text-xs text-emerald-50">Шахматы, гонки и воздушный бой</span>
      </span>
      <ChevronRight aria-hidden color="#f7d88d" className="shrink-0 rounded-full bg-emerald-950 p-1" />
    </a>
  );
}
