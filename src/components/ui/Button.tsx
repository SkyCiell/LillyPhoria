import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#595279] hover:bg-[#4A4566] active:bg-[#282639] text-[#FCF7FD] border border-[#9884B7] shadow-xs',
  secondary:
    'bg-[#D8AFDC] hover:bg-[#C99AD0] active:bg-[#B7A5D3] text-[#303242] border border-[#9884B7]/70',
  dark:
    'bg-[#282639] hover:bg-[#393650] active:bg-[#1E1D2B] text-[#FCF7FD] border border-[#9884B7]/55',
  outline:
    'bg-[#FCF7FD] hover:bg-[#EFE1F4] active:bg-[#E6C5E6] text-[#303242] border border-[#9884B7]/65',
  danger:
    'bg-[#8F1D3A] hover:bg-[#73152D] active:bg-[#5A1023] text-white border border-[#8F1D3A]',
  ghost:
    'bg-transparent hover:bg-[#EFE1F4] active:bg-[#E6C5E6] text-[#303242] border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-3.5 py-2 text-xs',
  md: 'min-h-11 px-4.5 py-2.5 text-sm',
  lg: 'min-h-12 px-6 py-3 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      icon,
      children,
      className = '',
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...rest}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : icon ? (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span>{children}</span>
      </button>
    );
  }
);

Button.displayName = 'Button';