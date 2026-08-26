import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimiter';
import { 
  generateReflectionResponse, 
  generateConversationSummary, 
  generateContentWithFallback 
} from '../geminiService';
import { AIMode } from '../../src/types';

const router = Router();

// Require valid auth token to prevent abuse
router.use(requireAuth);

/**
 * POST /api/ai/generate - Generate reflection response with memory/goal detection
 */
router.post('/generate', rateLimit({ windowMs: 60000, maxRequests: 40 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { 
      mode = 'reflect', 
      recentMessages = [], 
      conversationSummary, 
      userMemories = [], 
      attachedDocuments = [], 
      userSettings 
    } = req.body || {};

    if (!Array.isArray(recentMessages) || recentMessages.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'recentMessages array is required.' },
      });
      return;
    }

    const aiResult = await generateReflectionResponse({
      mode: mode as AIMode,
      recentMessages,
      conversationSummary,
      userMemories,
      attachedDocuments,
      userSettings,
    });

    res.json({
      success: true,
      data: aiResult,
    });
  } catch (error: any) {
    console.error('[AI Generate POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'AI_GENERATION_FAILED', message: error?.message || 'Failed to process reflection.' },
    });
  }
});

/**
 * POST /api/ai/summarize - Generate reflection summary
 */
router.post('/summarize', rateLimit({ windowMs: 60000, maxRequests: 20 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { messages = [] } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'messages array is required.' },
      });
      return;
    }

    const summary = await generateConversationSummary(messages);

    res.json({
      success: true,
      data: { summary },
    });
  } catch (error: any) {
    console.error('[AI Summarize POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SUMMARY_FAILED', message: error?.message || 'Failed to summarize messages.' },
    });
  }
});

/**
 * POST /api/ai/periodic-reflection - Weekly / Monthly reflection synthesis
 */
router.post('/periodic-reflection', rateLimit({ windowMs: 60000, maxRequests: 10 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { type = 'weekly', summariesText = '' } = req.body || {};

    if (!summariesText.trim()) {
      res.status(400).json({
        success: false,
        error: { code: 'NO_DATA', message: 'No reflection summaries provided for synthesis.' },
      });
      return;
    }

    const prompt = type === 'monthly'
      ? `Here is the user's reflection history for the past month:\n\n${summariesText}\n\nPlease generate a compassionate, holistic Monthly Reflection Report covering milestones, patterns, and growth areas.`
      : `Here is the user's reflection history for this past week:\n\n${summariesText}\n\nPlease generate a compassionate, insightful Weekly Reflection Report covering key themes, breakthroughs, and recommended experiments.`;

    const aiResult = await generateReflectionResponse({
      mode: type === 'monthly' ? 'monthly' : 'weekly',
      recentMessages: [{ role: 'user', content: prompt }],
    });

    const now = new Date();
    const periodLabel = type === 'monthly'
      ? now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `Week of ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

    res.json({
      success: true,
      data: {
        text: aiResult.text,
        period: periodLabel,
      },
    });
  } catch (error: any) {
    console.error('[AI Periodic POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SYNTHESIS_FAILED', message: error?.message || 'Failed to generate periodic synthesis.' },
    });
  }
});

/**
 * POST /api/ai/insights-synthesis - Generate holistic dashboard synthesis
 */
router.post('/insights-synthesis', rateLimit({ windowMs: 60000, maxRequests: 10 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { reflectionsText = '', goalsText = '', memoriesText = '' } = req.body || {};

    const prompt = `Analyze this user's recent personal growth data:
Reflections:
${reflectionsText || 'None recorded yet'}

Active Goals:
${goalsText || 'None recorded yet'}

Key Long-Term Memories:
${memoriesText || 'None recorded yet'}

Synthesize the data into JSON with this exact schema:
{
  "aiSynthesisSummary": "2-3 sentences summarizing progress and mindset themes",
  "keyBreakthroughs": ["breakthrough 1", "breakthrough 2"],
  "growthRecommendations": ["recommendation 1", "recommendation 2"]
}`;

    const systemInstruction = "You are a growth analytics AI. Output strictly valid JSON matching the requested schema without markdown code fences.";

    const result = await generateContentWithFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      systemInstruction,
      temperature: 0.4,
    });

    let parsed: any;
    try {
      const cleanJson = result.text.replace(/```json\n?|\n?```/g, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch {
      parsed = {
        aiSynthesisSummary: "Your reflections show consistent intentionality and self-discovery.",
        keyBreakthroughs: ["Maintained continuous self-awareness practices."],
        growthRecommendations: ["Continue tracking morning reflections."],
      };
    }

    res.json({
      success: true,
      data: parsed,
    });
  } catch (error: any) {
    console.error('[AI Insights POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INSIGHTS_FAILED', message: error?.message || 'Failed to synthesize insights.' },
    });
  }
});

export default router;
