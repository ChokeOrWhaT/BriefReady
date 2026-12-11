import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileQuestion,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'lavender' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary:
      'bg-[#111111] text-white hover:bg-[#262626] border border-[#111111] shadow-xs',
    secondary:
      'bg-white text-[#111111] border border-[#DFDFE8] hover:border-[#C9A8FF] hover:bg-[#FAFAFC]',
    ghost:
      'bg-transparent text-[#55555E] hover:text-[#111111] hover:bg-[#F3F2F8] border border-transparent',
    lavender:
      'bg-[#E9DDFB] text-[#281E4B] border border-[#D4C0FA] hover:bg-[#DFCEFA]',
    danger:
      'bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3] hover:bg-[#FFE4E6]',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs font-medium rounded-lg gap-1.5',
    md: 'h-10 px-4 text-sm font-medium rounded-xl gap-2',
    lg: 'h-11 px-5 text-sm font-semibold rounded-xl gap-2',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('studio-card rounded-2xl p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  );
}

export type SemanticTone =
  | 'confirmed'
  | 'unclear'
  | 'missing'
  | 'unverified'
  | 'lavender'
  | 'neutral'
  | 'locked';

export function StatusBadge({
  tone = 'neutral',
  label,
  className,
}: {
  tone?: SemanticTone;
  label: string;
  className?: string;
}) {
  const styles: Record<SemanticTone, { wrap: string; Icon: React.ComponentType<{ className?: string }> }> = {
    confirmed: {
      wrap: 'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]',
      Icon: CheckCircle2,
    },
    unclear: {
      wrap: 'bg-[#FFFBEB] text-[#9A5B04] border-[#FDE68A]',
      Icon: AlertTriangle,
    },
    missing: {
      wrap: 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]',
      Icon: FileQuestion,
    },
    unverified: {
      wrap: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
      Icon: ShieldAlert,
    },
    lavender: {
      wrap: 'bg-[#F4EEFE] text-[#4D348B] border-[#DFCEF9]',
      Icon: Sparkles,
    },
    locked: {
      wrap: 'bg-[#111111] text-white border-[#111111]',
      Icon: Lock,
    },
    neutral: {
      wrap: 'bg-[#F4F4F8] text-[#4B4B55] border-[#E4E4EC]',
      Icon: Clock,
    },
  };

  const { wrap, Icon } = styles[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        wrap,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-xl border border-transparent bg-[#F4F3F8] px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#8E8E9B] transition-all duration-150 hover:bg-[#EFEFF6] focus:border-[#9B87F5] focus:bg-white focus:shadow-[0_0_0_3px_rgba(155,135,245,0.16)] focus:outline-none',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-2xl border border-transparent bg-[#F4F3F8] px-4 py-3 text-sm leading-relaxed text-[#111111] placeholder:text-[#8E8E9B] transition-all duration-150 hover:bg-[#EFEFF6] focus:border-[#9B87F5] focus:bg-white focus:shadow-[0_0_0_3px_rgba(155,135,245,0.16)] focus:outline-none resize-y',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-xl border border-transparent bg-[#F4F3F8] px-3.5 py-2.5 text-sm font-medium text-[#111111] transition-all duration-150 hover:bg-[#EFEFF6] focus:border-[#9B87F5] focus:bg-white focus:shadow-[0_0_0_3px_rgba(155,135,245,0.16)] focus:outline-none cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="studio-card rounded-2xl px-6 py-12 text-center">
      <p className="font-display text-base font-semibold text-[#111111]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#777777]">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
