import { useEffect } from 'react';
import type { Notice } from '../types/domain';

export function NoticeBanner({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  useEffect(() => {
    const timerId = window.setTimeout(onClose, 1500);
    return () => window.clearTimeout(timerId);
  }, [notice, onClose]);

  return (
    <div className={`alert ${notice.type}`}>
      {notice.text}
      <button onClick={onClose} type="button">
        ×
      </button>
    </div>
  );
}
