import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronRight,
  FolderInput,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  BreadcrumbItem,
  ConfirmActionState,
  DriveAbout,
  DriveFile,
  DriveSection,
  FileTypeFilter,
  SortOption,
  UploadTask,
  ViewMode,
} from './types/drive';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/driveAuth';
import {
  createDriveFolder,
  createTextFile,
  deleteDriveFilePermanently,
  DriveUnauthorizedError,
  fetchDriveFileBlob,
  getDriveAbout,
  listDriveFiles,
  listDriveFolders,
  updateDriveFileContent,
  updateDriveFileMetadata,
  uploadDriveFile,
} from './services/driveApi';
import {getFileCategory, getWorkspaceExportMime, isFolder} from './utils/format';
import {AuthLanding} from './components/AuthLanding';
import {Sidebar} from './components/Sidebar';
import {FileExplorer} from './components/FileExplorer';
import {FilePreviewer} from './components/FilePreviewer';
import {UploadQueue} from './components/UploadQueue';
import {GoogleSignInButton} from './components/GoogleSignInButton';
import {
  ConfirmDialog,
  GitHubPagesGuideModal,
  MoveFolderModal,
  NameInputDialog,
  NewNoteModal,
} from './components/Modals';

const THEME_STORAGE_KEY = 'foliodrive_theme';
const VIEW_STORAGE_KEY = 'foliodrive_view_mode';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      ) {
        return 'dark';
      }
    } catch {
      // ignore storage failure
    }
    return 'light';
  });

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === 'list' || saved === 'grid') return saved;
    } catch {
      // ignore
    }
    return 'grid';
  });

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Explorer state
  const [activeSection, setActiveSection] = useState<DriveSection>('all');
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    {id: 'root', name: 'All App Files'},
  ]);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [folders, setFolders] = useState<DriveFile[]>([]);
  const [about, setAbout] = useState<DriveAbout | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [explorerError, setExplorerError] = useState<string | null>(null);

  // Filters & Selection
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<FileTypeFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('modifiedDesc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Preview, Drag-Drop, Uploads, Modals
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDeployGuideOpen, setIsDeployGuideOpen] = useState(false);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [isNewNoteOpen, setIsNewNoteOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<DriveFile | null>(null);
  const [moveTargets, setMoveTargets] = useState<DriveFile[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmActionState | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  const currentFolder = breadcrumbs[breadcrumbs.length - 1] || {
    id: 'root',
    name: 'All App Files',
  };

  // Sync theme to documentElement
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Keyboard shortcuts ('/' for search, 'Escape' to close previewer)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === '/' && !isTyping && !needsAuth) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (previewFile && !confirmState?.isOpen) {
          setPreviewFile(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [needsAuth, previewFile, confirmState?.isOpen]);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setSessionExpired(false);
        setAuthError(null);
      },
      (knownUser) => {
        setUser(knownUser);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearAccessToken();
    setAccessToken(null);
    setSessionExpired(true);
    setNeedsAuth(true);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!accessToken) return;
    setIsLoadingFiles(true);
    setExplorerError(null);
    try {
      const [fileListRes, folderListRes] = await Promise.all([
        listDriveFiles({
          accessToken,
          section: activeSection,
          folderId: currentFolder.id,
          searchQuery: debouncedSearch,
          sortBy,
        }),
        listDriveFolders(accessToken),
      ]);
      setFiles(fileListRes.files || []);
      setFolders(folderListRes);
      setSelectedIds(new Set());
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        handleAuthExpired();
        return;
      }
      setExplorerError(
        err instanceof Error ? err.message : 'Unable to load Google Drive files.'
      );
    } finally {
      setIsLoadingFiles(false);
    }
  }, [
    accessToken,
    activeSection,
    currentFolder.id,
    debouncedSearch,
    sortBy,
    handleAuthExpired,
  ]);

  const loadAccountInfo = useCallback(async () => {
    if (!accessToken) return;
    try {
      const info = await getDriveAbout(accessToken);
      setAbout(info);
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        handleAuthExpired();
      }
    }
  }, [accessToken, handleAuthExpired]);

  useEffect(() => {
    if (accessToken && !needsAuth) {
      loadWorkspaceData();
    }
  }, [accessToken, needsAuth, loadWorkspaceData]);

  useEffect(() => {
    if (accessToken && !needsAuth) {
      loadAccountInfo();
    }
  }, [accessToken, needsAuth, loadAccountInfo]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      setUser(res.user);
      setAccessToken(res.accessToken);
      setNeedsAuth(false);
      setSessionExpired(false);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setFiles([]);
    setFolders([]);
    setAbout(null);
    setPreviewFile(null);
    setSessionExpired(false);
    setNeedsAuth(true);
  };

  // Filtered view
  const displayedFiles = useMemo(() => {
    if (typeFilter === 'all') return files;
    return files.filter((file) => getFileCategory(file) === typeFilter);
  }, [files, typeFilter]);

  const selectedFiles = useMemo(
    () => displayedFiles.filter((f) => selectedIds.has(f.id)),
    [displayedFiles, selectedIds]
  );

  // Upload queue execution
  const startUploadTask = useCallback(
    (task: UploadTask, token: string) => {
      const {promise, abort} = uploadDriveFile({
        accessToken: token,
        file: task.file,
        parentId: task.targetFolderId,
        onProgress: (percent) => {
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === task.id ? {...t, progress: percent, status: 'uploading'} : t
            )
          );
        },
      });

      setUploadTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? {...t, status: 'uploading', abort, error: undefined} : t
        )
      );

      promise
        .then(() => {
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === task.id ? {...t, progress: 100, status: 'done'} : t
            )
          );
          loadWorkspaceData();
          loadAccountInfo();
        })
        .catch((err: unknown) => {
          if (err instanceof DriveUnauthorizedError) {
            handleAuthExpired();
          }
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === task.id
                ? {
                    ...t,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Upload failed',
                  }
                : t
            )
          );
        });
    },
    [loadWorkspaceData, loadAccountInfo, handleAuthExpired]
  );

  const enqueueUploads = useCallback(
    (fileList: FileList | File[]) => {
      if (!accessToken) {
        handleAuthExpired();
        return;
      }
      const targetFolderId = activeSection === 'all' ? currentFolder.id : 'root';
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const newTasks: UploadTask[] = incoming.map((file) => ({
        id: `${Date.now()}_${Math.random().toString(16).slice(2)}_${file.name}`,
        file,
        targetFolderId,
        progress: 0,
        status: 'queued',
      }));

      setUploadTasks((prev) => [...newTasks, ...prev]);
      newTasks.forEach((task) => startUploadTask(task, accessToken));
    },
    [accessToken, activeSection, currentFolder.id, startUploadTask, handleAuthExpired]
  );

  // Global drag & drop handlers
  const handleDragEnter = (e: React.DragEvent) => {
    if (needsAuth || activeSection === 'trash') return;
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (needsAuth || activeSection === 'trash') return;
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (needsAuth || activeSection === 'trash') return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (needsAuth || activeSection === 'trash') return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      enqueueUploads(e.dataTransfer.files);
    }
  };

  // Navigation actions
  const handleSelectSection = (section: DriveSection) => {
    setActiveSection(section);
    setBreadcrumbs([
      {
        id: 'root',
        name:
          section === 'all'
            ? 'All App Files'
            : section === 'starred'
              ? 'Starred'
              : section === 'recent'
                ? 'Recent'
                : 'Trash',
      },
    ]);
    setPreviewFile(null);
  };

  const handleOpenFolderFromSidebar = (folder: DriveFile) => {
    setActiveSection('all');
    setBreadcrumbs([
      {id: 'root', name: 'All App Files'},
      {id: folder.id, name: folder.name},
    ]);
    setPreviewFile(null);
  };

  const handleOpenItem = (item: DriveFile) => {
    if (isFolder(item)) {
      if (activeSection === 'trash') return;
      setActiveSection('all');
      setBreadcrumbs((prev) => {
        const base =
          prev[0]?.id === 'root' ? prev : [{id: 'root', name: 'All App Files'}];
        if (base.some((b) => b.id === item.id)) return base;
        return [...base, {id: item.id, name: item.name}];
      });
      setPreviewFile(null);
      return;
    }
    setPreviewFile(item);
  };

  const handleBreadcrumbClick = (index: number) => {
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
    setPreviewFile(null);
  };

  // File operations
  const handleDownload = async (file: DriveFile) => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    try {
      const workspaceExport = getWorkspaceExportMime(file.mimeType);
      const blob = await fetchDriveFileBlob(
        accessToken,
        file.id,
        workspaceExport?.exportMime
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        handleAuthExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleToggleStar = async (file: DriveFile) => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    try {
      const updated = await updateDriveFileMetadata(accessToken, file.id, {
        starred: !file.starred,
      });
      setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
      if (previewFile?.id === file.id) setPreviewFile(updated);
      showToast(updated.starred ? `Starred "${file.name}"` : `Unstarred "${file.name}"`);
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        handleAuthExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Failed to update star status.');
    }
  };

  // Mutating / Destructive Operations -> Always routed through ConfirmDialog
  const requestRenameConfirm = (newName: string) => {
    if (!renameTarget) return;
    const target = renameTarget;
    setRenameTarget(null);
    if (newName === target.name) return;

    setConfirmState({
      isOpen: true,
      actionType: 'rename',
      title: 'Confirm Rename',
      description: `Rename "${target.name}" to "${newName}" in Google Drive?`,
      confirmLabel: 'Confirm Rename',
      isDestructive: false,
      files: [target],
      payload: {newName},
    });
  };

  const requestMoveConfirm = (targetFolderId: string, targetFolderName: string) => {
    const targets = moveTargets;
    setMoveTargets([]);
    if (targets.length === 0) return;

    setConfirmState({
      isOpen: true,
      actionType: 'move',
      title: `Move ${targets.length} item${targets.length > 1 ? 's' : ''}?`,
      description: `Move the selected item${targets.length > 1 ? 's' : ''} to "${targetFolderName}" in Google Drive?`,
      confirmLabel: 'Confirm Move',
      isDestructive: false,
      files: targets,
      payload: {targetFolderId, targetFolderName},
    });
  };

  const requestTrashConfirm = (targets: DriveFile[]) => {
    if (targets.length === 0) return;
    setConfirmState({
      isOpen: true,
      actionType: 'trash',
      title: `Move ${targets.length} item${targets.length > 1 ? 's' : ''} to Trash?`,
      description:
        targets.length === 1
          ? `Are you sure you want to move "${targets[0].name}" to Google Drive Trash?`
          : `Are you sure you want to move these ${targets.length} selected items to Google Drive Trash?`,
      confirmLabel: 'Move to Trash',
      isDestructive: true,
      files: targets,
    });
  };

  const requestRestoreConfirm = (targets: DriveFile[]) => {
    if (targets.length === 0) return;
    setConfirmState({
      isOpen: true,
      actionType: 'restore',
      title: `Restore ${targets.length} item${targets.length > 1 ? 's' : ''}?`,
      description: `Restore the selected item${targets.length > 1 ? 's' : ''} from Google Drive Trash?`,
      confirmLabel: 'Confirm Restore',
      isDestructive: false,
      files: targets,
    });
  };

  const requestDeletePermanentConfirm = (targets: DriveFile[]) => {
    if (targets.length === 0) return;
    setConfirmState({
      isOpen: true,
      actionType: 'delete_permanent',
      title: `Permanently delete ${targets.length} item${targets.length > 1 ? 's' : ''}?`,
      description:
        'This action cannot be undone. The selected file(s) will be permanently removed from your Google Drive.',
      confirmLabel: 'Delete Permanently',
      isDestructive: true,
      files: targets,
    });
  };

  const requestEmptyTrashConfirm = () => {
    if (files.length === 0) return;
    setConfirmState({
      isOpen: true,
      actionType: 'empty_trash',
      title: `Empty Trash (${files.length} item${files.length > 1 ? 's' : ''})?`,
      description:
        'Permanently delete all app-managed files currently in Trash? This action cannot be undone.',
      confirmLabel: 'Empty Trash',
      isDestructive: true,
      files,
    });
  };

  const requestSaveContentConfirm = (file: DriveFile, newContent: string) => {
    setConfirmState({
      isOpen: true,
      actionType: 'overwrite_content',
      title: `Overwrite "${file.name}"?`,
      description: `Save your edited changes and overwrite the existing contents of "${file.name}" in Google Drive?`,
      confirmLabel: 'Save Changes',
      isDestructive: false,
      files: [file],
      payload: {newContent, mimeType: file.mimeType || 'text/plain'},
    });
  };

  const executeConfirmedAction = async () => {
    if (!confirmState || !accessToken) {
      if (!accessToken) handleAuthExpired();
      return;
    }
    setIsMutating(true);
    try {
      const {actionType, files: targets, payload} = confirmState;

      if (actionType === 'rename' && targets[0] && payload?.newName) {
        const updated = await updateDriveFileMetadata(accessToken, targets[0].id, {
          name: payload.newName,
        });
        if (previewFile?.id === updated.id) setPreviewFile(updated);
        showToast(`Renamed to "${payload.newName}"`);
      } else if (actionType === 'move' && payload?.targetFolderId) {
        for (const item of targets) {
          await updateDriveFileMetadata(
            accessToken,
            item.id,
            {},
            {
              addParents: payload.targetFolderId,
              removeParents: item.parents || [],
            }
          );
        }
        if (previewFile && targets.some((t) => t.id === previewFile.id)) {
          setPreviewFile(null);
        }
        showToast(`Moved ${targets.length} item(s) to ${payload.targetFolderName}`);
      } else if (actionType === 'trash') {
        for (const item of targets) {
          await updateDriveFileMetadata(accessToken, item.id, {trashed: true});
        }
        if (previewFile && targets.some((t) => t.id === previewFile.id)) {
          setPreviewFile(null);
        }
        showToast(`Moved ${targets.length} item(s) to Trash`);
      } else if (actionType === 'restore') {
        for (const item of targets) {
          await updateDriveFileMetadata(accessToken, item.id, {trashed: false});
        }
        if (previewFile && targets.some((t) => t.id === previewFile.id)) {
          setPreviewFile(null);
        }
        showToast(`Restored ${targets.length} item(s)`);
      } else if (
        actionType === 'delete_permanent' ||
        actionType === 'empty_trash'
      ) {
        for (const item of targets) {
          await deleteDriveFilePermanently(accessToken, item.id);
        }
        if (previewFile && targets.some((t) => t.id === previewFile.id)) {
          setPreviewFile(null);
        }
        showToast(`Permanently deleted ${targets.length} item(s)`);
      } else if (
        actionType === 'overwrite_content' &&
        targets[0] &&
        payload?.newContent !== undefined
      ) {
        const updated = await updateDriveFileContent(
          accessToken,
          targets[0].id,
          payload.newContent,
          payload.mimeType || 'text/plain'
        );
        setPreviewFile(updated);
        showToast(`Saved "${updated.name}"`);
      }

      setConfirmState(null);
      await loadWorkspaceData();
      await loadAccountInfo();
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        setConfirmState(null);
        handleAuthExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setIsMutating(false);
    }
  };

  // Creation operations
  const handleCreateFolder = async (folderName: string) => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    setIsMutating(true);
    try {
      const parentId = activeSection === 'all' ? currentFolder.id : 'root';
      await createDriveFolder(accessToken, folderName, parentId);
      setIsNewFolderOpen(false);
      showToast(`Created folder "${folderName}"`);
      await loadWorkspaceData();
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        handleAuthExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Could not create folder.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleCreateNote = async (name: string, content: string, mimeType: string) => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    setIsMutating(true);
    try {
      const parentId = activeSection === 'all' ? currentFolder.id : 'root';
      const created = await createTextFile({
        accessToken,
        name,
        content,
        mimeType,
        parentId,
      });
      setIsNewNoteOpen(false);
      showToast(`Created "${created.name}"`);
      await loadWorkspaceData();
      setPreviewFile(created);
    } catch (err: unknown) {
      if (err instanceof DriveUnauthorizedError) {
        handleAuthExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Could not create note.');
    } finally {
      setIsMutating(false);
    }
  };

  if (needsAuth && !sessionExpired) {
    return (
      <>
        <AuthLanding
          onSignIn={handleSignIn}
          isSigningIn={isSigningIn}
          authError={authError}
          hasPreviousUser={Boolean(user)}
          previousUserEmail={user?.email}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          onOpenDeployGuide={() => setIsDeployGuideOpen(true)}
        />
        <GitHubPagesGuideModal
          isOpen={isDeployGuideOpen}
          onClose={() => setIsDeployGuideOpen(false)}
        />
      </>
    );
  }

  const filterOptions: {id: FileTypeFilter; label: string}[] = [
    {id: 'all', label: 'All'},
    {id: 'folders', label: 'Folders'},
    {id: 'documents', label: 'Docs'},
    {id: 'images', label: 'Images'},
    {id: 'media', label: 'Media'},
  ];

  return (
    <div
      className="h-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            enqueueUploads(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <Sidebar
        activeSection={activeSection}
        activeFolderId={currentFolder.id}
        folders={folders}
        about={about}
        theme={theme}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectSection={handleSelectSection}
        onSelectFolder={handleOpenFolderFromSidebar}
        onTriggerUpload={() => fileInputRef.current?.click()}
        onOpenNewFolder={() => setIsNewFolderOpen(true)}
        onOpenNewNote={() => setIsNewNoteOpen(true)}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenDeployGuide={() => setIsDeployGuideOpen(true)}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Workspace Header */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="hidden sm:flex items-center gap-1 text-sm min-w-0 overflow-hidden"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={crumb.id}>
                    {idx > 0 && (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <button
                      type="button"
                      onClick={() => handleBreadcrumbClick(idx)}
                      disabled={isLast}
                      className={`truncate max-w-[180px] whitespace-nowrap cursor-pointer disabled:cursor-default ${
                        isLast
                          ? 'font-display font-semibold text-slate-900 dark:text-slate-50'
                          : 'font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Search Bar */}
          <div className="relative w-full max-w-xs sm:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search app files... (/)"
              aria-label="Search app files"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* User Profile & Sign Out */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-right">
              <div className="leading-tight">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate max-w-[140px]">
                  {user?.displayName || about?.user?.displayName || 'Google User'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                  {user?.email || about?.user?.emailAddress || ''}
                </p>
              </div>
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User avatar'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">
                  {(user?.displayName || user?.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {/* Session Expired Reconnect Banner */}
        {sessionExpired && (
          <div className="px-6 py-3 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Your Google Drive session expired. Reconnect to resume managing files.
              </span>
            </div>
            <GoogleSignInButton
              onClick={handleSignIn}
              disabled={isSigningIn}
              label={isSigningIn ? 'Reconnecting...' : 'Reconnect Google Drive'}
            />
          </div>
        )}

        {/* Toolbar: Filters, Sort, View Mode, Bulk Actions */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {selectedFiles.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 w-full justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 font-mono tabular-nums">
                  {selectedFiles.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Clear
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeSection !== 'trash' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setMoveTargets(selectedFiles)}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <FolderInput className="w-3.5 h-3.5" />
                      <span>Move</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestTrashConfirm(selectedFiles)}
                      className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Move to Trash</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => requestRestoreConfirm(selectedFiles)}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeletePermanentConfirm(selectedFiles)}
                      className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Permanently</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Segmented Type Filter */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
                {filterOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTypeFilter(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      typeFilter === opt.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {activeSection === 'trash' && files.length > 0 && (
                  <button
                    type="button"
                    onClick={requestEmptyTrashConfirm}
                    className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap cursor-pointer"
                  >
                    Empty Trash
                  </button>
                )}

                <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort files"
                    className="bg-transparent focus:outline-none text-xs font-medium cursor-pointer"
                  >
                    <option value="modifiedDesc" className="dark:bg-slate-900">
                      Modified
                    </option>
                    <option value="nameAsc" className="dark:bg-slate-900">
                      Name (A–Z)
                    </option>
                    <option value="sizeDesc" className="dark:bg-slate-900">
                      Size
                    </option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={loadWorkspaceData}
                  aria-label="Refresh files"
                  className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-50'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-50'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Main Scrollable Explorer Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {explorerError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3"
            >
              <span>{explorerError}</span>
              <button
                type="button"
                onClick={loadWorkspaceData}
                className="font-medium underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Quiet context line */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {debouncedSearch
                ? `Search results for "${debouncedSearch}"`
                : currentFolder.name}
            </span>
            <span className="font-mono tabular-nums">
              {displayedFiles.length} item{displayedFiles.length === 1 ? '' : 's'}
            </span>
          </div>

          <FileExplorer
            files={displayedFiles}
            viewMode={viewMode}
            section={activeSection}
            isLoading={isLoadingFiles}
            hasSearchOrFilter={Boolean(debouncedSearch) || typeFilter !== 'all'}
            selectedIds={selectedIds}
            activePreviewId={previewFile?.id || null}
            onToggleSelect={(id) => {
              setSelectedIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              });
            }}
            onToggleSelectAll={() => {
              const allSelected =
                displayedFiles.length > 0 &&
                displayedFiles.every((f) => selectedIds.has(f.id));
              if (allSelected) {
                setSelectedIds(new Set());
              } else {
                setSelectedIds(new Set(displayedFiles.map((f) => f.id)));
              }
            }}
            onOpenItem={handleOpenItem}
            onDownload={handleDownload}
            onToggleStar={handleToggleStar}
            onRequestRename={(file) => setRenameTarget(file)}
            onRequestMove={(file) => setMoveTargets([file])}
            onRequestTrash={(file) => requestTrashConfirm([file])}
            onRequestRestore={(file) => requestRestoreConfirm([file])}
            onRequestDeletePermanent={(file) =>
              requestDeletePermanentConfirm([file])
            }
            onTriggerUpload={() => fileInputRef.current?.click()}
            onOpenNewNote={() => setIsNewNoteOpen(true)}
            onClearFilters={() => {
              setSearchInput('');
              setDebouncedSearch('');
              setTypeFilter('all');
            }}
          />
        </main>
      </div>

      {/* Rich File Previewer Drawer */}
      <FilePreviewer
        file={previewFile}
        accessToken={accessToken}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
        onToggleStar={handleToggleStar}
        onRequestRename={(file) => setRenameTarget(file)}
        onRequestMove={(file) => setMoveTargets([file])}
        onRequestTrash={(file) => requestTrashConfirm([file])}
        onRequestRestore={(file) => requestRestoreConfirm([file])}
        onRequestDeletePermanent={(file) => requestDeletePermanentConfirm([file])}
        onRequestSaveContent={requestSaveContentConfirm}
        onAuthExpired={handleAuthExpired}
      />

      {/* Full-Viewport Drag & Drop Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 z-40 bg-blue-600/10 dark:bg-blue-500/15 backdrop-blur-[2px] border-2 border-dashed border-blue-600 dark:border-blue-400 m-3 rounded-2xl flex flex-col items-center justify-center pointer-events-none">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-5 text-center shadow-xl space-y-2">
            <UploadCloud className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto" />
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
              Drop files to upload to {activeSection === 'all' ? currentFolder.name : 'All App Files'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Files will be uploaded directly to your Google Drive
            </p>
          </div>
        </div>
      )}

      {/* Upload Progress Queue */}
      <UploadQueue
        tasks={uploadTasks}
        onRetry={(taskId) => {
          const found = uploadTasks.find((t) => t.id === taskId);
          if (found && accessToken) {
            startUploadTask(found, accessToken);
          } else if (!accessToken) {
            handleAuthExpired();
          }
        }}
        onCancel={(taskId) => {
          const found = uploadTasks.find((t) => t.id === taskId);
          found?.abort?.();
        }}
        onDismiss={(taskId) =>
          setUploadTasks((prev) => prev.filter((t) => t.id !== taskId))
        }
        onClearCompleted={() =>
          setUploadTasks((prev) =>
            prev.filter((t) => t.status === 'uploading' || t.status === 'queued')
          )
        }
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      <NameInputDialog
        isOpen={isNewFolderOpen}
        title="New Folder"
        description={`Create a folder inside "${activeSection === 'all' ? currentFolder.name : 'All App Files'}".`}
        initialValue=""
        confirmLabel="Create Folder"
        placeholder="Folder name"
        isBusy={isMutating}
        onCancel={() => setIsNewFolderOpen(false)}
        onSubmit={handleCreateFolder}
      />

      <NameInputDialog
        isOpen={Boolean(renameTarget)}
        title="Rename Item"
        description={`Enter a new name for "${renameTarget?.name || ''}".`}
        initialValue={renameTarget?.name || ''}
        confirmLabel="Continue"
        placeholder="New name"
        onCancel={() => setRenameTarget(null)}
        onSubmit={requestRenameConfirm}
      />

      <NewNoteModal
        isOpen={isNewNoteOpen}
        isBusy={isMutating}
        onCancel={() => setIsNewNoteOpen(false)}
        onSubmit={handleCreateNote}
      />

      <MoveFolderModal
        isOpen={moveTargets.length > 0}
        itemsToMove={moveTargets}
        folders={folders}
        currentFolderId={currentFolder.id}
        onCancel={() => setMoveTargets([])}
        onConfirmMove={requestMoveConfirm}
      />

      <ConfirmDialog
        state={confirmState}
        isBusy={isMutating}
        onCancel={() => setConfirmState(null)}
        onConfirm={executeConfirmedAction}
      />

      <GitHubPagesGuideModal
        isOpen={isDeployGuideOpen}
        onClose={() => setIsDeployGuideOpen(false)}
      />
    </div>
  );
}
