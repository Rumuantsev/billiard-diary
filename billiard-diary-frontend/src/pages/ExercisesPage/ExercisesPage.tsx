import { useState } from 'react';
import { ExerciseEditor } from '../../features/exercises/ExerciseEditor';
import type { Notice } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

export function ExercisesPage({ token }: { token: string }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  return (
    <main className="page exercises-page">
      <PageTitle title="Упражнения" subtitle="Создание схем упражнений для тренировок." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <ExerciseEditor
        token={token}
        onSaved={(exercise) => {
          setNotice({ type: 'success', text: `Упражнение "${exercise.title}" сохранено.` });
        }}
      />
    </main>
  );
}
