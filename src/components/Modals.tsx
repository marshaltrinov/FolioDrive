import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Folder,
  Github,
  Loader2,
  X,
} from 'lucide-react';
import {ConfirmActionState, DriveFile} from '../types/drive';
import {
  getConfiguredAuthDomain,
  getConfiguredProjectId,
} from '../services/driveAuth';

/* 1. Explicit Safety Confirmation Dialog (Mandatory for all mutations/deletes) */
interface ConfirmDialogProps {
  state: ConfirmActionState | null;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  state,
  isBusy,
  onCancel,
  onConfirm,
}) => {
  if (!state || !state.isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              state.isDestructive
                ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900'
                : 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-dialog-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              {state.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {state.description}
            </p>
          </div>
        </div>

        {state.files.length > 0 && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 max-h-36 overflow-y-auto space-y-1">
            {state.files.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate"
              >
                {item.name}
              </div>
            ))}
            {state.files.length > 8 && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                And {state.files.length - 8} more item(s)
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className={`h-9 px-4 rounded-lg text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
              state.isDestructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{state.confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. New Folder / Rename Dialog */
interface NameInputDialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  initialValue: string;
  confirmLabel: string;
  placeholder: string;
  isBusy?: boolean;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

export const NameInputDialog: React.FC<NameInputDialogProps> = ({
  isOpen,
  title,
  description,
  initialValue,
  confirmLabel,
  placeholder,
  isBusy = false,
  onCancel,
  onSubmit,
}) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSubmit(value.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {description && (
          <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
        )}

        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoFocus
          className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!value.trim() || isBusy}
            className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

/* 3. Create New Note Modal */
interface NewNoteModalProps {
  isOpen: boolean;
  isBusy: boolean;
  onCancel: () => void;
  onSubmit: (name: string, content: string, mimeType: string) => void;
}

export const NewNoteModal: React.FC<NewNoteModalProps> = ({
  isOpen,
  isBusy,
  onCancel,
  onSubmit,
}) => {
  const [name, setName] = useState('Untitled.md');
  const [format, setFormat] = useState<'md' | 'txt'>('md');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('Untitled.md');
      setFormat('md');
      setContent('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFormatChange = (next: 'md' | 'txt') => {
    setFormat(next);
    const base = name.replace(/\.(md|txt)$/i, '') || 'Untitled';
    setName(`${base}.${next}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const mimeType = format === 'md' ? 'text/markdown' : 'text/plain';
    onSubmit(name.trim(), content, mimeType);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Create New Note in Google Drive
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Filename"
            className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => handleFormatChange('md')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                format === 'md'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Markdown
            </button>
            <button
              type="button"
              onClick={() => handleFormatChange('txt')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                format === 'txt'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Plain Text
            </button>
          </div>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your note content..."
          rows={8}
          className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim() || isBusy}
            className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save to Drive</span>
          </button>
        </div>
      </form>
    </div>
  );
};

/* 4. Move to Folder Picker Modal */
interface MoveFolderModalProps {
  isOpen: boolean;
  itemsToMove: DriveFile[];
  folders: DriveFile[];
  currentFolderId: string;
  onCancel: () => void;
  onConfirmMove: (targetFolderId: string, targetFolderName: string) => void;
}

export const MoveFolderModal: React.FC<MoveFolderModalProps> = ({
  isOpen,
  itemsToMove,
  folders,
  currentFolderId,
  onCancel,
  onConfirmMove,
}) => {
  const [selectedId, setSelectedId] = useState<string>('root');

  useEffect(() => {
    if (isOpen) {
      setSelectedId('root');
    }
  }, [isOpen]);

  if (!isOpen || itemsToMove.length === 0) return null;

  const movingIds = new Set(itemsToMove.map((i) => i.id));
  const availableFolders = folders.filter((f) => !movingIds.has(f.id));

  const targetName =
    selectedId === 'root'
      ? 'My App Files (Root)'
      : availableFolders.find((f) => f.id === selectedId)?.name || 'Selected Folder';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Move {itemsToMove.length} item{itemsToMove.length > 1 ? 's' : ''}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Choose a destination folder for{' '}
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {itemsToMove.length === 1
              ? itemsToMove[0].name
              : `${itemsToMove.length} selected items`}
          </span>
          .
        </p>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
          <button
            type="button"
            onClick={() => setSelectedId('root')}
            disabled={currentFolderId === 'root'}
            className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
              selectedId === 'root'
                ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-2">
              <Folder className="w-4 h-4 shrink-0" />
              <span>My App Files (Root)</span>
            </span>
            {currentFolderId === 'root' && (
              <span className="text-[11px] text-slate-400">Current</span>
            )}
          </button>

          {availableFolders.map((folder) => {
            const isCurrent = folder.id === currentFolderId;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setSelectedId(folder.id)}
                disabled={isCurrent}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  selectedId === folder.id
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Folder className="w-4 h-4 shrink-0" />
                  <span className="truncate">{folder.name}</span>
                </span>
                {isCurrent && (
                  <span className="text-[11px] text-slate-400 shrink-0">Current</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirmMove(selectedId, targetName)}
            disabled={selectedId === currentFolderId}
            className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
};

/* 5. GitHub Pages Deployment Guide Modal */
interface GitHubPagesGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GitHubPagesGuideModal: React.FC<GitHubPagesGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  if (!isOpen) return null;

  const projectId = getConfiguredProjectId();
  const authDomain = getConfiguredAuthDomain();

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-800 dark:text-slate-100">
              <Github className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                GitHub Pages Deployment Setup
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Static build pipeline and domain allowlisting checklist
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
            <h4 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
              1. Enable GitHub Actions Pages Source
            </h4>
            <p className="text-xs leading-relaxed">
              This repository includes <span className="font-mono text-slate-800 dark:text-slate-200">.github/workflows/deploy.yml</span> and automatic <span className="font-mono text-slate-800 dark:text-slate-200">VITE_BASE_PATH</span> configuration. Push to <span className="font-mono">main</span>, then open your repository&apos;s <strong>Settings → Pages → Source</strong> and select <strong>GitHub Actions</strong>.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
            <h4 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
              2. Authorize Your GitHub Pages Domain
            </h4>
            <p className="text-xs leading-relaxed">
              Google Sign-In requires your live <span className="font-mono">username.github.io</span> host to be listed under <strong>Authentication → Settings → Authorized domains</strong> in Firebase Console for project <span className="font-mono text-slate-900 dark:text-slate-100">{projectId}</span> (Auth domain: <span className="font-mono">{authDomain}</span>).
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <code className="text-[11px] font-mono px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex-1 truncate">
                https://console.firebase.google.com/project/{projectId}/authentication/settings
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    'fb',
                    `https://console.firebase.google.com/project/${projectId}/authentication/settings`
                  )
                }
                className="h-8 px-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === 'fb' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
            <h4 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
              3. Local Build Check
            </h4>
            <p className="text-xs leading-relaxed">
              Test the exact GitHub Pages subpath bundle locally before pushing:
            </p>
            <div className="flex items-center justify-between gap-2">
              <code className="text-[11px] font-mono px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex-1 truncate">
                VITE_BASE_PATH=&quot;/foliodrive/&quot; npm run build
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText('cmd', 'VITE_BASE_PATH="/foliodrive/" npm run build')
                }
                className="h-8 px-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === 'cmd' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
