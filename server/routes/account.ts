import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb, adminAuth } from '../firebaseAdmin';

const router = Router();
router.use(requireAuth);

/**
 * POST /api/export - Export all user reflection data as JSON
 */
router.post('/export', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;

    // 1. Fetch profile
    const profileSnap = await adminDb.collection('users').doc(uid).collection('profile').doc('info').get();
    const profile = profileSnap.exists ? profileSnap.data() : null;

    // 2. Fetch settings
    const settingsSnap = await adminDb.collection('users').doc(uid).collection('settings').doc('preferences').get();
    const settings = settingsSnap.exists ? settingsSnap.data() : null;

    // 3. Fetch conversations and nested messages
    const convSnap = await adminDb.collection('users').doc(uid).collection('conversations').get();
    const conversations = [];

    for (const doc of convSnap.docs) {
      const messagesSnap = await doc.ref.collection('messages').orderBy('createdAt', 'asc').get();
      const messages = messagesSnap.docs.map(m => ({ id: m.id, ...m.data() }));
      conversations.push({
        id: doc.id,
        ...doc.data(),
        messages,
      });
    }

    // 4. Fetch goals
    const goalsSnap = await adminDb.collection('users').doc(uid).collection('goals').get();
    const goals = goalsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // 5. Fetch memories
    const memoriesSnap = await adminDb.collection('users').doc(uid).collection('memories').get();
    const memories = memoriesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // 6. Fetch documents metadata
    const docsSnap = await adminDb.collection('users').doc(uid).collection('documents').get();
    const documents = docsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // 7. Fetch insights
    const insightsSnap = await adminDb.collection('users').doc(uid).collection('insights').get();
    const insights = insightsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const exportBundle = {
      exportMetadata: {
        appName: 'Reflection AI',
        exportedAt: new Date().toISOString(),
        userUid: uid,
        version: '1.0.0',
      },
      profile,
      settings,
      conversations,
      goals,
      memories,
      documents,
      insights,
    };

    res.json({
      success: true,
      data: exportBundle,
    });
  } catch (error: any) {
    console.error('[Export POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'EXPORT_FAILED', message: 'Failed to generate user data export.' },
    });
  }
});

/**
 * DELETE /api/account - Permanently delete user data and account
 */
router.delete('/account', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;

    // Helper to delete all docs in a subcollection
    const deleteSubcollection = async (collectionName: string) => {
      const colRef = adminDb.collection('users').doc(uid).collection(collectionName);
      const snapshot = await colRef.get();
      const batch = adminDb.batch();
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    };

    // 1. Delete conversation messages and conversations
    const convSnap = await adminDb.collection('users').doc(uid).collection('conversations').get();
    for (const doc of convSnap.docs) {
      const messagesSnap = await doc.ref.collection('messages').get();
      const msgBatch = adminDb.batch();
      messagesSnap.docs.forEach(m => msgBatch.delete(m.ref));
      await msgBatch.commit();
    }
    await deleteSubcollection('conversations');

    // 2. Delete goals, memories, documents, insights, settings, profile
    await deleteSubcollection('goals');
    await deleteSubcollection('memories');
    await deleteSubcollection('documents');
    await deleteSubcollection('insights');
    await deleteSubcollection('settings');
    await deleteSubcollection('profile');

    // 3. Delete top-level user doc
    await adminDb.collection('users').doc(uid).delete();

    // 4. Delete Firebase Auth user
    try {
      await adminAuth.deleteUser(uid);
    } catch (authErr) {
      console.warn('Firebase Auth user deletion notice:', authErr);
    }

    res.json({
      success: true,
      data: { deleted: true },
    });
  } catch (error: any) {
    console.error('[Account DELETE] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DELETION_FAILED', message: 'Failed to complete account deletion.' },
    });
  }
});

/**
 * POST /api/seed - Populate sample reflections, goals, memories, and insights for quick testing
 */
