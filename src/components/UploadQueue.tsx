import React from 'react';
import {AlertCircle, CheckCircle2, Loader2, RotateCw, X} from 'lucide-react';
import {UploadTask} from '../types/drive';
import {formatBytes} from '../utils/format';

interface UploadQueueProps {
  tasks: UploadTask[];
  onRetry: (taskId: string) => void;
  onCancel: (taskId: string) => void;
  onDismiss: (taskId: string) => void;
  onClearCompleted: () => void;
}

export const UploadQueue: React.FC<UploadQueueProps> = ({
  tasks,
  onRetry,
  onCancel,
  onDismiss,
  onClearCompleted,
}) => {
  if (tasks.length === 0) return null;

  const activeCount = tasks.filter(
    (t) => t.status === 'queued' || t.status === 'uploading'
  ).length;
  const completedCount = tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="fixed bottom-4 right-4 z-30 w-88 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
          {activeCount > 0
            ? `Uploading ${activeCount} file${activeCount > 1 ? 's' : ''}`
            : `${completedCount} upload${completedCount === 1 ? '' : 's'} complete`}
        </span>
        {activeCount === 0 && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {tasks.map((task) => (
          <div key={task.id} className="px-4 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                  {task.file.name}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {formatBytes(task.file.size)}
                  {task.status === 'uploading' ? ` · ${task.progress}%` : ''}
                  {task.status === 'error' && task.error ? ` · ${task.error}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {task.status === 'uploading' && (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" />
                    <button
                      type="button"
                      onClick={() => onCancel(task.id)}
                      aria-label={`Cancel ${task.file.name}`}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {task.status === 'done' && (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <button
                      type="button"
                      onClick={() => onDismiss(task.id)}
                      aria-label={`Dismiss ${task.file.name}`}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {task.status === 'error' && (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                    <button
                      type="button"
                      onClick={() => onRetry(task.id)}
                      aria-label={`Retry ${task.file.name}`}
                      className="p-1 rounded text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismiss(task.id)}
                      aria-label={`Dismiss ${task.file.name}`}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {task.status === 'uploading' && (
              <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-150"
                  style={{width: `${task.progress}%`}}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
