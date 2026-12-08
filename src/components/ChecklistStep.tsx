import type { ReactNode } from 'react';
import { Button } from './Button';

interface Props {
  step: number;
  total: number;
  title: string;
  children: ReactNode;
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  error?: string | null;
}

export function ChecklistStep({ step, total, title, children, onBack, onNext, nextLabel = 'حفظ والمتابعة', nextDisabled, error }: Props) {
  const percent = Math.round((step / total) * 100);
  return (
    <section className="card stack--lg" aria-labelledby="step-title">
      <div className="progress">
        <span className="progress__label" id="step-progress">
          الخطوة {step} من {total}
        </span>
        <div
          className="progress__track"
          role="progressbar"
          aria-labelledby="step-progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={step}
        >
          <div className="progress__fill" style={{ inlineSize: `${percent}%` }} />
        </div>
      </div>
      <h2 id="step-title">{title}</h2>
      <div className="stack">{children}</div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <div className="step-nav">
        {onNext && (
          <Button onClick={onNext} disabled={nextDisabled}>
            {nextLabel}
          </Button>
        )}
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            الخطوة السابقة
          </Button>
        )}
      </div>
    </section>
  );
}
