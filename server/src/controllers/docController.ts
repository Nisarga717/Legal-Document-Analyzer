import { Response } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { AuthRequest } from '../middleware/authMiddleware';
import LegalDocument from '../models/Document';
import Analysis, { IAnalysis } from '../models/Analysis';
import Chat from '../models/Chat';
import { extractTextFromPDF } from '../services/pdfService';
import { AIService, AnalysisResult } from '../services/aiService';
import { UPLOAD_DIR } from '../middleware/uploadMiddleware';

function safeUnlinkUpload(filePath?: string): void {
  if (!filePath) return;
  try {
    const resolvedUploadDir = path.resolve(UPLOAD_DIR);
    const resolvedFile = path.resolve(filePath);
    if (!resolvedFile.startsWith(resolvedUploadDir + path.sep)) {
      console.warn('[Security] Blocked attempt to delete file outside uploads dir:', resolvedFile);
      return;
    }
    if (fs.existsSync(resolvedFile)) {
      fs.unlinkSync(resolvedFile);
    }
  } catch (err) {
    console.warn('[Cleanup Warning] Failed to delete file:', (err as Error).message);
  }
}

function formatAnalysisForClient(record: IAnalysis | null): AnalysisResult | null {
  if (!record) return null;
  return {
    summary: record.summary,
    riskScore: record.riskScore ?? 5,
    keyPoints: record.keyPoints ?? [],
    legalIssues: record.redFlags ?? [],
    recommendations: record.recommendations ?? [],
    documentType: record.documentType || 'Legal Document',
    parties: record.partiesInvolved ?? [],
    dates: record.dates ?? [],
    jurisdiction: record.jurisdiction || 'Not specified',
    meta: record.analysisMeta
      ? {
          modelUsed: record.analysisMeta.modelUsed,
          truncated: record.analysisMeta.truncated,
          chunksProcessed: record.analysisMeta.chunksProcessed,
          totalChunks: record.analysisMeta.totalChunks,
          originalCharCount: record.analysisMeta.originalCharCount,
        }
      : undefined,
  };
}

export const uploadAndAnalyzeDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const uploadedFilePath = req.file?.path;
  try {
    if (!req.userId) {
      safeUnlinkUpload(uploadedFilePath);
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!req.file || !uploadedFilePath) {
      res.status(400).json({ error: 'No PDF file uploaded' });
      return;
    }

    const originalFileName = path.basename(req.file.originalname);

    // 1. Extract text from PDF on the server
    let extractedText = '';
    try {
      extractedText = (await extractTextFromPDF(uploadedFilePath)).trim();
    } catch (pdfErr) {
      safeUnlinkUpload(uploadedFilePath);
      res.status(400).json({
        error: 'Could not read PDF file. Ensure it is a valid, unencrypted PDF.',
      });
      return;
    }

    if (extractedText.length < 30) {
      safeUnlinkUpload(uploadedFilePath);
      res.status(400).json({
        error:
          'Could not extract sufficient readable text from the PDF. Scanned/image-only PDFs require OCR first.',
      });
      return;
    }

    // 2. Create document record owned by authenticated user
    const doc = await LegalDocument.create({
      userId: req.userId,
      title: originalFileName.replace(/\.pdf$/i, ''),
      originalFileName,
      filePath: uploadedFilePath,
      fileSize: req.file.size,
      extractedText,
      status: 'processing',
    });

    // 3. Analyze with Groq AI (handles big docs via chunking + map-reduce)
    let analysisResult: AnalysisResult;
    try {
      analysisResult = await AIService.analyzeDocument(extractedText);
    } catch (aiErr) {
      console.error('[Groq AI Error]', (aiErr as Error).message);
      doc.status = 'failed';
      await doc.save();

      res.status(502).json({
        error: `Document uploaded, but AI analysis failed: ${(aiErr as Error).message}. You can retry from the document view.`,
        document: {
          _id: doc._id,
          title: doc.title,
          originalFileName: doc.originalFileName,
          fileSize: doc.fileSize,
          extractedText: doc.extractedText,
          documentType: doc.documentType,
          status: doc.status,
          createdAt: doc.createdAt,
        },
      });
      return;
    }

    // 4. Persist complete structured analysis
    const analysisRecord = await Analysis.create({
      documentId: doc._id,
      summary: analysisResult.summary,
      riskScore: analysisResult.riskScore,
      keyPoints: analysisResult.keyPoints,
      redFlags: analysisResult.legalIssues,
      recommendations: analysisResult.recommendations,
      documentType: analysisResult.documentType,
      partiesInvolved: analysisResult.parties,
      dates: analysisResult.dates,
      jurisdiction: analysisResult.jurisdiction,
      analysisMeta: analysisResult.meta,
      rawAnalysisText: JSON.stringify(analysisResult),
    });

    // 5. Update document status
    doc.status = 'completed';
    doc.documentType = analysisResult.documentType || 'Legal Document';
    await doc.save();

    res.status(201).json({
      message: 'Document analyzed and stored successfully',
      document: {
        _id: doc._id,
        title: doc.title,
        originalFileName: doc.originalFileName,
        fileSize: doc.fileSize,
        extractedText: doc.extractedText,
        documentType: doc.documentType,
        status: doc.status,
        createdAt: doc.createdAt,
      },
      analysis: formatAnalysisForClient(analysisRecord),
      analysisId: analysisRecord._id,
    });
  } catch (error) {
    safeUnlinkUpload(uploadedFilePath);
    console.error('Error processing document upload:', error);
    res.status(500).json({ error: 'Failed to process document upload' });
  }
};

