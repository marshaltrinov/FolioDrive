import React, {useState} from 'react';
import {
  CheckSquare,
  Download,
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  FolderInput,
  FolderOpen,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Square,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {DriveFile, DriveSection, ViewMode} from '../types/drive';
import {
  formatBytes,
  formatDate,
  getHumanFileType,
  isAudioMime,
  isFolder,
  isImageMime,
  isPdfMime,
  isPreviewableText,
  isVideoMime,
} from '../utils/format';

interface FileExplorerProps {
  files: DriveFile[];
  viewMode: ViewMode;
  section: DriveSection;
  isLoading: boolean;
  hasSearchOrFilter: boolean;
  selectedIds: Set<string>;
  activePreviewId: string | null;
  onToggleSelect: (fileId: string) => void;
  onToggleSelectAll: () => void;
  onOpenItem: (file: DriveFile) => void;
  onDownload: (file: DriveFile) => void;
  onToggleStar: (file: DriveFile) => void;
  onRequestRename: (file: DriveFile) => void;
  onRequestMove: (file: DriveFile) => void;
  onRequestTrash: (file: DriveFile) => void;
  onRequestRestore: (file: DriveFile) => void;
  onRequestDeletePermanent: (file: DriveFile) => void;
  onTriggerUpload: () => void;
  onOpenNewNote: () => void;
  onClearFilters: () => void;
}

function FileTypeIcon({file, className = 'w-5 h-5'}: {file: DriveFile; className?: string}) {
  if (isFolder(file)) {
    return <Folder className={`${className} text-blue-600 dark:text-blue-400`} />;
  }
  if (isImageMime(file.mimeType)) {
    return <FileImage className={`${className} text-emerald-600 dark:text-emerald-400`} />;
  }
  if (isPdfMime(file.mimeType)) {
    return <FileText className={`${className} text-red-600 dark:text-red-400`} />;
  }
  if (isVideoMime(file.mimeType)) {
    return <FileVideo className={`${className} text-amber-600 dark:text-amber-400`} />;
  }
  if (isAudioMime(file.mimeType)) {
    return <FileAudio className={`${className} text-sky-600 dark:text-sky-400`} />;
  }
  if (file.mimeType.includes('spreadsheet') || file.mimeType === 'text/csv') {
    return <FileSpreadsheet className={`${className} text-emerald-600 dark:text-emerald-400`} />;
  }
  if (isPreviewableText(file)) {
    return <FileCode2 className={`${className} text-slate-600 dark:text-slate-300`} />;
  }
  if (file.mimeType.includes('zip') || file.mimeType.includes('compressed')) {
    return <FileArchive className={`${className} text-amber-600 dark:text-amber-400`} />;
  }
  return <File className={`${className} text-slate-500 dark:text-slate-400`} />;
}

function GridThumbnail({file}: {file: DriveFile}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showThumb = Boolean(file.thumbnailLink) && !imgFailed && !isFolder(file);

  if (showThumb) {
    return (
      <div className="h-32 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 overflow-hidden flex items-center justify-center">
        <img
          src={file.thumbnailLink}
          alt={file.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="h-32 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 flex flex-col items-center justify-center gap-2">
      <FileTypeIcon file={file} className="w-8 h-8" />
      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {getHumanFileType(file)}
      </span>
    </div>
  );
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  files,
  viewMode,
  section,
  isLoading,
  hasSearchOrFilter,
  selectedIds,
  activePreviewId,
  onToggleSelect,
  onToggleSelectAll,
  onOpenItem,
  onDownload,
  onToggleStar,
  onRequestRename,
  onRequestMove,
  onRequestTrash,
  onRequestRestore,
  onRequestDeletePermanent,
  onTriggerUpload,
  onOpenNewNote,
  onClearFilters,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (isLoading) {
    if (viewMode === 'grid') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({length: 8}).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3 animate-pulse"
            >
              <div className="h-32 rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {Array.from({length: 7}).map((_, idx) => (
          <div key={idx} className="h-11 px-4 flex items-center gap-4 animate-pulse">
            <div className="w-4 h-4 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-3.5 w-1/3 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-3 w-20 rounded bg-slate-100 dark:bg-slate-800 ml-auto" />
          </div>
        ))}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-16 text-center flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-400">
          <FolderOpen className="w-6 h-6" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {hasSearchOrFilter
              ? 'No matching app files'
              : section === 'trash'
                ? 'Trash is empty'
                : section === 'starred'
                  ? 'No starred files yet'
                  : 'This app folder is empty'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            {hasSearchOrFilter
              ? 'Try clearing your search query or switching file type filters.'
              : section === 'trash'
                ? 'Files you move to trash appear here until restored or permanently deleted.'
                : 'FolioDrive shows only files and folders created or uploaded through this workspace. Drag and drop files anywhere or create a note to get started.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {hasSearchOrFilter ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Clear Search & Filters
            </button>
          ) : section !== 'trash' ? (
            <>
              <button
                type="button"
                onClick={onTriggerUpload}
                className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Files</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewNote}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Create Markdown Note
              </button>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  const allSelected = files.length > 0 && files.every((f) => selectedIds.has(f.id));

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {files.map((file) => {
          const isSelected = selectedIds.has(file.id);
          const isActivePreview = activePreviewId === file.id;
          const menuOpen = openMenuId === file.id;

          return (
            <div
              key={file.id}
              className={`group relative rounded-xl border bg-white dark:bg-slate-900 p-3.5 transition-colors ${
                isSelected || isActivePreview
                  ? 'border-blue-500 dark:border-blue-500 bg-blue-50/30 dark:bg-blue-950/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Selection checkbox + Menu trigger */}
              <div className="flex items-center justify-between mb-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSelect(file.id)}
                  aria-label={`Select ${file.name}`}
                  className={`p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer ${
                    isSelected ? 'text-blue-600 dark:text-blue-400' : ''
                  }`}
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>

                <div className="flex items-center gap-1">
                  {file.starred && !file.trashed && (
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                  )}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === file.id ? null : file.id))
                      }
                      aria-label={`Actions for ${file.name}`}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {menuOpen && (
                      <div
                        onMouseLeave={() => setOpenMenuId(null)}
                        className="absolute right-0 mt-1 w-44 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-1 z-20 text-xs"
                      >
                        {!file.trashed ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onOpenItem(file);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {isFolder(file) ? 'Open folder' : 'Preview'}
                            </button>
                            {!isFolder(file) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onDownload(file);
                                }}
                                className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Download
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onToggleStar(file);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {file.starred ? 'Remove star' : 'Star item'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onRequestRename(file);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onRequestMove(file);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              Move to folder
                            </button>
                            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onRequestTrash(file);
                              }}
                              className="w-full px-3 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                              Move to trash
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onRequestRestore(file);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              Restore
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onRequestDeletePermanent(file);
                              }}
                              className="w-full px-3 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                              Delete permanently
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenItem(file)}
                className="w-full text-left space-y-2.5 cursor-pointer focus-visible:outline-none"
              >
                <GridThumbnail file={file} />
                <div>
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {file.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1 truncate">
                    <span>{getHumanFileType(file)}</span>
                    {!isFolder(file) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatBytes(file.size)}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDate(file.modifiedTime)}
                    </span>
                  </p>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  /* List View: High-Density Data Table */
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[640px]">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900">
            <th className="w-10 px-4 py-2.5">
              <button
                type="button"
                onClick={onToggleSelectAll}
                aria-label={allSelected ? 'Deselect all files' : 'Select all files'}
                className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer flex items-center"
              >
                {allSelected ? (
                  <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
              </button>
            </th>
            <th className="py-2.5 pr-4">Name</th>
            <th className="py-2.5 px-3 w-32">Type</th>
            <th className="py-2.5 px-3 w-36">Modified</th>
            <th className="py-2.5 px-3 w-28 text-right">Size</th>
            <th className="py-2.5 pl-3 pr-4 w-44 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {files.map((file) => {
            const isSelected = selectedIds.has(file.id);
            const isActivePreview = activePreviewId === file.id;

            return (
              <tr
                key={file.id}
                className={`h-11 transition-colors ${
                  isSelected || isActivePreview
                    ? 'bg-blue-50/50 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <td className="px-4">
                  <button
                    type="button"
                    onClick={() => onToggleSelect(file.id)}
                    aria-label={`Select ${file.name}`}
                    className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer flex items-center"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </td>
                <td className="pr-4 max-w-[300px]">
                  <button
                    type="button"
                    onClick={() => onOpenItem(file)}
                    className="w-full flex items-center gap-2.5 text-left py-1.5 cursor-pointer group"
                  >
                    <FileTypeIcon file={file} className="w-4 h-4 shrink-0" />
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {file.name}
                    </span>
                    {file.starred && !file.trashed && (
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-current shrink-0" />
                    )}
                  </button>
                </td>
                <td className="px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {getHumanFileType(file)}
                </td>
                <td className="px-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {formatDate(file.modifiedTime)}
                </td>
                <td className="px-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">
                  {isFolder(file) ? '—' : formatBytes(file.size)}
                </td>
                <td className="pl-3 pr-4">
                  <div className="flex items-center justify-end gap-1">
                    {!file.trashed ? (
                      <>
                        {!isFolder(file) && (
                          <button
                            type="button"
                            onClick={() => onDownload(file)}
                            aria-label={`Download ${file.name}`}
                            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleStar(file)}
                          aria-label={
                            file.starred ? `Unstar ${file.name}` : `Star ${file.name}`
                          }
                          className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                            file.starred
                              ? 'text-amber-500'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${file.starred ? 'fill-current' : ''}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestRename(file)}
                          aria-label={`Rename ${file.name}`}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestMove(file)}
                          aria-label={`Move ${file.name}`}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <FolderInput className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestTrash(file)}
                          aria-label={`Move ${file.name} to trash`}
                          className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onRequestRestore(file)}
                          aria-label={`Restore ${file.name}`}
                          className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeletePermanent(file)}
                          aria-label={`Delete ${file.name} permanently`}
                          className="p-1.5 rounded text-red-500 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
