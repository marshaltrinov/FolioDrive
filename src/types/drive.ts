export type DriveSection = 'all' | 'starred' | 'recent' | 'trash';

export type FileTypeFilter =
  | 'all'
  | 'folders'
  | 'documents'
  | 'images'
  | 'media'
  | 'other';

export type SortOption = 'modifiedDesc' | 'nameAsc' | 'sizeDesc';

export type ViewMode = 'grid' | 'list';

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  parents?: string[];
  starred?: boolean;
  trashed?: boolean;
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  iconLink?: string;
  fileExtension?: string;
}

export interface DriveAbout {
  user?: {
    displayName?: string;
    emailAddress?: string;
    photoLink?: string;
  };
  storageQuota?: {
    limit?: string;
    usage?: string;
    usageInDrive?: string;
    usageInDriveTrash?: string;
  };
}

export interface BreadcrumbItem {
  id: string;
  name: string;
}

export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error';

export interface UploadTask {
  id: string;
  file: File;
  targetFolderId: string;
  progress: number;
  status: UploadStatus;
  error?: string;
  abort?: () => void;
}

export type ConfirmActionType =
  | 'rename'
  | 'move'
  | 'trash'
  | 'restore'
  | 'delete_permanent'
  | 'empty_trash'
  | 'overwrite_content';

export interface ConfirmActionState {
  isOpen: boolean;
  actionType: ConfirmActionType;
  title: string;
  description: string;
  confirmLabel: string;
  isDestructive?: boolean;
  files: DriveFile[];
  payload?: {
    newName?: string;
    targetFolderId?: string;
    targetFolderName?: string;
    newContent?: string;
    mimeType?: string;
  };
}
