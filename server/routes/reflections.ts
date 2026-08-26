import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimiter';
import { adminDb, sanitizeFirestorePayload } from '../firebaseAdmin';
import { generateReflectionResponse } from '../geminiService';

const router = Router();
router.use(requireAuth);

/**
 * POST /api/reflections/weekly - Generate weekly reflection report
 */
router.post('/weekly', rateLimit({ windowMs: 60000, maxRequests: 5 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;

    // Fetch conversations from the past 7-14 days
    const convSnap = await adminDb
      .collection('users')
      .doc(uid)
      .collection('conversations')
      .orderBy('updatedAt', 'desc')
      .limit(15)
      .get();

    if (convSnap.empty) {
      res.status(400).json({
        success: false,
        error: { code: 'NO_DATA', message: 'No journal reflections found to generate a weekly synthesis. Start by writing a few reflections!' },
      });
      return;
    }

    const conversations = convSnap.docs.map(d => d.data());
    const summariesText = conversations
      .map(c => `Reflection: "${c.title}" (Mood: ${c.mood || 'unspecified'}, Tags: ${(c.tags || []).join(', ')})\nSummary: ${c.summary || c.lastMessagePreview || 'No summary'}`)
      .join('\n\n');

    const prompt = `Here is the user's reflection history for this past week:\n\n${summariesText}\n\nPlease generate a compassionate, insightful Weekly Reflection Report following the format.`;

    const aiResult = await generateReflectionResponse({
      mode: 'weekly',
      recentMessages: [{ role: 'user', content: prompt }],
    });

    // Save to insights subcollection
    const nowIso = new Date().toISOString();
    const insightRef = adminDb.collection('users').doc(uid).collection('insights').doc('latest');
    await insightRef.set(sanitizeFirestorePayload({
      weeklySummary: {
        period: `Week of ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        summary: aiResult.text,
        createdAt: nowIso,
      },
      updatedAt: nowIso,
    }), { merge: true });

    res.json({
      success: true,
      data: {
        weeklyReflection: aiResult.text,
        period: `Week of ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      },
    });
  } catch (error: any) {
    console.error('[Reflections Weekly POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'GENERATION_FAILED', message: error?.message || 'Failed to generate weekly reflection.' },
    });
  }
});

/**
 * POST /api/reflections/monthly - Generate monthly reflection report
 */
router.post('/monthly', rateLimit({ windowMs: 60000, maxRequests: 5 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;

    const convSnap = await adminDb
      .collection('users')
      .doc(uid)
      .collection('conversations')
      .orderBy('updatedAt', 'desc')
      .limit(30)
      .get();

    if (convSnap.empty) {
      res.status(400).json({
        success: false,
        error: { code: 'NO_DATA', message: 'No journal reflections found to generate a monthly report.' },
      });
      return;
    }

    const conversations = convSnap.docs.map(d => d.data());
    const summariesText = conversations
      .map(c => `Reflection: "${c.title}" (Date: ${c.createdAt?.slice(0,10)}, Mood: ${c.mood || 'unspecified'})\nSummary: ${c.summary || c.lastMessagePreview || 'Reflection recorded'}`)
      .join('\n\n');

    const prompt = `Here is the user's reflection history for the past month:\n\n${summariesText}\n\nPlease generate a holistic Monthly Reflection Report.`;

    const aiResult = await generateReflectionResponse({
      mode: 'monthly',
      recentMessages: [{ role: 'user', content: prompt }],
    });

    const nowIso = new Date().toISOString();
    const insightRef = adminDb.collection('users').doc(uid).collection('insights').doc('latest');
    await insightRef.set(sanitizeFirestorePayload({
      monthlySummary: {
        period: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        summary: aiResult.text,
        createdAt: nowIso,
      },
      updatedAt: nowIso,
    }), { merge: true });

    res.json({
      success: true,
      data: {
        monthlyReflection: aiResult.text,
        period: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      },
    });
  } catch (error: any) {
    console.error('[Reflections Monthly POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'GENERATION_FAILED', message: error?.message || 'Failed to generate monthly reflection.' },
    });
  }
});

export default router;
