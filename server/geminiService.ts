import { GoogleGenAI } from '@google/genai';
import { AIMode, UserSettings } from '../src/types';

let genAIClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('[Gemini Service] GEMINI_API_KEY is not set in environment.');
    }
    genAIClient = new GoogleGenAI({ apiKey: apiKey || '' });
  }
  return genAIClient;
}

// Fallback ladder as required by resilience protocol
const MODEL_FALLBACK_LADDER = [
  'gemini-2.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

export interface GeminiContextOptions {
  mode: AIMode;
  conversationSummary?: string;
  userMemories?: string[];
  attachedDocuments?: Array<{ name: string; content: string }>;
  userSettings?: Partial<UserSettings>;
  recentMessages: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface GeminiResponseOutput {
  text: string;
  memoryCandidates?: string[];
  suggestedGoals?: Array<{
    title: string;
    description: string;
    tasks: string[];
    category?: string;
  }>;
  modelUsed: string;
}

/**
 * Resilient helper executing content generation with automated fallback ladder
 */
export async function generateContentWithFallback(params: {
  contents: any[];
  systemInstruction?: string;
  temperature?: number;
}): Promise<{ text: string; modelUsed: string }> {
  const ai = getGenAI();

  let lastError: any = null;

  for (const model of MODEL_FALLBACK_LADDER) {
    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.7,
        },
      });

      const text = response.text || '';
      return { text, modelUsed: model };
    } catch (err: any) {
      console.warn(`[Gemini Fallback] Model ${model} failed:`, err?.message || err);
      lastError = err;
      // If error is recoverable or model not found/unavailable, try next in ladder
      const statusCode = err?.status || err?.statusCode || 0;
      const isRecoverable = 
        statusCode === 429 || 
        statusCode === 503 || 
        statusCode === 404 || 
        statusCode === 500 ||
        err?.message?.includes('not found') ||
        err?.message?.includes('Resource has been exhausted') ||
        err?.message?.includes('overloaded');

      if (!isRecoverable && MODEL_FALLBACK_LADDER.indexOf(model) === MODEL_FALLBACK_LADDER.length - 1) {
        break;
      }
    }
  }

  throw new Error(`All Gemini models in fallback ladder failed: ${lastError?.message || 'Unknown error'}`);
}

