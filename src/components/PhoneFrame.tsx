import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store';
import { DISCLAIMER } from './Notice';

interface Props {
  portalLabel?: string;
  nav?: ReactNode;
  children: ReactNode;
}

export function PhoneFrame({ portalLabel, nav, children }: Props) {
  const { persistence } = useStore();
  return (
    <div className="phone-frame">
      <header className="app-header">
        <div className="brand">
          <span className="brand__name">
            وثاق <span>/ Withaq</span>
          </span>
          {portalLabel && <span className="brand__portal">{portalLabel}</span>}
        </div>
        {portalLabel && (
          <Link to="/" className="header-link">
            تغيير الدور
          </Link>
        )}
      </header>
      <main className="app-main" id="main">
        {children}
      </main>
      <footer className="app-footer">
        <p>{DISCLAIMER}</p>
        <p data-testid="persistence">
          {persistence === 'saved'
            ? 'حالة الحفظ: تُحفظ البيانات التجريبية في هذا المتصفح فقط (التخزين المحلي)، ولا تُرسل إلى أي خادم.'
            : 'حالة الحفظ: التخزين المحلي غير متاح، وستضيع التغييرات عند إغلاق الصفحة.'}
        </p>
      </footer>
      {nav}
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return <img className={className} src={`${import.meta.env.BASE_URL}icons/favicon.svg`} alt="" aria-hidden="true" />;
}
