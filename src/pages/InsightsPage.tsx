import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { InsightData, MoodType } from '../types';
import { LoadingState } from '../components/common/LoadingState';
import { Button } from '../components/common/Button';
import { 
  BarChart3, 
  Flame, 
  BookOpen, 
  PenTool, 
  Brain, 
  Sparkles, 
  Calendar, 
  CheckCircle2, 
  ShieldCheck, 
  Loader2,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

export const InsightsPage: React.FC = () => {
  const [insights, setInsights] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingWeekly, setGeneratingWeekly] = useState(false);
  const [generatingMonthly, setGeneratingMonthly] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState<string | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadInsights = async () => {
    setLoading(true);
    try {
      const data = await api.getInsights();
      setInsights(data);
      if (data.weeklySummary?.summary) {
        setWeeklyReport(data.weeklySummary.summary);
      }
      if (data.monthlySummary?.summary) {
        setMonthlyReport(data.monthlySummary.summary);
      }
    } catch (err: any) {
      console.error('Failed to load insights:', err);
      setError(err?.message || 'Failed to load reflection insights.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const handleGenerateWeekly = async () => {
    setGeneratingWeekly(true);
    setError(null);
    try {
      const res = await api.generateWeeklyReflection();
      setWeeklyReport(res.weeklyReflection);
    } catch (err: any) {
      console.error('Failed to generate weekly reflection:', err);
      setError(err?.message || 'Failed to synthesize weekly reflection. Ensure you have journal entries in your history.');
    } finally {
      setGeneratingWeekly(false);
    }
  };

  const handleGenerateMonthly = async () => {
    setGeneratingMonthly(true);
    setError(null);
    try {
      const res = await api.generateMonthlyReflection();
      setMonthlyReport(res.monthlyReflection);
    } catch (err: any) {
      console.error('Failed to generate monthly reflection:', err);
      setError(err?.message || 'Failed to synthesize monthly reflection.');
    } finally {
      setGeneratingMonthly(false);
    }
  };

  if (loading) {
    return <LoadingState message="Computing reflection metrics and themes..." height="h-[70vh]" />;
  }

  const moodColors: Record<MoodType, string> = {
    great: 'bg-emerald-500',
    good: 'bg-blue-500',
    okay: 'bg-amber-500',
    low: 'bg-indigo-500',
    difficult: 'bg-rose-500',
  };

  const totalMoodEntries: number = insights?.moodDistribution
    ? Number(Object.values(insights.moodDistribution).reduce((a: number, b: any) => a + Number(b || 0), 0))
    : 0;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Reflection Insights & AI Synthesis
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          Explore emotional trends, recurrent themes, and AI-synthesized retrospectives.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2 text-zinc-500 text-xs mb-1">
            <Flame className="w-4 h-4 text-amber-500" />
            <span>Reflection Streak</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {insights?.reflectionStreakDays || 0} <span className="text-xs font-normal text-zinc-400">days</span>
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2 text-zinc-500 text-xs mb-1">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            <span>Total Entries</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {insights?.totalReflections || 0}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2 text-zinc-500 text-xs mb-1">
            <PenTool className="w-4 h-4 text-emerald-500" />
            <span>Words Reflected</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {insights?.totalWordsReflected || 0}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2 text-zinc-500 text-xs mb-1">
            <CheckCircle2 className="w-4 h-4 text-blue-500" />
            <span>Goal Completion</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {insights?.goalsSummary.completionRate || 0}%
          </p>
        </div>
      </div>

      {/* Mood Breakdown & Themes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mood Distribution */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            <span>Emotional & Mood Distribution</span>
          </h3>

          {totalMoodEntries === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">
              No mood tags recorded yet. Select a mood during your journal reflections to see your emotional landscape.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(insights?.moodDistribution || {}).map(([mood, rawCount]) => {
                const count = Number(rawCount) || 0;
                const percentage = totalMoodEntries > 0 ? Math.round((count / totalMoodEntries) * 100) : 0;
                return (
                  <div key={mood} className="text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium capitalize text-zinc-700 dark:text-zinc-300">
                        {mood}
                      </span>
                      <span className="text-zinc-400">
                        {count} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`${moodColors[mood as MoodType] || 'bg-zinc-900'} h-full transition-all`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Themes & Tags */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Recurring Reflection Themes</span>
          </h3>

          {!insights?.topTags || insights.topTags.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">
              No tags identified yet. Tag your entries (e.g., #Career, #Relationships, #Mindset) to identify key life areas.
            </p>
          ) : (
            <div className="space-y-3">
              {insights.topTags.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 text-xs">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    #{item.tag}
                  </span>
                  <span className="text-zinc-400 font-semibold">
                    {item.count} {item.count === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Synthesized Retrospectives Section */}
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Brain className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span>AI Synthesized Retrospectives</span>
        </h2>

        {/* Weekly Report Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Weekly Reflection Synthesis
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Compassionate synthesis of your weekly highs, challenges, patterns, and forward focus.
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleGenerateWeekly}
              isLoading={generatingWeekly}
              leftIcon={<Sparkles className="w-3.5 h-3.5" />}
            >
              {weeklyReport ? 'Regenerate Weekly Synthesis' : 'Synthesize Week'}
            </Button>
          </div>

          {generatingWeekly ? (
            <div className="py-8 text-center text-xs text-zinc-500 flex flex-col items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
              <span>Gemini is synthesizing your journal reflections from this past week...</span>
            </div>
          ) : weeklyReport ? (
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
              {weeklyReport}
            </div>
          ) : (
            <p className="text-xs text-zinc-400 italic py-4 text-center">
              Click "Synthesize Week" to generate an AI reflection summary of your recent journal entries.
            </p>
          )}
        </div>

        {/* Monthly Report Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Monthly Big-Picture Retrospective
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Holistic deep-dive across your 30-day personal trajectory, key breakthroughs, and goal alignment.
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleGenerateMonthly}
              isLoading={generatingMonthly}
              leftIcon={<Brain className="w-3.5 h-3.5" />}
            >
              {monthlyReport ? 'Regenerate Monthly Report' : 'Synthesize Month'}
            </Button>
          </div>

          {generatingMonthly ? (
            <div className="py-8 text-center text-xs text-zinc-500 flex flex-col items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
              <span>Gemini is synthesizing your monthly trajectory...</span>
            </div>
          ) : monthlyReport ? (
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
              {monthlyReport}
            </div>
          ) : (
            <p className="text-xs text-zinc-400 italic py-4 text-center">
              Click "Synthesize Month" to generate your comprehensive monthly retrospective.
            </p>
          )}
        </div>
      </div>

      {/* Non-Medical Disclaimer Notice */}
      <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40 text-xs text-zinc-500 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed text-[11px]">
          <strong>Notice:</strong> Reflection AI insights and retrospectives are intended strictly for personal introspection, habit tracking, and philosophical self-inquiry. Reflection AI does not provide clinical diagnosis, therapy, or medical advice.
        </p>
      </div>
    </div>
  );
};