router.post('/seed', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const now = new Date();

    // 1. Seed sample reflections with messages
    const sampleConversations = [
      {
        title: "Morning Clarity & Prioritizing Deep Work",
        mode: "reflect",
        mood: "peaceful",
        tags: ["Focus", "Mindfulness", "DailyCheckin"],
        favorite: true,
        summary: "Explored intentional focus boundaries and shifting from reactive firefighting to proactive creative blocks.",
        lastMessagePreview: "Recognizing that saying yes to unplanned meetings was actually saying no to deep strategic progress.",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
        updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
        messages: [
          {
            role: "user",
            content: "I felt overwhelmed by incoming pings this morning. I want to build a routine where mornings are protected for deep creative thinking.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
          },
          {
            role: "assistant",
            content: "That awareness is a powerful catalyst for change. When you look at your most energizing mornings, what boundary was in place that allowed you to feel centered before the noise arrived?",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2 + 10000).toISOString(),
          }
        ]
      },
      {
        title: "Socratic Inquiry into Leadership Communication",
        mode: "socratic",
        mood: "good",
        tags: ["Leadership", "Growth"],
        favorite: false,
        summary: "Deconstructed assumptions about direct feedback and emotional safety in team check-ins.",
        lastMessagePreview: "Clarity is kindness; framing feedback around shared goals prevents defensive reactions.",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
        updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
        messages: [
          {
            role: "user",
            content: "I noticed I hesitate to give direct critical feedback because I worry about discouraging people.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
          },
          {
            role: "assistant",
            content: "What underlying belief makes you equate honest feedback with discouragement, rather than an investment in their growth?",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 + 12000).toISOString(),
          }
        ]
      },
      {
        title: "Evening Decompression & Gratitude",
        mode: "gratitude",
        mood: "grateful",
        tags: ["Gratitude", "EveningReflection"],
        favorite: true,
        summary: "Reflected on supportive colleagues, time outdoors, and personal resilience.",
        lastMessagePreview: "Gratitude grounds us in what is present rather than what is pending.",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
        updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
        messages: [
          {
            role: "user",
            content: "Grateful for a quiet evening walk in the crisp air and an encouraging note from my project partner.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
          },
          {
            role: "assistant",
            content: "Carrying these small moments of grace into your evening creates restorative sleep. Notice how your body feels right now when honoring these gifts.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 3 + 15000).toISOString(),
          }
        ]
      }
    ];

    for (const convData of sampleConversations) {
      const { messages, ...meta } = convData;
      const convRef = await adminDb.collection('users').doc(uid).collection('conversations').add({
        ...meta,
        userId: uid,
      });

      for (const msg of messages) {
        await convRef.collection('messages').add({
          ...msg,
          userId: uid,
        });
      }
    }

    // 2. Seed sample goals
    const sampleGoals = [
      {
        title: "Establish 90-Minute Morning Deep Work Blocks",
        description: "Protect uninterrupted focus before opening email and communication channels.",
        category: "Career & Skills",
        status: "in_progress",
        progress: 66,
        targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14).toISOString().slice(0, 10),
        tasks: [
          { id: "task-1", title: "Set calendar block for 9:00 - 10:30 AM", completed: true },
          { id: "task-2", title: "Configure Do Not Disturb on phone and Slack", completed: true },
          { id: "task-3", title: "Track completed deep work days for 2 consecutive weeks", completed: false }
        ],
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 4).toISOString(),
        updatedAt: now.toISOString(),
        userId: uid,
      },
      {
        title: "Mindful Evening Wind-Down Routine",
        description: "Disconnect from screen blue-light 45 minutes prior to sleep.",
        category: "Wellbeing & Health",
        status: "in_progress",
        progress: 50,
        targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
        tasks: [
          { id: "task-a", title: "Put phone on charger in separate room", completed: true },
          { id: "task-b", title: "10 minutes of journaling or reading physical book", completed: false }
        ],
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 7).toISOString(),
        updatedAt: now.toISOString(),
        userId: uid,
      }
    ];

    for (const goal of sampleGoals) {
      await adminDb.collection('users').doc(uid).collection('goals').add(goal);
    }

    // 3. Seed sample AI Memories
    const sampleMemories = [
      {
        content: "Values morning quiet time and prefers direct, compassionate feedback over indirect suggestions.",
        category: "Core Values",
        source: "User Conversation",
        approved: true,
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 3).toISOString(),
        userId: uid,
      },
      {
        content: "Working on transitioning from reactive multitasking to disciplined single-tasking.",
        category: "Growth & Habits",
        source: "User Conversation",
        approved: true,
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 1).toISOString(),
        userId: uid,
      }
    ];

    for (const mem of sampleMemories) {
      await adminDb.collection('users').doc(uid).collection('memories').add(mem);
    }

    // 4. Seed sample Insights
    const sampleInsights = {
      reflectionStreakDays: 5,
      totalReflections: 3,
      totalGoalsCompleted: 1,
      totalMemoriesRetained: 2,
      moodDistribution: {
        peaceful: 1,
        good: 1,
        grateful: 1,
      },
      topThemes: [
        { theme: "Focus & Boundaries", count: 3 },
        { theme: "Growth Mindset", count: 2 },
        { theme: "Evening Restoration", count: 1 }
      ],
      aiSynthesisSummary: "Your reflections show a steady commitment to protecting your creative focus and deepening relational honesty. Evening reflections continue to nurture grounding and emotional clarity.",
      keyBreakthroughs: [
        "Identified that setting morning boundaries directly enhances daily calm and output quality.",
        "Shifted perception of critical feedback to an act of care and shared growth."
      ],
      growthRecommendations: [
        "Continue tracking the 90-minute morning deep work blocks.",
        "Experiment with a 5-minute mid-day somatic check-in before switching tasks."
      ],
      updatedAt: now.toISOString(),
      userId: uid,
    };

    await adminDb.collection('users').doc(uid).collection('insights').doc('summary').set(sampleInsights);

    res.json({
      success: true,
      message: "Sample journal reflections, goals, memories, and insights created successfully.",
      data: {
        conversationsCount: sampleConversations.length,
        goalsCount: sampleGoals.length,
        memoriesCount: sampleMemories.length,
      }
    });
  } catch (error: any) {
    console.error('[Seed POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SEED_FAILED', message: error?.message || 'Failed to seed sample data.' },
    });
  }
});

export default router;
