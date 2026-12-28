import { Castle, ChevronRight } from 'lucide-react';

export default function PalaceEntry() {
  return (
    <a href="/palace" className="mx-auto mb-5 flex w-full max-w-xl items-center gap-3 rounded-2xl border px-4 py-3 text-left transition hover:brightness-110 focus-visible:outline focus-visible:outline-amber-300"
      style={{ background: 'linear-gradient(115deg,#073e32,#135446)', borderColor: '#bc9c58', color: '#fffaf0', textDecoration: 'none' }}>
      <Castle aria-hidden size={30} color="#f7d88d" className="shrink-0" />
      <span className="flex-1">
        <strong className="block text-base">3D-дворец</strong>
        <span className="block text-xs text-emerald-50">Шахматы, гонки и воздушный бой</span>
      </span>
      <ChevronRight aria-hidden color="#f7d88d" className="shrink-0" />
    </a>
  );
}
