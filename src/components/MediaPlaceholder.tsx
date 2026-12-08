export function MediaPlaceholder({
  kind,
  caption,
  captured = true,
}: {
  kind: 'video' | 'photo';
  caption: string;
  captured?: boolean;
}) {
  const label = kind === 'video' ? 'محاكاة فيديو' : 'صورة تجريبية';
  return (
    <figure className="media">
      <div
        className={`media__box${kind === 'video' && captured ? ' media__box--video' : ''}`}
        role="img"
        aria-label={`${label}: ${caption}`}
      >
        <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
          {kind === 'video' ? (
            <>
              <rect x="3" y="9" width="24" height="22" rx="4" fill="none" stroke="currentColor" strokeWidth="2.5" />
              <path d="M27 17 37 11v18l-10-6Z" fill="currentColor" />
            </>
          ) : (
            <>
              <rect x="3" y="7" width="34" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="13" cy="16" r="3.5" fill="currentColor" />
              <path d="M6 30 16 21l6 5 5-4 8 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
            </>
          )}
        </svg>
        <span>{captured ? label : `${label} - لم تُسجّل بعد`}</span>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
