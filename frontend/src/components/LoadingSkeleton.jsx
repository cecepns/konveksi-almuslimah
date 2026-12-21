import React from 'react';
import { Inbox } from 'lucide-react';

export function TableSkeleton({ rows = 5, cols = 6 }) {
  return (
    <div className="animate-pulse space-y-3 py-4">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div key={cIdx} className="h-5 bg-slate-200 rounded-md" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bg-white rounded-2xl border border-slate-100 p-4 animate-pulse space-y-4">
          <div className="h-48 bg-slate-200 rounded-xl" />
          <div className="h-4 bg-slate-200 rounded w-3/4" />
          <div className="h-3 bg-slate-200 rounded w-1/2" />
          <div className="h-9 bg-slate-200 rounded-xl w-full" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title = 'Belum ada data', description = 'Data yang Anda cari belum tersedia.', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-4 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
      <div className="p-3.5 rounded-2xl bg-white shadow-sm border border-slate-100 text-slate-400 mb-3">
        <Inbox className="w-8 h-8" />
      </div>
      <h4 className="text-base font-bold text-slate-800">{title}</h4>
      <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
