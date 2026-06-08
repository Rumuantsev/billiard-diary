import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExerciseEditor } from '../../features/exercises/ExerciseEditor';
import { getExercise } from '../../shared/api/exercises';
import type { Exercise, Notice } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';


export function ExerciseEditPage({ token }: { token: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadExercise = useCallback(async () => {
    if (!id) {
      setNotice({ type: 'error', text: 'Упражнение не найдено.' });
      return;
    }

    setIsLoading(true);
    try {
      const nextExercise = await getExercise(token, id);

      if (!nextExercise) {
        setNotice({ type: 'error', text: 'Упражнение не найдено.' });
        return;
      }

      setExercise(nextExercise);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить упражнение.' });
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void loadExercise();
  }, [loadExercise]);

  return (
    <main className="page exercises-page">
      <PageTitle title="Редактирование упражнения" subtitle={isLoading ? 'Загрузка...' : exercise?.title ?? ''} />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}
      {exercise && (
        <ExerciseEditor
          token={token}
          initialExercise={exercise}
          onCancel={() => navigate(id ? `/library/exercises/${id}` : '/library')}
          onSaved={(updatedExercise) => navigate(`/library/exercises/${updatedExercise.id}`, { replace: true })}
        />
      )}
    </main>
  );
}
