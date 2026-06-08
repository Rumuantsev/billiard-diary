import { useRef } from 'react';
import type { PointerEvent } from 'react';
import type { Point } from '../../shared/types/domain';

export function SpinPicker({
  spin,
  onChange,
  readonly = false,
}: {
  spin?: Point;
  onChange: (spin: Point | undefined) => void;
  readonly?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  const pick = (event: PointerEvent<HTMLButtonElement>) => {
    if (readonly || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const center = rect.width / 2;
    const x = (event.clientX - rect.left - center) / center;
    const y = (event.clientY - rect.top - center) / center;

    if (Math.sqrt(x * x + y * y) <= 1) {
      onChange({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
    }
  };

  return (
    <div className="spin-wrap">
      <button
        ref={ref}
        className={`spin-picker ${readonly ? 'readonly' : ''}`}
        type="button"
        onPointerDown={pick}
        aria-label="Выбрать винт"
        disabled={readonly}
      >
        <span className="spin-axis x" />
        <span className="spin-axis y" />
        {spin && <span className="spin-point" style={{ left: `${(spin.x + 1) * 50}%`, top: `${(spin.y + 1) * 50}%` }} />}
      </button>
      {!readonly && (
        <button className="ghost-button compact" type="button" onClick={() => onChange(undefined)}>
          Сбросить
        </button>
      )}
    </div>
  );
}
