import React, { InputHTMLAttributes, forwardRef } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  leftIcon,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative rounded-xl shadow-xs">
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8A8870]">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`block w-full rounded-xl border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#5A5A40] focus:border-[#5A5A40] bg-white text-[#34342F] placeholder:text-[#A5A390] dark:bg-[#1C1C18] dark:text-[#EDECE4] dark:border-[#383830] dark:focus:ring-[#A7C87D] ${
            leftIcon ? 'pl-10' : 'px-4'
          } py-2.5 ${
            error
              ? 'border-rose-500 text-rose-900 focus:ring-rose-500 focus:border-rose-500'
              : 'border-[#E5E3D8] dark:border-[#383830]'
          } ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400">{error}</p>}
      {!error && helperText && <p className="mt-1.5 text-xs text-[#8A8870] dark:text-[#A5A390]">{helperText}</p>}
    </div>
  );
});

Input.displayName = 'Input';
