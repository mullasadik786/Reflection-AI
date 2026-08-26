import React from 'react';
import { AIMode } from '../../types';
import { Sparkles, FileText, Lightbulb, CheckSquare, Compass, Calendar, Award } from 'lucide-react';

export const MODES: Array<{
  id: AIMode;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
}> = [
  {
    id: 'reflect',
    label: 'Deep Reflection',
    description: 'Empathetic mirror exploring underlying thoughts and emotions',
    icon: Sparkles,
    accentColor: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'summarize',
    label: 'Summarize',
    description: 'Extract core themes, key points, and takeaways',
    icon: FileText,
    accentColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'brainstorm',
    label: 'Brainstorm',
    description: 'Generate fresh angles, alternative perspectives & ideas',
    icon: Lightbulb,
    accentColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'action_plan',
    label: 'Action Plan',
    description: 'Turn reflections into structured goals and practical steps',
    icon: CheckSquare,
    accentColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'socratic',
    label: 'Socratic Coach',
    description: 'Deep probing questions to stimulate self-discovery',
    icon: Compass,
    accentColor: 'text-purple-600 dark:text-purple-400',
  },
];

export interface ModeSelectorProps {
  selectedMode: AIMode;
  onSelectMode: (mode: AIMode) => void;
  size?: 'sm' | 'md';
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  size = 'md',
}) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar flex-wrap">
      {MODES.map(mode => {
        const Icon = mode.icon;
        const isSelected = selectedMode === mode.id;

        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onSelectMode(mode.id)}
            title={mode.description}
            className={`flex items-center gap-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-xs font-medium'
            } ${
              isSelected
                ? 'border-[#5A5A40] bg-[#5A5A40] text-white shadow-sm'
                : 'border-[#E5E3D8] bg-[#F5F4EE] text-[#5A5A40] hover:bg-[#E8E7DD] dark:border-[#2D2D26] dark:bg-[#1C1C18] dark:text-[#EDECE4] dark:hover:bg-[#282822]'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-[#5A5A40] dark:text-[#A7C87D]'}`} />
            <span>{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
};
