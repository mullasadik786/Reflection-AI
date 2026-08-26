import React from 'react';
import { MoodType } from '../../types';

export const MOOD_OPTIONS: Array<{ value: MoodType; emoji: string; label: string; bg: string }> = [
  { value: 'great', emoji: '😄', label: 'Great', bg: 'hover:bg-emerald-50 text-emerald-700' },
  { value: 'good', emoji: '🙂', label: 'Good', bg: 'hover:bg-blue-50 text-blue-700' },
  { value: 'okay', emoji: '😐', label: 'Okay', bg: 'hover:bg-amber-50 text-amber-700' },
  { value: 'low', emoji: '😔', label: 'Low', bg: 'hover:bg-indigo-50 text-indigo-700' },
  { value: 'difficult', emoji: '😣', label: 'Difficult', bg: 'hover:bg-rose-50 text-rose-700' },
];

export interface MoodPickerProps {
  selectedMood?: MoodType;
  onSelect: (mood: MoodType | undefined) => void;
  size?: 'sm' | 'md';
}

export const MoodPicker: React.FC<MoodPickerProps> = ({
  selectedMood,
  onSelect,
  size = 'md',
}) => {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {MOOD_OPTIONS.map(m => {
        const isSelected = selectedMood === m.value;
        return (
          <button
            key={m.value}
            type="button"
            onClick={() => onSelect(isSelected ? undefined : m.value)}
            className={`flex items-center gap-1.5 rounded-full border transition-all cursor-pointer ${
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs font-medium'
            } ${
              isSelected
                ? 'border-[#5A5A40] bg-[#5A5A40] text-white font-medium shadow-xs'
                : 'border-[#E5E3D8] bg-[#F5F4EE] text-[#4A4A38] hover:bg-[#E8E7DD] dark:border-[#2D2D26] dark:bg-[#1C1C18] dark:text-[#EDECE4] dark:hover:bg-[#282822]'
            }`}
            title={m.label}
          >
            <span className="text-sm leading-none">{m.emoji}</span>
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
};
