import React from 'react';
import { FolderSearch } from 'lucide-react';

export default function EmptyState({
  title = 'No items found',
  description = 'There are currently no records matching your criteria.',
  icon: Icon = FolderSearch,
  actionText = null,
  onAction = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-full flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-5">{description}</p>
      {actionText && onAction && (
        <button onClick={onAction} className="btn-primary text-xs">
          {actionText}
        </button>
      )}
    </div>
  );
}
