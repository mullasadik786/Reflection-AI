import React, { useState } from 'react';
import { Target, Check, CheckSquare, Plus, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';

export interface GoalSuggestionCardProps {
  goal: {
    title: string;
    description: string;
    category?: string;
    tasks: string[];
  };
  conversationId: string;
  onGoalCreated?: () => void;
}

export const GoalSuggestionCard: React.FC<GoalSuggestionCardProps> = ({
  goal,
  conversationId,
  onGoalCreated,
}) => {
  const [created, setCreated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateGoal = async () => {
    setLoading(true);
    setError(null);
    try {
      await api.createGoal({
        title: goal.title,
        description: goal.description,
        category: goal.category || 'Personal Growth',
        tasks: goal.tasks.map(t => ({ title: t, completed: false })),
        sourceConversationId: conversationId,
      });
      setCreated(true);
      if (onGoalCreated) onGoalCreated();
    } catch (err: any) {
      console.error('Failed to create suggested goal:', err);
      setError(err?.message || 'Failed to create goal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="my-4 rounded-2xl border border-[#E5E3D8] bg-[#F5F4EE] p-4 dark:border-[#2D2D26] dark:bg-[#1C1C18] text-xs">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#F0F4E8] dark:bg-[#28331E] text-[#5A6D40] dark:text-[#A7C87D] rounded-xl">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-[#4A4A38] dark:text-[#EDECE4]">
              Suggested Goal: {goal.title}
            </span>
            {goal.category && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#E8E7DD] text-[#5A5A40] dark:bg-[#282820] dark:text-[#EDECE4] text-[10px] font-medium">
                {goal.category}
              </span>
            )}
          </div>
        </div>

        {created ? (
          <span className="inline-flex items-center gap-1 text-[#5A6D40] dark:text-[#A7C87D] font-medium px-2.5 py-1 bg-[#F0F4E8] dark:bg-[#28331E] rounded-full">
            <Check className="w-3.5 h-3.5" /> Goal Added
          </span>
        ) : (
          <button
            type="button"
            onClick={handleCreateGoal}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#5A5A40] text-white font-medium hover:bg-[#484833] disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            <span>Save to My Goals</span>
          </button>
        )}
      </div>

      {goal.description && (
        <p className="text-[#706F5E] dark:text-[#A5A390] mb-3 leading-relaxed">
          {goal.description}
        </p>
      )}

      {goal.tasks && goal.tasks.length > 0 && (
        <div className="space-y-1.5 mt-2 bg-white dark:bg-[#24241E] p-3 rounded-xl border border-[#E5E3D8] dark:border-[#2D2D26]">
          <p className="text-[11px] font-semibold text-[#8A8870] uppercase tracking-wider mb-1">
            Action Steps:
          </p>
          {goal.tasks.map((task, idx) => (
            <div key={idx} className="flex items-center gap-2 text-[#4A4A38] dark:text-[#EDECE4]">
              <CheckSquare className="w-3.5 h-3.5 text-[#5A6D40] shrink-0" />
              <span>{task}</span>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-rose-700 mt-2">{error}</p>}
    </div>
  );
};
