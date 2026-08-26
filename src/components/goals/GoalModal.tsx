import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Goal } from '../../types';
import { Plus, Trash2 } from 'lucide-react';

export interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (goalData: any) => Promise<void>;
  initialGoal?: Goal | null;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialGoal,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal Growth');
  const [targetDate, setTargetDate] = useState('');
  const [tasks, setTasks] = useState<Array<{ id?: string; title: string; completed: boolean }>>([
    { title: '', completed: false },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialGoal) {
      setTitle(initialGoal.title);
      setDescription(initialGoal.description || '');
      setCategory(initialGoal.category || 'Personal Growth');
      setTargetDate(initialGoal.targetDate || '');
      setTasks(
        initialGoal.tasks && initialGoal.tasks.length > 0
          ? initialGoal.tasks.map(t => ({ id: t.id, title: t.title, completed: t.completed }))
          : [{ title: '', completed: false }]
      );
    } else {
      setTitle('');
      setDescription('');
      setCategory('Personal Growth');
      setTargetDate('');
      setTasks([{ title: '', completed: false }]);
    }
    setError(null);
  }, [initialGoal, isOpen]);

  const handleAddTask = () => {
    setTasks([...tasks, { title: '', completed: false }]);
  };

  const handleTaskChange = (index: number, text: string) => {
    const next = [...tasks];
    next[index].title = text;
    setTasks(next);
  };

  const handleRemoveTask = (index: number) => {
    setTasks(tasks.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a goal title.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const validTasks = tasks
        .filter(t => t.title.trim().length > 0)
        .map((t, idx) => ({
          id: t.id || `task_${Date.now()}_${idx}`,
          title: t.title.trim(),
          completed: t.completed,
        }));

      await onSave({
        title: title.trim(),
        description: description.trim(),
        category,
        targetDate: targetDate || undefined,
        tasks: validTasks,
      });
      onClose();
    } catch (err: any) {
      console.error('Failed to save goal:', err);
      setError(err?.message || 'Failed to save goal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialGoal ? 'Edit Goal' : 'Create New Goal'}
      description="Define a personal goal with actionable steps to track your growth."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <Input
          label="Goal Title *"
          placeholder="e.g., Master Cloud AI Engineering"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div>
          <label className="block text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4] mb-1.5">
            Description & Purpose
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why is this goal meaningful? What outcome are you working toward?"
            className="w-full rounded-xl border border-[#E5E3D8] px-3.5 py-2 text-sm bg-white text-[#34342F] focus:outline-none focus:ring-2 focus:ring-[#5A5A40] dark:bg-[#1C1C18] dark:border-[#2D2D26] dark:text-[#EDECE4]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4] mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#E5E3D8] px-3.5 py-2 text-sm bg-white text-[#34342F] focus:outline-none focus:ring-2 focus:ring-[#5A5A40] dark:bg-[#1C1C18] dark:border-[#2D2D26] dark:text-[#EDECE4]"
            >
              <option value="Personal Growth">Personal Growth</option>
              <option value="Career & Skills">Career & Skills</option>
              <option value="Health & Wellness">Health & Wellness</option>
              <option value="Relationships">Relationships</option>
              <option value="Mindset & Habits">Mindset & Habits</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4] mb-1.5">
              Target Date (Optional)
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-xl border border-[#E5E3D8] px-3.5 py-2 text-sm bg-white text-[#34342F] focus:outline-none focus:ring-2 focus:ring-[#5A5A40] dark:bg-[#1C1C18] dark:border-[#2D2D26] dark:text-[#EDECE4]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4]">
              Milestone Tasks
            </label>
            <button
              type="button"
              onClick={handleAddTask}
              className="text-xs font-medium text-[#5A5A40] dark:text-[#A7C87D] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {tasks.map((task, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Step ${idx + 1}...`}
                  value={task.title}
                  onChange={(e) => handleTaskChange(idx, e.target.value)}
                  className="flex-1 rounded-xl border border-[#E5E3D8] px-3.5 py-1.5 text-xs bg-white text-[#34342F] focus:outline-none focus:ring-2 focus:ring-[#5A5A40] dark:bg-[#1C1C18] dark:border-[#2D2D26] dark:text-[#EDECE4]"
                />
                {tasks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveTask(idx)}
                    className="p-1 text-[#8A8870] hover:text-rose-700 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {error && <p className="text-xs text-rose-700">{error}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-[#F0EFE8] dark:border-[#2D2D26]">
          <Button variant="outline" size="sm" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" isLoading={loading}>
            {initialGoal ? 'Save Changes' : 'Create Goal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
