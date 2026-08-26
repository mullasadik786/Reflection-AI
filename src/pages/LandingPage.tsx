import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Sparkles, 
  ShieldCheck, 
  Brain, 
  Target, 
  Lock, 
  Compass, 
  ArrowRight, 
  CheckCircle2, 
  Flame,
  BarChart3
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full max-w-4xl py-12 md:py-20 text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 mb-8">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Zero Data Sharing • Strict User-Isolated Firestore Rules</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 leading-[1.15] mb-6">
          A truly private space for your thoughts, reflections, and growth.
        </h1>

        <p className="max-w-2xl text-base sm:text-lg text-zinc-600 dark:text-zinc-400 mb-10 leading-relaxed">
          Reflection AI combines deep Socratic inquiry, multi-turn reasoning with Gemini, and long-term memory with absolute cryptographic ownership of your journal entries.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto justify-center">
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate(user ? '/dashboard' : '/login')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="w-full sm:w-auto"
          >
            {user ? 'Open Dashboard' : 'Begin Free Reflection'}
          </Button>

          <Link
            to="/privacy"
            className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 py-2.5 px-4 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Read Privacy Architecture →
          </Link>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="w-full max-w-5xl py-12 border-t border-zinc-200 dark:border-zinc-800">
        <h2 className="text-2xl font-bold text-center text-zinc-900 dark:text-zinc-100 mb-12">
          Structured for meaningful self-discovery
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 flex items-center justify-center mb-4">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              Socratic Dialogue
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Engage with an intelligent sounding board that asks probing questions, challenges assumptions, and helps uncover deeper emotional clarity.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center mb-4">
              <Brain className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              Consensual Long-Term Memory
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Gemini proposes memories when you share significant insights, but never retains anything without your explicit approval. Full control at all times.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center mb-4">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              Action Plan Conversion
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Transform unstructured journal reflections directly into tracked personal milestones, structured checklists, and measurable habit changes.
            </p>
          </div>
        </div>
      </section>

      {/* Security Architecture Section */}
      <section className="w-full max-w-4xl py-12 my-6 rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Enterprise-Grade Privacy Guarantees
            </h3>
            <p className="text-xs text-zinc-500">Security principles enforced in production</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Owner-Bound Access:</strong> Every document path is secured with `request.auth.uid == userId` rules.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Zero Key Leakage:</strong> Gemini API keys are strictly confined to the backend server environment.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Complete Data Portability:</strong> Export your complete journal history in open JSON format anytime.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Permanent Deletion:</strong> Delete your account with one click to permanently purge all documents.</span>
          </div>
        </div>
      </section>
    </div>
  );
};
