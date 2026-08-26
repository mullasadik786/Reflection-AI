import React, { ReactNode } from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  actionIcon?: ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionText,
  onAction,
  actionIcon,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed border-[#E5E3D8] rounded-2xl bg-[#F5F4EE]/60 dark:border-[#2D2D26] dark:bg-[#1C1C18]/40 my-4">
      {icon && <div className="p-3.5 bg-white dark:bg-[#282820] rounded-full shadow-xs text-[#5A5A40] dark:text-[#EDECE4] mb-3 border border-[#E5E3D8] dark:border-[#383830]">{icon}</div>}
      <h4 className="text-sm font-semibold text-[#4A4A38] dark:text-[#EDECE4] mb-1">{title}</h4>
      <p className="text-xs text-[#8A8870] dark:text-[#A5A390] max-w-sm mb-5 leading-relaxed">{description}</p>
      {actionText && onAction && (
        <Button variant="primary" size="sm" onClick={onAction} leftIcon={actionIcon}>
          {actionText}
        </Button>
      )}
    </div>
  );
};
