import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/authMiddleware';
import Chat from '../models/Chat';
import LegalDocument from '../models/Document';
import { AIService } from '../services/aiService';

const MAX_QUESTION_LENGTH = 2000;

export const askQuestion = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const documentId = typeof req.body?.documentId === 'string' ? req.body.documentId : '';
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';

    if (!documentId || !mongoose.Types.ObjectId.isValid(documentId)) {
      res.status(400).json({ error: 'A valid documentId is required' });
      return;
    }

    if (!question) {
      res.status(400).json({ error: 'Question is required' });
      return;
    }

    if (question.length > MAX_QUESTION_LENGTH) {
      res.status(400).json({ error: `Question must be ${MAX_QUESTION_LENGTH} characters or fewer` });
      return;
    }

    // Verify ownership — users can only query their own documents
    const doc = await LegalDocument.findOne({ _id: documentId, userId: req.userId });
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    if (!doc.extractedText || doc.extractedText.trim().length < 20) {
      res.status(400).json({ error: 'Document has no readable text to query' });
      return;
    }

    let chat = await Chat.findOne({ documentId: doc._id, userId: req.userId });
    const history = chat
      ? chat.messages.slice(-6).map((m) => ({ sender: m.sender, text: m.text }))
      : [];

    // Call Groq AI with relevance-based passage retrieval + real multi-turn history
    const answer = await AIService.askQuestion(doc.extractedText, question, history);

    if (!chat) {
      chat = new Chat({
        documentId: doc._id,
        userId: req.userId,
        messages: [],
      });
    }

    chat.messages.push({ sender: 'user', text: question, timestamp: new Date() });
    chat.messages.push({ sender: 'ai', text: answer, timestamp: new Date() });
    await chat.save();

    res.json({ answer });
  } catch (error) {
    console.error('[Chat Error]', (error as Error).message);
    res.status(502).json({ error: `Failed to generate answer: ${(error as Error).message}` });
  }
};

export const getChatHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rawDocId = req.params.documentId;
    const documentId = typeof rawDocId === 'string' ? rawDocId : '';
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }

    const doc = await LegalDocument.findOne({ _id: documentId, userId: req.userId }).select('_id');
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    const chat = await Chat.findOne({ documentId: doc._id, userId: req.userId });
    res.json({ messages: chat ? chat.messages : [] });
  } catch (error) {
    console.error('[Chat History Error]', error);
    res.status(500).json({ error: 'Failed to load chat history' });
  }
};

export const clearChatHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rawDocId = req.params.documentId;
    const documentId = typeof rawDocId === 'string' ? rawDocId : '';
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }

    await Chat.deleteMany({ documentId, userId: req.userId });
    res.json({ message: 'Chat history cleared' });
  } catch (error) {
    console.error('[Clear Chat Error]', error);
    res.status(500).json({ error: 'Failed to clear chat history' });
  }
};