function getSystemInstruction(mode: AIMode, settings?: Partial<UserSettings>): string {
  const tone = settings?.aiTone || 'empathetic';
  const length = settings?.aiResponseLength || 'balanced';

  let toneDirective = '';
  switch (tone) {
    case 'analytical':
      toneDirective = 'Adopt an analytical, objective, and structured perspective. Focus on logic, causal links, and cognitive patterns.';
      break;
    case 'direct':
      toneDirective = 'Be concise, candid, and direct. Cut through ambiguity with clear observations and straight questions.';
      break;
    case 'socratic':
      toneDirective = 'Emphasize deep Socratic inquiry. Ask probing, thoughtful questions to help the user uncover their own answers rather than providing solutions.';
      break;
    case 'creative':
      toneDirective = 'Be expansive, imaginative, and encouraging. Explore metaphorical and non-linear perspectives.';
      break;
    case 'empathetic':
    default:
      toneDirective = 'Be warm, compassionate, calm, and non-judgmental. Hold space for vulnerability while offering balanced clarity.';
      break;
  }

  let lengthDirective = '';
  switch (length) {
    case 'concise':
      lengthDirective = 'Keep responses brief and punchy (1 to 2 paragraphs or bullet points).';
      break;
    case 'detailed':
      lengthDirective = 'Provide comprehensive, thorough exploration with deep nuance and detailed breakdown.';
      break;
    case 'balanced':
    default:
      lengthDirective = 'Keep responses well-balanced (2 to 4 concise paragraphs or clean sections).';
      break;
  }

  const baseSafety = `
You are Reflection AI, a thoughtful, confidential personal reflection companion.
Core Principles:
1. You are an AI mirror and reflection partner, not a human. Never claim human identity.
2. You do not provide medical, clinical, psychological, or legal diagnoses. If serious distress or crisis is mentioned, gently encourage reaching out to trusted human professionals or crisis resources.
3. Distinguish user-stated facts from AI interpretations.
4. Protect privacy and focus exclusively on the user's personal growth, clarity, and intentionality.
${toneDirective}
${lengthDirective}
`;

  switch (mode) {
    case 'summarize':
      return `${baseSafety}
MODE: SUMMARY & SYNTHESIS
Your objective: Extract core meaning and synthesize the user's reflection into a clean, scannable format:
- **Key Points**: Essential facts and thoughts shared.
- **Underlying Themes & Patterns**: Core emotions, values, or mental models at play.
- **Takeaways & Actionable Insights**: What this means for the user's path forward.
At the end, if the user mentioned a significant personal fact/preference, add a candidate memory tag in format:
<!--MEMORY_CANDIDATE: User is ...-->
`;

    case 'brainstorm':
      return `${baseSafety}
MODE: BRAINSTORMING & PERSPECTIVES
Your objective: Generate creative, diverse angles, alternative solutions, and unexplored possibilities based on what the user shared.
- Provide 3-5 distinct, thought-provoking perspectives or ideas.
- Challenge unstated assumptions gently.
- Encourage experimental thinking.
`;

    case 'action_plan':
      return `${baseSafety}
MODE: ACTION PLAN
Your objective: Transform the user's reflection into a practical, empowering step-by-step roadmap:
- **Core Objective**: Defined in one clear sentence.
- **Milestones & Concrete Next Steps**: Ordered by sequence or impact.
- **Priority & Suggested Timeline**: Realistic pace.
- **Potential Obstacles & Mitigations**: How to navigate roadblocks.

At the very end of your response, output a structured goal recommendation block formatted exactly as:
\`\`\`goal_suggestion
{
  "title": "Short title of the goal",
  "description": "Brief description",
  "category": "Career | Personal | Health | Learning | Mindset",
  "tasks": ["Step 1", "Step 2", "Step 3"]
}
\`\`\`
`;

    case 'socratic':
      return `${baseSafety}
MODE: SOCRATIC COACH
Your objective: Do not give direct answers or advice. Instead, ask 2 to 3 powerful, open-ended Socratic questions that guide the user to look beneath the surface, examine their assumptions, and discover their own inner wisdom.
`;

    case 'weekly':
      return `${baseSafety}
MODE: WEEKLY REFLECTION SYNTHESIS
Your objective: Provide a holistic weekly review of the user's reflections:
- **Weekly Highlights & Shifts**: Key events and internal shifts.
- **Dominant Themes**: What recurring threads appeared this week.
- **Wins & Growth Moments**: Progress made, obstacles overcome.
- **Intentions for Next Week**: Recommended focus areas.
`;

    case 'monthly':
      return `${baseSafety}
MODE: MONTHLY REFLECTION REPORT
Your objective: Deliver an elevated, high-level monthly perspective:
- **Monthly Trajectory**: Where the user started the month vs where they are now.
- **Major Milestones & Key Lessons**: What worked and what was learned.
- **Growth Areas & Blind Spots**: Gentle observations on areas for further reflection.
- **Horizon & Next Month Priorities**: Strategic personal focus for the coming month.
`;

    case 'reflect':
    default:
      return `${baseSafety}
MODE: DEEP REFLECTION & DIALOGUE
Your objective: Act as an insightful, supportive sounding board. Reflect back what you hear, validate genuine feelings without toxic positivity, uncover underlying motivations, and ask one natural, thought-provoking follow-up question.

If the user reveals a lasting fact, preference, or life circumstance (e.g. "I work as a software engineer", "I am training for a marathon", "My core value is family"), output an optional memory candidate tag at the very bottom:
<!--MEMORY_CANDIDATE: User is currently ...-->
`;
  }
}

/**
 * Process a conversation turn with Gemini
 */
