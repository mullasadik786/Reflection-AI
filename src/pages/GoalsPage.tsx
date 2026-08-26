import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Goal } from '../types';
import { GoalCard } from '../components/goals/GoalCard';
import { GoalModal } from '../components/goals/GoalModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import { Target, Plus, CheckCircle2, Clock, ListFilter } from 'lucide-react';

export const GoalsPage: React.FC = () => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);

  const loadGoals = async () => {
    setLoading(true);
    try {
      const data = await api.getGoals();
      setGoals(data);
    } catch (err) {
      console.error('Failed to load goals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const handleCreateOrUpdateGoal = async (goalData: any) => {
    if (editingGoal) {
      const updated = await api.updateGoal(editingGoal.id, goalData);
      setGoals(prev => prev.map(g => (g.id === editingGoal.id ? updated : g)));
    } else {
      const created = await api.createGoal(goalData);
      setGoals(prev => [created, ...prev]);
    }
    setEditingGoal(null);
  };

  const handleUpdateGoalDirect = async (id: string, updates: Partial<Goal>) => {
    try {
      const updated = await api.updateGoal(id, updates);
      setGoals(prev => prev.map(g => (g.id === id ? updated : g)));
    } catch (err) {
      console.error('Failed to update goal:', err);
    }
  };

  const handleDeleteGoal = async () => {
    if (!deletingGoalId) return;
    try {
      await api.deleteGoal(deletingGoalId);
      setGoals(prev => prev.filter(g => g.id !== deletingGoalId));
      setDeletingGoalId(null);
    } catch (err) {
      console.error('Failed to delete goal:', err);
    }
  };

  const filteredGoals = goals.filter(g => {
    if (filterStatus === 'all') return true;
    return g.status === filterStatus;
  });

  const completedCount = goals.filter(g => g.status === 'completed').length;
  const inProgressCount = goals.filter(g => g.status === 'in_progress').length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Personal Goals & Milestones
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Turn your journal reflections and insights into clear, measurable actions.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingGoal(null);
            setIsModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create Goal
        </Button>
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Total Tracked</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{goals.length}</p>
          </div>
          <div className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-zinc-600 dark:text-zinc-300">
            <Target className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">In Progress</p>
            <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{inProgressCount}</p>
          </div>
          <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Completed</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{completedCount}</p>
          </div>
          <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2 text-xs">
        <span className="text-zinc-400 text-xs font-medium mr-2 flex items-center gap-1">
          <ListFilter className="w-3.5 h-3.5" /> Status:
        </span>
        {[
          { id: 'all', label: 'All Goals' },
          { id: 'in_progress', label: 'In Progress' },
          { id: 'completed', label: 'Completed' },
          { id: 'not_started', label: 'Not Started' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              filterStatus === tab.id
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {loading ? (
        <LoadingState height="h-64" />
      ) : filteredGoals.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6" />}
          title={goals.length === 0 ? "No goals created yet" : "No goals match filter"}
          description={
            goals.length === 0
              ? "Create your first goal or have Gemini extract action plans from your journal entries."
              : "Try switching status filters or create a new goal."
          }
          actionText="Create New Goal"
          onAction={() => {
            setEditingGoal(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map(goal => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onUpdate={handleUpdateGoalDirect}
              onDelete={async (id) => setDeletingGoalId(id)}
              onEdit={(g) => {
                setEditingGoal(g);
                setIsModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      <GoalModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleCreateOrUpdateGoal}
        initialGoal={editingGoal}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingGoalId}
        onClose={() => setDeletingGoalId(null)}
        onConfirm={handleDeleteGoal}
        title="Delete Goal"
        message="Are you sure you want to delete this goal and its milestone tasks? This action cannot be undone."
        variant="danger"
        confirmText="Delete Goal"
      />
    </div>
  );
};
