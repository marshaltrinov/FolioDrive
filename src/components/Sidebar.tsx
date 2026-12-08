import React, {useState} from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  Github,
  HardDrive,
  Moon,
  Star,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {DriveAbout, DriveFile, DriveSection} from '../types/drive';
import {formatBytes} from '../utils/format';

interface SidebarProps {
  activeSection: DriveSection;
  activeFolderId: string;
  folders: DriveFile[];
  about: DriveAbout | null;
  theme: 'light' | 'dark';
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectSection: (section: DriveSection) => void;
  onSelectFolder: (folder: DriveFile) => void;
  onTriggerUpload: () => void;
  onOpenNewFolder: () => void;
  onOpenNewNote: () => void;
  onToggleTheme: () => void;
  onOpenDeployGuide: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  activeFolderId,
  folders,
  about,
  theme,
  isOpenMobile,
  onCloseMobile,
  onSelectSection,
  onSelectFolder,
  onTriggerUpload,
  onOpenNewFolder,
  onOpenNewNote,
  onToggleTheme,
  onOpenDeployGuide,
}) => {
  const [foldersExpanded, setFoldersExpanded] = useState(true);

  const usageBytes = Number(about?.storageQuota?.usage || 0);
  const limitBytes = Number(about?.storageQuota?.limit || 0);
  const usagePercent =
    limitBytes > 0 ? Math.min(100, Math.round((usageBytes / limitBytes) * 100)) : 0;

  const navItems: {id: DriveSection; label: string; icon: React.ReactNode}[] = [
    {id: 'all', label: 'All App Files', icon: <HardDrive className="w-4 h-4" />},
    {id: 'starred', label: 'Starred', icon: <Star className="w-4 h-4" />},
    {id: 'recent', label: 'Recent', icon: <Clock className="w-4 h-4" />},
    {id: 'trash', label: 'Trash', icon: <Trash2 className="w-4 h-4" />},
  ];

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-[260px] shrink-0">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
          FolioDrive
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Creation Actions */}
      <div className="p-4 space-y-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onTriggerUpload();
            onCloseMobile();
          }}
          className="w-full h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Files</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenNewFolder();
              onCloseMobile();
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Folder</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenNewNote();
              onCloseMobile();
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav className="space-y-1" aria-label="Primary sections">
          {navItems.map((item) => {
            const isActive =
              activeSection === item.id &&
              (item.id !== 'all' || activeFolderId === 'root');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Folders */}
        <div>
          <button
            type="button"
            onClick={() => setFoldersExpanded((prev) => !prev)}
            className="w-full px-3 py-1.5 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <span>Folders</span>
            {foldersExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {foldersExpanded && (
            <div className="mt-1 space-y-0.5">
              {folders.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-400 dark:text-slate-500">
                  No app folders yet
                </p>
              ) : (
                folders.map((folder) => {
                  const isFolderActive =
                    activeSection === 'all' && activeFolderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => {
                        onSelectFolder(folder);
                        onCloseMobile();
                      }}
                      className={`w-full h-8 px-3 rounded-lg flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                        isFolderActive
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {isFolderActive ? (
                        <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{folder.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Storage Quota & Footer Controls */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        {about?.storageQuota && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Drive storage</span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {limitBytes > 0 ? `${usagePercent}%` : formatBytes(usageBytes)}
              </span>
            </div>
            {limitBytes > 0 && (
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                  style={{width: `${usagePercent}%`}}
                />
              </div>
            )}
            <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {formatBytes(usageBytes)}
              {limitBytes > 0 ? ` of ${formatBytes(limitBytes)} used` : ' used'}
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onOpenDeployGuide();
              onCloseMobile();
            }}
            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Github className="w-3.5 h-3.5 shrink-0" />
            <span>GitHub Pages</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:block h-full shrink-0">{content}</aside>

      {/* Mobile slide-over */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
