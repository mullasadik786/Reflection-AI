import React, { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer';

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs gap-1.5 min-h-[34px]',
    md: 'px-4 py-2 text-sm gap-2 min-h-[40px]',
    lg: 'px-6 py-3 text-base gap-2.5 min-h-[48px]',
  };

  const variantClasses = {
    primary: 'bg-[#5A5A40] text-white hover:bg-[#484833] focus:ring-[#5A5A40] shadow-sm shadow-[#5A5A40]/15',
    secondary: 'bg-[#F5F4EE] text-[#4A4A38] hover:bg-[#E8E7DD] focus:ring-[#5A5A40] dark:bg-[#282820] dark:text-[#EDECE4] dark:hover:bg-[#34342A]',
    outline: 'border border-[#E5E3D8] text-[#4A4A38] hover:bg-[#F5F4EE] focus:ring-[#5A5A40] dark:border-[#383830] dark:text-[#EDECE4] dark:hover:bg-[#24241E]',
    ghost: 'text-[#706F5E] hover:bg-[#F5F4EE] hover:text-[#34342F] focus:ring-[#5A5A40] dark:text-[#A5A390] dark:hover:bg-[#282822] dark:hover:text-[#EDECE4]',
    danger: 'bg-rose-700 text-white hover:bg-rose-800 focus:ring-rose-500 shadow-sm',
  };

  return (
    <button
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};
