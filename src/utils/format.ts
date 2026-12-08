import {DriveFile, FileTypeFilter} from '../types/drive';

export const FOLDER_MIME = 'application/vnd.google-apps.folder';

export function isFolder(file: DriveFile): boolean {
  return file.mimeType === FOLDER_MIME;
}

export function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export function isPdfMime(mimeType: string): boolean {
  return mimeType === 'application/pdf';
}

export function isAudioMime(mimeType: string): boolean {
  return mimeType.startsWith('audio/');
}

export function isVideoMime(mimeType: string): boolean {
  return mimeType.startsWith('video/');
}

export function isGoogleWorkspaceMime(mimeType: string): boolean {
  return (
    mimeType.startsWith('application/vnd.google-apps.') &&
    mimeType !== FOLDER_MIME
  );
}

export function isPreviewableText(file: DriveFile): boolean {
  const mime = file.mimeType.toLowerCase();
  const ext = (file.fileExtension || file.name.split('.').pop() || '').toLowerCase();

  if (mime.startsWith('text/')) return true;
  if (
    mime === 'application/json' ||
    mime === 'application/xml' ||
    mime === 'application/javascript' ||
    mime === 'application/typescript' ||
    mime === 'application/x-yaml'
  ) {
    return true;
  }

  return [
    'txt',
    'md',
    'markdown',
    'json',
    'csv',
    'tsv',
    'js',
    'jsx',
    'ts',
    'tsx',
    'css',
    'html',
    'xml',
    'yaml',
    'yml',
    'py',
    'sh',
    'sql',
    'log',
    'env',
    'ini',
  ].includes(ext);
}

export function isEditableText(file: DriveFile): boolean {
  if (isGoogleWorkspaceMime(file.mimeType)) return false;
  return isPreviewableText(file);
}

export function getWorkspaceExportMime(
  mimeType: string
): {exportMime: string; mode: 'pdf' | 'text'} | null {
  switch (mimeType) {
    case 'application/vnd.google-apps.document':
      return {exportMime: 'text/plain', mode: 'text'};
    case 'application/vnd.google-apps.spreadsheet':
      return {exportMime: 'text/csv', mode: 'text'};
    case 'application/vnd.google-apps.presentation':
      return {exportMime: 'application/pdf', mode: 'pdf'};
    case 'application/vnd.google-apps.drawing':
      return {exportMime: 'image/png', mode: 'pdf'};
    default:
      return null;
  }
}

export function getFileCategory(file: DriveFile): Exclude<FileTypeFilter, 'all'> {
  if (isFolder(file)) return 'folders';
  if (isImageMime(file.mimeType)) return 'images';
  if (isAudioMime(file.mimeType) || isVideoMime(file.mimeType)) return 'media';
  if (
    isPdfMime(file.mimeType) ||
    isPreviewableText(file) ||
    isGoogleWorkspaceMime(file.mimeType) ||
    file.mimeType.includes('document') ||
    file.mimeType.includes('spreadsheet') ||
    file.mimeType.includes('presentation') ||
    file.mimeType.includes('word') ||
    file.mimeType.includes('excel')
  ) {
    return 'documents';
  }
  return 'other';
}

export function getHumanFileType(file: DriveFile): string {
  if (isFolder(file)) return 'Folder';
  const mime = file.mimeType.toLowerCase();
  if (mime === 'application/vnd.google-apps.document') return 'Google Doc';
  if (mime === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
  if (mime === 'application/vnd.google-apps.presentation') return 'Google Slides';
  if (mime === 'application/pdf') return 'PDF';
  if (mime === 'text/markdown') return 'Markdown';
  if (mime === 'application/json') return 'JSON';
  if (mime === 'text/csv') return 'CSV';
  if (mime.startsWith('text/')) return 'Text';
  if (mime.startsWith('image/')) {
    return mime.replace('image/', '').toUpperCase();
  }
  if (mime.startsWith('video/')) return 'Video';
  if (mime.startsWith('audio/')) return 'Audio';

  const ext = file.fileExtension || (file.name.includes('.') ? file.name.split('.').pop() : '');
  return ext ? ext.toUpperCase() : 'File';
}

export function formatBytes(bytesInput?: string | number): string {
  if (bytesInput === undefined || bytesInput === null || bytesInput === '') {
    return '—';
  }
  const bytes = typeof bytesInput === 'string' ? Number(bytesInput) : bytesInput;
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

export function formatDate(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
