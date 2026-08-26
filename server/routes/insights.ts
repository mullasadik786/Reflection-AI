import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb } from '../firebaseAdmin';
import { InsightData, MoodType } from '../../src/types';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/insights - Compute comprehensive personal insights
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;

    // 1. Fetch conversations
    const convSnap = await adminDb.collection('users').doc(uid).collection('conversations').get();
    const conversations = convSnap.docs.map(d => d.data());

    // 2. Fetch goals
    const goalsSnap = await adminDb.collection('users').doc(uid).collection('goals').get();
    const goals = goalsSnap.docs.map(d => d.data());

    // 3. Fetch latest insight document
    const insightDoc = await adminDb.collection('users').doc(uid).collection('insights').doc('latest').get();
    const savedInsight = insightDoc.exists ? insightDoc.data() : {};

    // Calculate metrics
    const totalReflections = conversations.length;

    // Mood distribution
    const moodDistribution: Record<MoodType, number> = {
      great: 0,
      good: 0,
      okay: 0,
      low: 0,
      difficult: 0,
    };

    const tagCounts: Record<string, number> = {};
    const themeCounts: Record<string, number> = {};
    let totalWords = 0;

    // Streak calculation
    const datesWithReflections = new Set<string>();

    conversations.forEach(c => {
      if (c.mood && moodDistribution[c.mood as MoodType] !== undefined) {
        moodDistribution[c.mood as MoodType]++;
      }
      if (Array.isArray(c.tags)) {
        c.tags.forEach((tag: string) => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      }
      if (c.createdAt) {
        datesWithReflections.add(c.createdAt.slice(0, 10));
      }
      if (c.summary) {
        totalWords += c.summary.split(/\s+/).length;
      }
    });

    // Calculate streak
    let streakDays = 0;
    const sortedDates = Array.from(datesWithReflections).sort().reverse();
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    if (sortedDates.length > 0) {
      if (sortedDates[0] === todayStr || sortedDates[0] === yesterdayStr) {
        streakDays = 1;
        let checkDate = new Date(sortedDates[0]);
        for (let i = 1; i < sortedDates.length; i++) {
          checkDate.setDate(checkDate.getDate() - 1);
          const expected = checkDate.toISOString().slice(0, 10);
          if (sortedDates[i] === expected) {
            streakDays++;
          } else {
            break;
          }
        }
      }
    }

    const topTags = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const goalsTotal = goals.length;
    const goalsCompleted = goals.filter(g => g.status === 'completed' || g.progress === 100).length;
    const goalsInProgress = goals.filter(g => g.status === 'in_progress' || (g.progress > 0 && g.progress < 100)).length;
    const completionRate = goalsTotal > 0 ? Math.round((goalsCompleted / goalsTotal) * 100) : 0;

    const insightsPayload: InsightData = {
      id: 'latest',
      userId: uid,
      totalReflections,
      totalWordsReflected: totalWords,
      reflectionStreakDays: streakDays,
      lastReflectionDate: sortedDates[0] || undefined,
      moodDistribution,
      topThemes: topTags.map(t => ({ theme: t.tag, count: t.count })),
      topTags,
      goalsSummary: {
        total: goalsTotal,
        completed: goalsCompleted,
        inProgress: goalsInProgress,
        completionRate,
      },
      weeklySummary: savedInsight?.weeklySummary,
      monthlySummary: savedInsight?.monthlySummary,
      updatedAt: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: insightsPayload,
    });
  } catch (error: any) {
    console.error('[Insights GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INSIGHTS_ERROR', message: 'Failed to compute insights.' },
    });
  }
});

export default router;
