import {DriveAbout, DriveFile, DriveSection, SortOption} from '../types/drive';
import {FOLDER_MIME} from '../utils/format';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

const FILE_FIELDS =
  'id,name,mimeType,size,modifiedTime,createdTime,parents,starred,trashed,thumbnailLink,webViewLink,webContentLink,iconLink,fileExtension';

export class DriveUnauthorizedError extends Error {
  constructor(message = 'Your Google Drive session has expired. Please sign in again.') {
    super(message);
    this.name = 'DriveUnauthorizedError';
  }
}

async function handleDriveResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok) {
    let message = `Google Drive request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

function escapeQueryTerm(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function getOrderByParam(sortBy: SortOption, section: DriveSection): string {
  if (section === 'recent') {
    return 'modifiedTime desc';
  }
  switch (sortBy) {
    case 'nameAsc':
      return 'folder,name';
    case 'sizeDesc':
      return 'folder,quotaBytesUsed desc,modifiedTime desc';
    case 'modifiedDesc':
    default:
      return 'folder,modifiedTime desc';
  }
}

export async function listDriveFiles(params: {
  accessToken: string;
  section: DriveSection;
  folderId: string;
  searchQuery?: string;
  sortBy: SortOption;
  pageToken?: string;
}): Promise<{files: DriveFile[]; nextPageToken?: string}> {
  const {accessToken, section, folderId, searchQuery, sortBy, pageToken} = params;
  const clauses: string[] = [];

  if (section === 'trash') {
    clauses.push('trashed = true');
  } else {
    clauses.push('trashed = false');
    if (section === 'starred') {
      clauses.push('starred = true');
    } else if (section === 'all' && !searchQuery?.trim()) {
      clauses.push(`'${escapeQueryTerm(folderId)}' in parents`);
    }
  }

  if (searchQuery?.trim()) {
    clauses.push(`name contains '${escapeQueryTerm(searchQuery.trim())}'`);
  }

  const queryParams = new URLSearchParams({
    fields: `nextPageToken,files(${FILE_FIELDS})`,
    pageSize: '100',
    orderBy: getOrderByParam(sortBy, section),
    q: clauses.join(' and '),
  });

  if (pageToken) {
    queryParams.set('pageToken', pageToken);
  }

  const res = await fetch(`${DRIVE_API_BASE}/files?${queryParams.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return handleDriveResponse<{files: DriveFile[]; nextPageToken?: string}>(res);
}

export async function listDriveFolders(accessToken: string): Promise<DriveFile[]> {
  const queryParams = new URLSearchParams({
    fields: `files(${FILE_FIELDS})`,
    pageSize: '100',
    orderBy: 'name',
    q: `mimeType = '${FOLDER_MIME}' and trashed = false`,
  });

  const res = await fetch(`${DRIVE_API_BASE}/files?${queryParams.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await handleDriveResponse<{files: DriveFile[]}>(res);
  return data.files || [];
}

export async function getDriveAbout(accessToken: string): Promise<DriveAbout> {
  const res = await fetch(
    `${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  return handleDriveResponse<DriveAbout>(res);
}

export async function createDriveFolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<DriveFile> {
  const body: Record<string, unknown> = {
    name: name.trim(),
    mimeType: FOLDER_MIME,
  };
  if (parentId && parentId !== 'root') {
    body.parents = [parentId];
  }

  const res = await fetch(`${DRIVE_API_BASE}/files?fields=${FILE_FIELDS}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  return handleDriveResponse<DriveFile>(res);
}

export async function createTextFile(params: {
  accessToken: string;
  name: string;
  content: string;
  mimeType: string;
  parentId?: string;
}): Promise<DriveFile> {
  const {accessToken, name, content, mimeType, parentId} = params;
  const blob = new Blob([content], {type: mimeType});
  const file = new File([blob], name, {type: mimeType});

  return new Promise<DriveFile>((resolve, reject) => {
    const {promise} = uploadDriveFile({
      accessToken,
      file,
      parentId,
    });
    promise.then(resolve).catch(reject);
  });
}

export function uploadDriveFile(params: {
  accessToken: string;
  file: File;
  parentId?: string;
  onProgress?: (percent: number) => void;
}): {promise: Promise<DriveFile>; abort: () => void} {
  const {accessToken, file, parentId, onProgress} = params;
  const xhr = new XMLHttpRequest();

  const promise = new Promise<DriveFile>((resolve, reject) => {
    const boundary = `-------foliodrive_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const metadata: Record<string, unknown> = {
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
    };
    if (parentId && parentId !== 'root') {
      metadata.parents = [parentId];
    }

    const metaPart =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`;

    const closePart = `\r\n--${boundary}--`;
    const multipartBody = new Blob([metaPart, file, closePart], {
      type: `multipart/related; boundary=${boundary}`,
    });

    xhr.open(
      'POST',
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=${encodeURIComponent(FILE_FIELDS)}`
    );
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('Content-Type', `multipart/related; boundary=${boundary}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 401) {
        reject(new DriveUnauthorizedError());
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as DriveFile);
        } catch {
          reject(new Error('Failed to parse upload response.'));
        }
      } else {
        let message = `Upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText);
          if (parsed?.error?.message) message = parsed.error.message;
        } catch {
          // ignore
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.onabort = () => reject(new Error('Upload cancelled.'));

    xhr.send(multipartBody);
  });

  return {
    promise,
    abort: () => xhr.abort(),
  };
}

export async function fetchDriveFileBlob(
  accessToken: string,
  fileId: string,
  exportMimeType?: string
): Promise<Blob> {
  const endpoint = exportMimeType
    ? `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/export?mimeType=${encodeURIComponent(exportMimeType)}`
    : `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`;

  const res = await fetch(endpoint, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok) {
    throw new Error(`Could not load file content (${res.status}).`);
  }
  return res.blob();
}

export async function fetchDriveFileText(
  accessToken: string,
  fileId: string,
  exportMimeType?: string
): Promise<string> {
  const blob = await fetchDriveFileBlob(accessToken, fileId, exportMimeType);
  return blob.text();
}

export async function updateDriveFileContent(
  accessToken: string,
  fileId: string,
  content: string,
  mimeType = 'text/plain'
): Promise<DriveFile> {
  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=${encodeURIComponent(FILE_FIELDS)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': mimeType,
      },
      body: content,
    }
  );
  return handleDriveResponse<DriveFile>(res);
}

export async function updateDriveFileMetadata(
  accessToken: string,
  fileId: string,
  patch: {
    name?: string;
    starred?: boolean;
    trashed?: boolean;
  },
  moveParams?: {
    addParents: string;
    removeParents?: string[];
  }
): Promise<DriveFile> {
  const query = new URLSearchParams({
    fields: FILE_FIELDS,
  });

  if (moveParams) {
    query.set('addParents', moveParams.addParents);
    if (moveParams.removeParents && moveParams.removeParents.length > 0) {
      query.set('removeParents', moveParams.removeParents.join(','));
    }
  }

  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?${query.toString()}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patch),
    }
  );

  return handleDriveResponse<DriveFile>(res);
}

export async function deleteDriveFilePermanently(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return handleDriveResponse<void>(res);
}
