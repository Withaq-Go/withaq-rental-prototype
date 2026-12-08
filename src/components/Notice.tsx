import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'demo' | 'success';

export function Notice({ tone = 'info', title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  return (
    <div className={`notice notice--${tone}`} role={tone === 'warning' ? 'alert' : undefined}>
      <svg className="notice__icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        {tone === 'success' ? (
          <path d="M4 10.5 8 14.5 16 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        ) : tone === 'info' ? (
          <>
            <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M10 9v5M10 6h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M10 2 18.5 17H1.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M10 8v4M10 14.5h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </svg>
      <div className="notice__body">
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export const DISCLAIMER =
  'نسخة تجريبية. جميع البيانات اصطناعية. لا توجد خدمات حقيقية للدفع أو التأمين أو الجهات الحكومية، والنظام ليس جهة قانونية ولا يُعد سجل أدلة ملزمًا.';
