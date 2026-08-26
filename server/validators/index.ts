import { z } from 'zod';

export const CreateConversationSchema = z.object({
  title: z.string().trim().max(120).optional(),
  mode: z.enum(['reflect', 'summarize', 'brainstorm', 'action_plan', 'socratic', 'weekly', 'monthly']).default('reflect'),
  mood: z.enum(['great', 'good', 'okay', 'low', 'difficult']).optional(),
  tags: z.array(z.string().trim().max(30)).max(10).optional().default([]),
  initialMessage: z.string().trim().max(10000).optional(),
  attachedDocumentIds: z.array(z.string()).max(5).optional().default([]),
});

export const UpdateConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  favorite: z.boolean().optional(),
  archived: z.boolean().optional(),
  tags: z.array(z.string().trim().max(30)).max(10).optional(),
  mood: z.enum(['great', 'good', 'okay', 'low', 'difficult']).optional(),
  summary: z.string().max(2000).optional(),
});

export const SendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message content cannot be empty').max(10000, 'Message cannot exceed 10,000 characters'),
  mode: z.enum(['reflect', 'summarize', 'brainstorm', 'action_plan', 'socratic', 'weekly', 'monthly']).optional(),
  attachedDocumentIds: z.array(z.string()).max(5).optional().default([]),
});

export const CreateGoalSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(150),
  description: z.string().trim().max(2000).default(''),
  category: z.string().trim().max(50).default('Personal Growth'),
  targetDate: z.string().optional(),
  tasks: z.array(z.object({
    title: z.string().trim().min(1).max(200),
    completed: z.boolean().default(false),
  })).max(30).default([]),
  sourceConversationId: z.string().optional(),
});

export const UpdateGoalSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().max(50).optional(),
  status: z.enum(['not_started', 'in_progress', 'completed', 'on_hold']).optional(),
  progress: z.number().min(0).max(100).optional(),
  targetDate: z.string().optional(),
  tasks: z.array(z.object({
    id: z.string(),
    title: z.string().trim().min(1).max(200),
    completed: z.boolean(),
    completedAt: z.string().optional(),
  })).max(30).optional(),
});

export const CreateMemorySchema = z.object({
  content: z.string().trim().min(1, 'Memory content is required').max(1000),
  category: z.string().trim().max(50).optional().default('General'),
  source: z.enum(['conversation', 'manual', 'document']).default('manual'),
  sourceConversationId: z.string().optional(),
  approved: z.boolean().default(true),
});

export const UpdateMemorySchema = z.object({
  content: z.string().trim().min(1).max(1000).optional(),
  category: z.string().trim().max(50).optional(),
  approved: z.boolean().optional(),
});

export const UploadDocumentSchema = z.object({
  name: z.string().trim().min(1).max(200),
  textContent: z.string().trim().min(1, 'Extracted text cannot be empty').max(150000, 'Document text exceeds maximum size (150k chars)'),
  size: z.number().max(10 * 1024 * 1024, 'File size must be under 10MB'),
  mimeType: z.string().max(100),
});

export const UpdateSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  accentColor: z.string().max(30).optional(),
  aiTone: z.enum(['empathetic', 'analytical', 'direct', 'socratic', 'creative']).optional(),
  aiResponseLength: z.enum(['concise', 'balanced', 'detailed']).optional(),
  defaultMode: z.enum(['reflect', 'summarize', 'brainstorm', 'action_plan', 'socratic', 'weekly', 'monthly']).optional(),
  memoryEnabled: z.boolean().optional(),
  dailyReminderEnabled: z.boolean().optional(),
  dailyReminderTime: z.string().optional(),
  weeklyReflectionDay: z.string().optional(),
  notificationPreferences: z.object({
    inApp: z.boolean(),
    reflectionPrompts: z.boolean(),
    goalMilestones: z.boolean(),
  }).optional(),
});
