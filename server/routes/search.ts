import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb } from '../firebaseAdmin';
import { Conversation, Message } from '../../src/types';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/search - Search conversations and messages
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { q, tag, mood, startDate, endDate } = req.query;

    const searchTerm = (typeof q === 'string' ? q.trim().toLowerCase() : '');
    const tagFilter = typeof tag === 'string' ? tag : undefined;
    const moodFilter = typeof mood === 'string' ? mood : undefined;

    const convRef = adminDb.collection('users').doc(uid).collection('conversations');
    const snapshot = await convRef.orderBy('updatedAt', 'desc').limit(100).get();

    let matchedConversations: Conversation[] = [];
    const matchedMessages: Message[] = [];

    for (const doc of snapshot.docs) {
      const conv = { id: doc.id, ...doc.data() } as Conversation;

      // Filter by tag if specified
      if (tagFilter && !conv.tags?.includes(tagFilter)) continue;

      // Filter by mood if specified
      if (moodFilter && conv.mood !== moodFilter) continue;

      // Filter by date if specified
      if (startDate && conv.createdAt && conv.createdAt < (startDate as string)) continue;
      if (endDate && conv.createdAt && conv.createdAt > (endDate as string)) continue;

      // Check title, summary, tags match
      const titleMatch = conv.title?.toLowerCase().includes(searchTerm);
      const summaryMatch = conv.summary?.toLowerCase().includes(searchTerm);
      const tagMatch = conv.tags?.some(t => t.toLowerCase().includes(searchTerm));

      if (!searchTerm || titleMatch || summaryMatch || tagMatch) {
        matchedConversations.push(conv);
      }
    }

    res.json({
      success: true,
      data: {
        conversations: matchedConversations,
        messages: matchedMessages,
      },
    });
  } catch (error: any) {
    console.error('[Search GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SEARCH_ERROR', message: 'Failed to perform search.' },
    });
  }
});

export default router;
