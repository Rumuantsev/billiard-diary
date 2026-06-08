import type { Exercise, Folder } from '../../shared/types/domain';

interface FlattenedFolder extends Folder {
  level: number;
}

export const ROOT_FOLDER_ID = 'root';
const FOLDER_PARENTS_STORAGE_KEY = 'billiard-library-folder-parents';

export function readArray<T>(data: unknown, keys: string[]): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data && typeof data === 'object') {
    for (const key of keys) {
      const value = (data as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        return value as T[];
      }
    }
  }

  return [];
}

export function normalizeId(value: unknown): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return String(value);
}

export function normalizeFolder(folder: Folder): Folder {
  return {
    ...folder,
    id: String(folder.id),
    name: folder.name ?? folder.title ?? 'Папка',
    title: folder.title ?? folder.name ?? 'Папка',
    parentId: normalizeId(folder.parentId),
  };
}

export function normalizeExercise(exercise: Exercise): Exercise {
  return {
    ...exercise,
    id: String(exercise.id),
    folderId: normalizeId(exercise.folderId),
  };
}

export function flattenFolders(folders: Folder[], parentId: string | null = null, level = 0): FlattenedFolder[] {
  return folders
    .filter((folder) => folder.parentId === parentId)
    .flatMap((folder) => [{ ...folder, level }, ...flattenFolders(folders, folder.id, level + 1)]);
}

export function readEntity<T>(data: unknown, keys: string[]): T | null {
  if (data && typeof data === 'object') {
    for (const key of keys) {
      const value = (data as Record<string, unknown>)[key];
      if (value && typeof value === 'object') {
        return value as T;
      }
    }
  }

  return null;
}

export function readFolderParents(): Record<string, string | null> {
  try {
    const rawValue = window.localStorage.getItem(FOLDER_PARENTS_STORAGE_KEY);
    return rawValue ? (JSON.parse(rawValue) as Record<string, string | null>) : {};
  } catch {
    return {};
  }
}

export function saveFolderParent(folderId: string, parentId: string | null) {
  const parents = readFolderParents();
  parents[folderId] = parentId;
  window.localStorage.setItem(FOLDER_PARENTS_STORAGE_KEY, JSON.stringify(parents));
}

export function isDescendantFolder(folders: Folder[], folderId: string, possibleParentId: string): boolean {
  const parent = folders.find((folder) => folder.id === possibleParentId);

  if (!parent?.parentId) {
    return false;
  }

  if (parent.parentId === folderId) {
    return true;
  }

  return isDescendantFolder(folders, folderId, parent.parentId);
}
