import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Lock, 
  Server, 
  Database, 
  Brain, 
  EyeOff, 
  FileCheck, 
  ArrowLeft 
} from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-16">
      {/* Back link */}
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </Link>

      {/* Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300 mb-4">
          <ShieldCheck className="w-4 h-4" />
          <span>Cryptographic Owner Isolation Active</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
          Privacy Architecture & Security Principles
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
          How Reflection AI safeguards your personal journal reflections, memories, and documents.
        </p>
      </div>

      {/* Core Privacy Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
            Owner-Bound Data Isolation
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            All user records (conversations, messages, memories, goals, and vault documents) reside strictly under <code>/users/[userId]</code> subcollections protected by deterministic Firestore Security Rules enforcing <code>request.auth.uid == &quot;userId&quot;</code>.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center mb-4">
            <Server className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
            Zero API Key Exposure
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Client applications never receive or store Gemini API secrets. All AI interactions pass through an authenticated Node.js / Express backend verifying Firebase ID tokens before proxying requests.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center mb-4">
            <EyeOff className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
            Consensual AI Memory
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Gemini cannot write silently to your long-term memory. Extracted memories appear as candidate cards requiring your explicit approval, and can be edited or deleted anytime.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center mb-4">
            <FileCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
            Full Portability & Hard Purge
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            You own 100% of your reflections. Export your complete journal history in open JSON format anytime, or permanently purge your account and all database records with a single click.
          </p>
        </div>
      </div>

      {/* Security Rule Sample Code */}
      <div className="rounded-2xl border border-zinc-200 bg-zinc-900 text-white p-6 dark:border-zinc-800">
        <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-400" />
          <span>Active Firestore Security Rules</span>
        </h3>
        <p className="text-xs text-zinc-400 mb-4">
          Every read, write, and delete query is cryptographically evaluated against user authentication claims.
        </p>
        <pre className="text-xs font-mono bg-black/50 p-4 rounded-xl overflow-x-auto text-zinc-300">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`}
        </pre>
      </div>

      {/* Non-Medical Introspection Policy */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-semibold text-sm">
          <Brain className="w-4 h-4 text-indigo-500" />
          <span>Non-Medical Introspection & Safety Policy</span>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Reflection AI is designed as a philosophical sounding board, personal journal, and goal organizer. It is not a medical device, psychotherapeutic provider, or crisis intervention service. If you are experiencing acute distress or a mental health crisis, please reach out to licensed professional care or local crisis hotlines.
        </p>
      </div>
    </div>
  );
};
