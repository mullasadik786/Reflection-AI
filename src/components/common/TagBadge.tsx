import React from 'react';
import { X } from 'lucide-react';

export interface TagBadgeProps {
  label: string;
  onRemove?: () => void;
  onClick?: () => void;
  active?: boolean;
}

export const TagBadge: React.FC<TagBadgeProps> = ({
  label,
  onRemove,
  onClick,
  active = false,
}) => {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
        onClick ? 'cursor-pointer' : ''
      } ${
        active
          ? 'bg-[#5A5A40] text-white'
          : 'bg-[#F0F4E8] text-[#5A6D40] hover:bg-[#E2ECD5] dark:bg-[#28331E] dark:text-[#A7C87D] dark:hover:bg-[#344227]'
      }`}
    >
      <span>#{label}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="hover:text-rose-700 rounded-xs"
          aria-label={`Remove tag ${label}`}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
};
