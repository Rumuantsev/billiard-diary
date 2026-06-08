import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExercisePreview } from '../../features/exercises/ExercisePreview';
import { createFolder as createFolderRequest, getFolders, renameFolder as renameFolderRequest } from '../../shared/api/folders';
import { getExercises, moveExerciseToFolder } from '../../shared/api/exercises';
import type { Exercise, Folder, Notice } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { flattenFolders, isDescendantFolder, normalizeExercise, normalizeFolder, readArray, readEntity, readFolderParents, ROOT_FOLDER_ID, saveFolderParent } from './libraryUtils';

interface LibraryPageProps {
  token: string;
}
export function LibraryPage({ token }: LibraryPageProps) {
  const navigate = useNavigate();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState(ROOT_FOLDER_ID);
  const [newFolderName, setNewFolderName] = useState('');
  const [renameValue, setRenameValue] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [draggedFolderId, setDraggedFolderId] = useState<string | null>(null);
  const [draggedExerciseId, setDraggedExerciseId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const flatFolders = useMemo(() => flattenFolders(folders), [folders]);
  const selectedFolder = folders.find((folder) => folder.id === selectedFolderId) ?? null;
  const childFolders = useMemo(
    () => folders.filter((folder) => folder.parentId === (selectedFolderId === ROOT_FOLDER_ID ? null : selectedFolderId)),
    [folders, selectedFolderId],
  );
  const selectedExercises = useMemo(() => {
    if (selectedFolderId === ROOT_FOLDER_ID) {
      return exercises.filter((exercise) => !exercise.folderId);
    }

    return exercises.filter((exercise) => exercise.folderId === selectedFolderId);
  }, [exercises, selectedFolderId]);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const [folderData, exerciseData] = await Promise.all([
        getFolders(token),
        getExercises(token, 100),
      ]);

      const localParents = readFolderParents();
      setFolders(
        readArray<Folder>(folderData, ['folders', 'items', 'data']).map((folder) => {
          const normalized = normalizeFolder(folder);
          return {
            ...normalized,
            parentId: normalized.parentId ?? localParents[normalized.id] ?? null,
          };
        }),
      );
      setExercises(exerciseData.map(normalizeExercise));
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить библиотеку.' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  useEffect(() => {
    setRenameValue(selectedFolder?.name ?? '');
  }, [selectedFolder]);

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newFolderName.trim();

    if (!name) {
      setNotice({ type: 'error', text: 'Введите название папки.' });
      return;
    }

    setSaving(true);
    try {
      const data = await createFolderRequest(token, name);
      const createdFolder = readEntity<Folder>(data, ['folder', 'data']);
      if (createdFolder?.id) {
        saveFolderParent(String(createdFolder.id), selectedFolderId === ROOT_FOLDER_ID ? null : selectedFolderId);
      }
      setNewFolderName('');
      setIsCreateFolderOpen(false);
      setNotice({ type: 'success', text: 'Папка создана.' });
      await loadLibrary();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось создать папку.' });
    } finally {
      setSaving(false);
    }
  }

  async function renameFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFolder) {
      return;
    }

    const name = renameValue.trim();
    if (!name) {
      setNotice({ type: 'error', text: 'Введите новое название папки.' });
      return;
    }

    setSaving(true);
    try {
      await renameFolderRequest(token, selectedFolder.id, name);
      setNotice({ type: 'success', text: 'Папка переименована.' });
      await loadLibrary();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось переименовать папку.' });
    } finally {
      setSaving(false);
    }
  }

  const moveExercise = useCallback(async (exerciseId: string, folderId: string) => {
    setSaving(true);
    try {
      await moveExerciseToFolder(token, exerciseId, folderId === ROOT_FOLDER_ID ? null : Number(folderId));
      setNotice({ type: 'success', text: 'Упражнение перемещено.' });
      await loadLibrary();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось переместить упражнение.' });
    } finally {
      setSaving(false);
    }
  }, [loadLibrary, token]);

  const moveFolder = useCallback((folderId: string, parentId: string) => {
    if (folderId === parentId || (parentId !== ROOT_FOLDER_ID && isDescendantFolder(folders, folderId, parentId))) {
      setNotice({ type: 'error', text: 'Нельзя переместить папку внутрь самой себя.' });
      return;
    }

    const nextParentId = parentId === ROOT_FOLDER_ID ? null : parentId;
    saveFolderParent(folderId, nextParentId);
    setFolders((current) =>
      current.map((folder) => (folder.id === folderId ? { ...folder, parentId: nextParentId } : folder)),
    );
    setNotice({ type: 'success', text: 'Папка перемещена.' });
  }, [folders]);

  function dropFolder(targetFolderId: string) {
    if (draggedFolderId) {
      moveFolder(draggedFolderId, targetFolderId);
      setDraggedFolderId(null);
      setDropTargetId(null);
      return;
    }

    if (draggedExerciseId) {
      void moveExercise(draggedExerciseId, targetFolderId);
      setDraggedExerciseId(null);
      setDropTargetId(null);
      return;
    }
  }

  useEffect(() => {
    if (!draggedFolderId && !draggedExerciseId) {
      return;
    }

    const handleDragOver = (event: DragEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.library-window')) {
        return;
      }

      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
    };

    const handleDrop = (event: DragEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.library-window')) {
        return;
      }

      event.preventDefault();

      if (draggedFolderId) {
        moveFolder(draggedFolderId, ROOT_FOLDER_ID);
      }

      if (draggedExerciseId) {
        void moveExercise(draggedExerciseId, ROOT_FOLDER_ID);
      }

      setDraggedFolderId(null);
      setDraggedExerciseId(null);
      setDropTargetId(null);
    };

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
    };
  }, [draggedExerciseId, draggedFolderId, moveExercise, moveFolder]);

  const hasDraggedItem = Boolean(draggedFolderId || draggedExerciseId);

  return (
    <main className={`page library-page ${hasDraggedItem ? 'can-drop-desktop' : ''}`}>
      <PageTitle title="Библиотека" subtitle="Сохраненные упражнения и папки." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <div className="library-layout">
        <section className="library-content">
          {selectedFolder && (
            <form className="panel library-rename-panel" onSubmit={renameFolder}>
              <label>
                Название папки
                <input value={renameValue} onChange={(event) => setRenameValue(event.target.value)} />
              </label>
              <label>
                Расположение
                <select
                  value={selectedFolder.parentId ?? ROOT_FOLDER_ID}
                  onChange={(event) => moveFolder(selectedFolder.id, event.target.value)}
                  disabled={saving}
                >
                  <option value={ROOT_FOLDER_ID}>Без родительской папки</option>
                  {flatFolders
                    .filter((folder) => folder.id !== selectedFolder.id && !isDescendantFolder(folders, selectedFolder.id, folder.id))
                    .map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {'— '.repeat(folder.level)}
                        {folder.name}
                      </option>
                    ))}
                </select>
              </label>
              <button className="primary-button" type="submit" disabled={saving}>
                Переименовать
              </button>
            </form>
          )}

          <section
            className="panel library-window"
            onDragOver={(event) => {
              if (draggedFolderId || draggedExerciseId) {
                event.preventDefault();
                event.stopPropagation();
                event.dataTransfer.dropEffect = 'move';
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <div className="panel-head">
              <div>
                <h2>{selectedFolder?.name ?? 'Без папки'}</h2>
                <small>
                  {loading
                    ? 'Загрузка...'
                    : `${childFolders.length} папок, ${selectedExercises.length} упражнений`}
                </small>
              </div>
              <div className="library-head-actions">
                {selectedFolderId !== ROOT_FOLDER_ID && (
                  <button
                    className="ghost-button"
                    type="button"
                    onClick={() => setSelectedFolderId(selectedFolder?.parentId ?? ROOT_FOLDER_ID)}
                  >
                    Назад
                  </button>
                )}
                <button className="primary-button" type="button" onClick={() => setIsCreateFolderOpen(true)}>
                  Добавить папку
                </button>
              </div>
            </div>

            {childFolders.length > 0 && (
              <div className="library-folder-grid">
                {childFolders.map((folder) => (
                  <button
                    className={`library-folder-card ${dropTargetId === folder.id ? 'drop-target' : ''}`}
                    key={folder.id}
                    draggable
                    onClick={() => setSelectedFolderId(folder.id)}
                    onDragStart={(event) => {
                      setDraggedFolderId(folder.id);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', folder.id);
                    }}
                    onDragEnd={() => {
                      setDraggedFolderId(null);
                      setDropTargetId(null);
                    }}
                    onDragOver={(event) => {
                      if (
                        (draggedExerciseId || draggedFolderId) &&
                        draggedFolderId !== folder.id &&
                        (!draggedFolderId || !isDescendantFolder(folders, draggedFolderId, folder.id))
                      ) {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                        setDropTargetId(folder.id);
                      }
                    }}
                    onDragLeave={() => setDropTargetId((current) => (current === folder.id ? null : current))}
                    onDrop={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      dropFolder(folder.id);
                    }}
                  >
                    <span className="folder-illustration" aria-hidden="true" />
                    <span>{folder.name}</span>
                  </button>
                ))}
              </div>
            )}

            {selectedExercises.length ? (
              <div className="library-exercise-grid">
                {selectedExercises.map((exercise) => (
                  <article
                    className="exercise-card library-exercise-card"
                    key={exercise.id}
                    draggable
                    onClick={() => navigate(`/library/exercises/${exercise.id}`)}
                    onDragStart={(event) => {
                      setDraggedExerciseId(exercise.id);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', exercise.id);
                    }}
                    onDragEnd={() => {
                      setDraggedExerciseId(null);
                      setDropTargetId(null);
                    }}
                  >
                    <ExercisePreview exercise={exercise} />
                    <div>
                      <div className="exercise-card-head">
                        <h3>{exercise.title}</h3>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : childFolders.length === 0 ? (
              <div className="empty-state">
                {loading ? 'Загружаем упражнения...' : 'В этой папке пока нет упражнений.'}
              </div>
            ) : null}
          </section>
        </section>
      </div>

      {isCreateFolderOpen && (
        <div className="modal-backdrop">
          <form className="confirm-modal library-create-modal" onSubmit={createFolder}>
            <h2>Новая папка</h2>
            <label>
              Название папки
              <input
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
                placeholder="Название"
                autoFocus
              />
            </label>
            <div className="modal-actions">
              <button
                className="ghost-button"
                type="button"
                onClick={() => {
                  setNewFolderName('');
                  setIsCreateFolderOpen(false);
                }}
              >
                Отмена
              </button>
              <button className="primary-button" type="submit" disabled={saving}>
                Создать
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
