import { formatDateTime, ROLE_LABELS } from '../domain/status';
import type { AuditEntry } from '../domain/types';

export function Timeline({ entries }: { entries: AuditEntry[] }) {
  if (entries.length === 0) {
    return <p className="muted">لا توجد أحداث مسجلة بعد.</p>;
  }
  return (
    <ol className="timeline">
      {entries.map((entry) => (
        <li key={entry.id} className="timeline__item">
          <span className="timeline__meta">
            <time dateTime={entry.at}>{formatDateTime(entry.at)}</time> · {ROLE_LABELS[entry.actor]}
          </span>
          <span className="timeline__text">{entry.description}</span>
        </li>
      ))}
    </ol>
  );
}