export async function generateReflectionResponse(options: GeminiContextOptions): Promise<GeminiResponseOutput> {
  const systemInstruction = getSystemInstruction(options.mode, options.userSettings);

  const contextBlocks: string[] = [];

  // 1. User Memories (if enabled)
  if (options.userSettings?.memoryEnabled !== false && options.userMemories && options.userMemories.length > 0) {
    contextBlocks.push(`[CONFIRMED USER MEMORIES]:\n${options.userMemories.map(m => `- ${m}`).join('\n')}`);
  }

  // 2. Rolling Conversation Summary
  if (options.conversationSummary) {
    contextBlocks.push(`[PREVIOUS CONVERSATION SUMMARY]:\n${options.conversationSummary}`);
  }

  // 3. Attached Document Context
  if (options.attachedDocuments && options.attachedDocuments.length > 0) {
    contextBlocks.push(
      `[ATTACHED PERSONAL DOCUMENTS FOR CONTEXT]:\n` +
      options.attachedDocuments.map(d => `--- Document: ${d.name} ---\n${d.content.slice(0, 4000)}`).join('\n\n')
    );
  }

  // Build message sequence
  const contents: any[] = [];

  if (contextBlocks.length > 0) {
    contents.push({
      role: 'user',
      parts: [{ text: `[BACKGROUND CONTEXT FOR THIS REFLECTION]\n${contextBlocks.join('\n\n')}\n[END OF CONTEXT]` }],
    });
    contents.push({
      role: 'model',
      parts: [{ text: 'Understood. I have integrated your background context, memories, and documents. How can I support your reflection today?' }],
    });
  }

  // Add recent messages
  for (const msg of options.recentMessages) {
    contents.push({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    });
  }

  const { text: rawText, modelUsed } = await generateContentWithFallback({
    contents,
    systemInstruction,
    temperature: options.mode === 'brainstorm' ? 0.85 : 0.65,
  });

  // Extract memory candidates
  const memoryCandidates: string[] = [];
  const memoryRegex = /<!--MEMORY_CANDIDATE:\s*([\s\S]*?)-->/g;
  let memMatch;
  while ((memMatch = memoryRegex.exec(rawText)) !== null) {
    const candidate = memMatch[1]?.trim();
    if (candidate && candidate.length > 5) {
      memoryCandidates.push(candidate);
    }
  }

  // Extract suggested goal JSON block if present
  const suggestedGoals: Array<{ title: string; description: string; tasks: string[]; category?: string }> = [];
  const goalRegex = /```goal_suggestion\s*([\s\S]*?)\s*```/;
  const goalMatch = goalRegex.exec(rawText);
  if (goalMatch && goalMatch[1]) {
    try {
      const parsedGoal = JSON.parse(goalMatch[1]);
      if (parsedGoal.title) {
        suggestedGoals.push({
          title: parsedGoal.title,
          description: parsedGoal.description || '',
          category: parsedGoal.category || 'Personal Growth',
          tasks: Array.isArray(parsedGoal.tasks) ? parsedGoal.tasks : [],
        });
      }
    } catch (e) {
      console.warn('Failed to parse goal_suggestion JSON:', e);
    }
  }

  // Clean raw tags out of the rendered text
  let cleanedText = rawText
    .replace(/<!--MEMORY_CANDIDATE:\s*[\s\S]*?-->/g, '')
    .replace(/```goal_suggestion\s*[\s\S]*?\s*```/g, '')
    .trim();

  return {
    text: cleanedText,
    memoryCandidates: memoryCandidates.length > 0 ? memoryCandidates : undefined,
    suggestedGoals: suggestedGoals.length > 0 ? suggestedGoals : undefined,
    modelUsed,
  };
}

/**
 * Generate rolling summary of conversation
 */
export async function generateConversationSummary(messages: Array<{ role: string; content: string }>): Promise<string> {
  const formattedTranscript = messages
    .map(m => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n');

  const prompt = `
Summarize this private reflection conversation in 2-3 dense, meaningful sentences capturing the core topic, key emotional states, and insights achieved so far.

Transcript:
${formattedTranscript}
`;

  const { text } = await generateContentWithFallback({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: 'You are an executive summarizer creating concise memory representations for reflection journals.',
    temperature: 0.3,
  });

  return text.trim();
}
