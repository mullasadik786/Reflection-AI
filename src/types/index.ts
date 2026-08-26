/**
 * Core Domain Types for Reflection AI
 */

export type AIMode = 
  | 'reflect'
  | 'summarize'
  | 'brainstorm'
  | 'action_plan'
  | 'socratic'
  | 'weekly'
  | 'monthly';

export type MoodType = 'great' | 'good' | 'okay' | 'low' | 'difficult';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
  lastLoginAt: string;
}

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  aiTone: 'empathetic' | 'analytical' | 'direct' | 'socratic' | 'creative';
  aiResponseLength: 'concise' | 'balanced' | 'detailed';
  defaultMode: AIMode;
  memoryEnabled: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string;
  weeklyReflectionDay: string;
  notificationPreferences: {
    inApp: boolean;
    reflectionPrompts: boolean;
    goalMilestones: boolean;
  };
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  mode?: AIMode;
  memoryCandidates?: string[];
  suggestedGoals?: Array<{
    title: string;
    description: string;
    tasks: string[];
    category?: string;
  }>;
  tokenCount?: number;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  summary?: string;
  mode: AIMode;
  mood?: MoodType;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  messageCount: number;
  lastMessagePreview?: string;
  attachedDocumentIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GoalTask {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  progress: number; // 0 to 100
  status: 'not_started' | 'in_progress' | 'completed' | 'on_hold';
  targetDate?: string;
  tasks: GoalTask[];
  sourceConversationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AIMemory {
  id: string;
  userId: string;
  content: string;
  category?: string;
  source: 'conversation' | 'manual' | 'document';
  sourceConversationId?: string;
  confidence?: number;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Memory = AIMemory;

export interface DocumentItem {
  id: string;
  userId: string;
  name: string;
  size: number;
  mimeType: string;
  textContent: string;
  summary?: string;
  extractedKeywords?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InsightData {
  id: string;
  userId: string;
  totalReflections: number;
  totalWordsReflected: number;
  reflectionStreakDays: number;
  lastReflectionDate?: string;
  moodDistribution: Record<MoodType, number>;
  topThemes: Array<{ theme: string; count: number }>;
  topTags: Array<{ tag: string; count: number }>;
  goalsSummary: {
    total: number;
    completed: number;
    inProgress: number;
    completionRate: number;
  };
  weeklySummary?: {
    period: string;
    summary: string;
    keyThemes: string[];
    actionItems: string[];
    createdAt: string;
  };
  monthlySummary?: {
    period: string;
    summary: string;
    milestones: string[];
    growthAreas: string[];
    createdAt: string;
  };
  updatedAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}
