import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'important';

interface CommonProps {
  variant?: Variant;
  large?: boolean;
  children: ReactNode;
}

function classes(variant: Variant, large?: boolean, extra?: string) {
  return ['btn', `btn--${variant}`, large ? 'btn--large' : '', extra ?? ''].filter(Boolean).join(' ');
}

export function Button({
  variant = 'primary',
  large,
  className,
  type = 'button',
  children,
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes(variant, large, className)} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ to, variant = 'primary', large, children }: CommonProps & { to: string }) {
  return (
    <Link to={to} className={classes(variant, large)}>
      {children}
    </Link>
  );
}
