import React, {useEffect, useState} from 'react';
import {
  Check,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  FolderInput,
  Loader2,
  Maximize2,
  Pencil,
  RotateCcw,
  RotateCw,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {DriveFile} from '../types/drive';
import {fetchDriveFileBlob, fetchDriveFileText} from '../services/driveApi';
import {
  formatBytes,
  formatDateTime,
  getHumanFileType,
  getWorkspaceExportMime,
  isAudioMime,
  isEditableText,
  isGoogleWorkspaceMime,
  isImageMime,
  isPdfMime,
  isPreviewableText,
  isVideoMime,
} from '../utils/format';

interface FilePreviewerProps {
  file: DriveFile | null;
  accessToken: string | null;
  onClose: () => void;
  onDownload: (file: DriveFile) => void;
  onToggleStar: (file: DriveFile) => void;
  onRequestRename: (file: DriveFile) => void;
  onRequestMove: (file: DriveFile) => void;
  onRequestTrash: (file: DriveFile) => void;
  onRequestRestore: (file: DriveFile) => void;
  onRequestDeletePermanent: (file: DriveFile) => void;
  onRequestSaveContent: (file: DriveFile, newContent: string) => void;
  onAuthExpired: () => void;
}

export const FilePreviewer: React.FC<FilePreviewerProps> = ({
  file,
  accessToken,
  onClose,
  onDownload,
  onToggleStar,
  onRequestRename,
  onRequestMove,
  onRequestTrash,
  onRequestRestore,
  onRequestDeletePermanent,
  onRequestSaveContent,
  onAuthExpired,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);

  useEffect(() => {
    setIsEditing(false);
    setDraftText('');
    setZoom(100);
    setRotation(0);
    setError(null);
    setTextContent(null);

    if (!file || !accessToken) {
      setBlobUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    const loadPreview = async () => {
      const workspaceExport = getWorkspaceExportMime(file.mimeType);
      const canLoadText =
        isPreviewableText(file) || workspaceExport?.mode === 'text';
      const canLoadBlob =
        isImageMime(file.mimeType) ||
        isPdfMime(file.mimeType) ||
        isAudioMime(file.mimeType) ||
        isVideoMime(file.mimeType) ||
        workspaceExport?.mode === 'pdf';

      if (!canLoadText && !canLoadBlob) {
        setBlobUrl(null);
        setLoading(false);
        return;
      }

      // Skip excessively large inline previews (>25MB) to keep browser responsive
      const byteSize = Number(file.size || 0);
      if (byteSize > 25 * 1024 * 1024 && !isVideoMime(file.mimeType) && !isAudioMime(file.mimeType)) {
        setError('File exceeds 25 MB inline preview limit. Use Download to open locally.');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        if (canLoadText) {
          const text = await fetchDriveFileText(
            accessToken,
            file.id,
            workspaceExport?.exportMime
          );
          if (!cancelled) {
            setTextContent(text);
            setDraftText(text);
          }
        } else if (canLoadBlob) {
          const blob = await fetchDriveFileBlob(
            accessToken,
            file.id,
            workspaceExport?.exportMime
          );
          if (!cancelled) {
            createdUrl = URL.createObjectURL(blob);
            setBlobUrl(createdUrl);
          }
        }
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof Error && err.name === 'DriveUnauthorizedError') {
          onAuthExpired();
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load preview.');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPreview();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file?.id, file?.modifiedTime, accessToken]);

  if (!file) return null;

  const editable = isEditableText(file) && !file.trashed;
  const workspaceExport = getWorkspaceExportMime(file.mimeType);
  const showImage =
    isImageMime(file.mimeType) ||
    file.mimeType === 'application/vnd.google-apps.drawing';
  const showPdf =
    isPdfMime(file.mimeType) ||
    file.mimeType === 'application/vnd.google-apps.presentation';
  const showAudio = isAudioMime(file.mimeType);
  const showVideo = isVideoMime(file.mimeType);
  const showText =
    isPreviewableText(file) || workspaceExport?.mode === 'text';

  return (
    <div
      className="fixed inset-y-0 right-0 z-30 w-full sm:w-[480px] lg:w-[540px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      role="dialog"
      aria-label={`Preview ${file.name}`}
    >
      {/* Previewer Header */}
      <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
            {file.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
            <span>{getHumanFileType(file)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatBytes(file.size)}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!file.trashed && (
            <button
              type="button"
              onClick={() => onToggleStar(file)}
              aria-label={file.starred ? 'Remove from starred' : 'Add to starred'}
              className={`h-8 w-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                file.starred
                  ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Star className={`w-4 h-4 ${file.starred ? 'fill-current' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDownload(file)}
            aria-label="Download file"
            className="h-8 w-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close previewer"
            className="h-8 w-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-950 p-5 flex flex-col">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
            <span className="text-sm">Loading preview from Google Drive...</span>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <FileText className="w-8 h-8 text-slate-400" />
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-xs">{error}</p>
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
          </div>
        ) : showImage && blobUrl ? (
          <div className="flex-1 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 25))}
                  aria-label="Zoom out"
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 w-12 text-center">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 25))}
                  aria-label="Zoom in"
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setZoom(100);
                    setRotation(0);
                  }}
                  aria-label="Reset zoom"
                  className="px-2 py-1 rounded text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="Rotate image"
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-auto flex items-center justify-center p-4 min-h-[280px]">
              <img
                src={blobUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain transition-transform duration-150"
                style={{
                  transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                }}
              />
            </div>
          </div>
        ) : showPdf && blobUrl ? (
          <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[420px]">
            <iframe
              src={blobUrl}
              title={`PDF Preview: ${file.name}`}
              className="w-full h-full min-h-[420px] border-0"
            />
          </div>
        ) : showVideo && blobUrl ? (
          <div className="flex-1 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3">
            <video
              src={blobUrl}
              controls
              className="w-full max-h-[420px] rounded-lg"
            />
          </div>
        ) : showAudio && blobUrl ? (
          <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 gap-4">
            <div className="text-sm font-medium text-slate-800 dark:text-slate-100 text-center">
              {file.name}
            </div>
            <audio src={blobUrl} controls className="w-full" />
          </div>
        ) : showText && textContent !== null ? (
          <div className="flex-1 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{isEditing ? 'Editing content' : 'Text preview'}</span>
              </span>
              {editable && (
                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftText(textContent);
                          setIsEditing(false);
                        }}
                        className="px-2.5 py-1 rounded text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestSaveContent(file, draftText)}
                        disabled={draftText === textContent}
                        className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Changes</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {isEditing ? (
              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                aria-label={`Edit ${file.name}`}
                className="flex-1 w-full p-4 font-mono text-xs leading-relaxed bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none resize-none min-h-[320px]"
              />
            ) : (
              <pre className="flex-1 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 overflow-auto whitespace-pre-wrap break-words min-h-[280px]">
                {textContent || '(Empty file)'}
              </pre>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-500">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No inline preview available
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                {isGoogleWorkspaceMime(file.mimeType)
                  ? 'Open this Google Workspace file directly in Google Drive.'
                  : 'Download this file to inspect it with a local application.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!isGoogleWorkspaceMime(file.mimeType) && (
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              )}
              {file.webViewLink && (
                <a
                  href={file.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Drive</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Metadata & Actions Footer */}
      <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shrink-0">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Modified</span>
            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5 block">
              {formatDateTime(file.modifiedTime)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Created</span>
            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5 block">
              {formatDateTime(file.createdTime)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!file.trashed ? (
            <>
              <button
                type="button"
                onClick={() => onRequestRename(file)}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Rename</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestMove(file)}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FolderInput className="w-3.5 h-3.5" />
                <span>Move</span>
              </button>
              {file.webViewLink && (
                <a
                  href={file.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Drive Link</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onRequestTrash(file)}
                className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5 whitespace-nowrap ml-auto cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Move to Trash</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onRequestRestore(file)}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestDeletePermanent(file)}
                className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ml-auto cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Permanently</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