export const reanalyzeDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === 'string' ? rawId : '';
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }

    const doc = await LegalDocument.findOne({ _id: id, userId: req.userId });
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    doc.status = 'processing';
    await doc.save();

    let analysisResult: AnalysisResult;
    try {
      analysisResult = await AIService.analyzeDocument(doc.extractedText);
    } catch (aiErr) {
      doc.status = 'failed';
      await doc.save();
      res.status(502).json({ error: `AI re-analysis failed: ${(aiErr as Error).message}` });
      return;
    }

    const analysisRecord = await Analysis.findOneAndUpdate(
      { documentId: doc._id },
      {
        documentId: doc._id,
        summary: analysisResult.summary,
        riskScore: analysisResult.riskScore,
        keyPoints: analysisResult.keyPoints,
        redFlags: analysisResult.legalIssues,
        recommendations: analysisResult.recommendations,
        documentType: analysisResult.documentType,
        partiesInvolved: analysisResult.parties,
        dates: analysisResult.dates,
        jurisdiction: analysisResult.jurisdiction,
        analysisMeta: analysisResult.meta,
        rawAnalysisText: JSON.stringify(analysisResult),
        createdAt: new Date(),
      },
      { new: true, upsert: true }
    );

    doc.status = 'completed';
    doc.documentType = analysisResult.documentType || 'Legal Document';
    await doc.save();

    res.json({
      message: 'Document re-analyzed successfully',
      document: {
        _id: doc._id,
        title: doc.title,
        originalFileName: doc.originalFileName,
        fileSize: doc.fileSize,
        extractedText: doc.extractedText,
        documentType: doc.documentType,
        status: doc.status,
        createdAt: doc.createdAt,
      },
      analysis: formatAnalysisForClient(analysisRecord),
      analysisId: analysisRecord._id,
    });
  } catch (error) {
    console.error('Error re-analyzing document:', error);
    res.status(500).json({ error: 'Failed to re-analyze document' });
  }
};

export const getAllDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const documents = await LegalDocument.find({ userId: req.userId })
      .select('-filePath -extractedText')
      .sort({ createdAt: -1 });
    res.json({ documents });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
};

export const getDocumentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === 'string' ? rawId : '';
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }

    const document = await LegalDocument.findOne({ _id: id, userId: req.userId }).select('-filePath');
    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    const analysisRecord = await Analysis.findOne({ documentId: document._id });
    res.json({
      document,
      analysis: formatAnalysisForClient(analysisRecord),
    });
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({ error: 'Failed to fetch document details' });
  }
};

export const deleteDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === 'string' ? rawId : '';
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }

    const document = await LegalDocument.findOneAndDelete({ _id: id, userId: req.userId });
    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    await Promise.all([
      Analysis.deleteMany({ documentId: document._id }),
      Chat.deleteMany({ documentId: document._id, userId: req.userId }),
    ]);
    safeUnlinkUpload(document.filePath);

    res.json({ message: 'Document and associated data deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
};
