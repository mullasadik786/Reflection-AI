import React, { useState } from 'react';
import { Goal, GoalTask } from '../../types';
import { CheckCircle2, Circle, MoreVertical, Trash2, Edit, Calendar, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface GoalCardProps {
  goal: Goal;
  onUpdate: (id: string, updates: Partial<Goal>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onEdit: (goal: Goal) => void;
}

export const GoalCard: React.FC<GoalCardProps> = ({
  goal,
  onUpdate,
  onDelete,
  onEdit,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleTask = async (taskId: string) => {
    const updatedTasks: GoalTask[] = (goal.tasks || []).map(t => {
      if (t.id === taskId) {
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : undefined,
        };
      }
      return t;
    });

    const completedCount = updatedTasks.filter(t => t.completed).length;
    const newProgress = updatedTasks.length > 0 ? Math.round((completedCount / updatedTasks.length) * 100) : 0;
    const newStatus = newProgress === 100 ? 'completed' : newProgress > 0 ? 'in_progress' : 'not_started';

    await onUpdate(goal.id, {
      tasks: updatedTasks,
      progress: newProgress,
      status: newStatus,
    });
  };

  const getStatusBadge = () => {
    switch (goal.status) {
      case 'completed':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F0F4E8] text-[#5A6D40] dark:bg-[#28331E] dark:text-[#A7C87D]">Completed</span>;
      case 'in_progress':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8E7DD] text-[#5A5A40] dark:bg-[#282820] dark:text-[#EDECE4]">In Progress</span>;
      case 'on_hold':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">On Hold</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5F4EE] text-[#706F5E] dark:bg-[#282820] dark:text-[#A5A390]">Not Started</span>;
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E3D8] bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-[#2D2D26] dark:bg-[#1C1C18] flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-[#706F5E] bg-[#F5F4EE] dark:bg-[#282820] dark:text-[#A5A390] px-2.5 py-0.5 rounded-full">
              {goal.category || 'Personal'}
            </span>
            {getStatusBadge()}
          </div>

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1 rounded-md text-[#8A8870] hover:text-[#34342F] hover:bg-[#F5F4EE] dark:hover:bg-[#282822] dark:hover:text-[#EDECE4] transition-colors cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-32 origin-top-right rounded-xl border border-[#E5E3D8] bg-white py-1 shadow-lg dark:border-[#2D2D26] dark:bg-[#1C1C18] z-10 text-xs">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(goal);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-[#4A4A38] hover:bg-[#F5F4EE] dark:text-[#EDECE4] dark:hover:bg-[#282822] cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(goal.id);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <h3 className="text-base font-semibold text-[#4A4A38] dark:text-[#EDECE4] mb-1">
          {goal.title}
        </h3>

        {goal.description && (
          <p className="text-xs text-[#706F5E] dark:text-[#A5A390] mb-4 line-clamp-2 leading-relaxed">
            {goal.description}
          </p>
        )}

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center text-xs font-medium text-[#706F5E] dark:text-[#A5A390] mb-1.5">
            <span>Progress</span>
            <span className="font-semibold">{goal.progress || 0}%</span>
          </div>
          <div className="w-full bg-[#E5E3D8] dark:bg-[#2D2D26] h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                (goal.progress || 0) === 100
                  ? 'bg-[#5A6D40]'
                  : 'bg-[#5A5A40]'
              }`}
              style={{ width: `${goal.progress || 0}%` }}
            />
          </div>
        </div>

        {/* Tasks Checklist */}
        {goal.tasks && goal.tasks.length > 0 && (
          <div className="space-y-1.5 border-t border-[#F0EFE8] dark:border-[#2D2D26] pt-3">
            {goal.tasks.map(task => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                className="flex items-center gap-2.5 w-full text-left py-1 text-xs text-[#4A4A38] dark:text-[#EDECE4] hover:text-[#5A5A40] group cursor-pointer"
              >
                {task.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#5A6D40] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-[#D4D1C2] dark:text-[#383830] group-hover:text-[#8A8870] shrink-0" />
                )}
                <span className={`truncate ${task.completed ? 'line-through text-[#A5A390]' : ''}`}>
                  {task.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="mt-4 pt-3 border-t border-[#F0EFE8] dark:border-[#2D2D26] flex items-center justify-between text-[11px] text-[#8A8870]">
        {goal.targetDate ? (
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Target: {new Date(goal.targetDate).toLocaleDateString()}</span>
          </span>
        ) : <span />}

        {goal.sourceConversationId && (
          <Link
            to={`/journal/${goal.sourceConversationId}`}
            className="flex items-center gap-1 text-[#706F5E] hover:text-[#5A5A40] dark:text-[#A5A390] dark:hover:text-[#EDECE4]"
          >
            <LinkIcon className="w-3 h-3" />
            <span>View Reflection</span>
          </Link>
        )}
      </div>
    </div>
  );
};
