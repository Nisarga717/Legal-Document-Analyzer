import mongoose, { Schema, Document } from 'mongoose';

export interface IAnalysisMeta {
  modelUsed: string;
  truncated: boolean;
  chunksProcessed: number;
  totalChunks: number;
  originalCharCount: number;
}

export interface IAnalysis extends Document {
  documentId: mongoose.Types.ObjectId;
  summary: string;
  riskScore: number; // 1-10
  keyPoints: string[];
  redFlags: string[];
  recommendations: string[];
  documentType: string;
  partiesInvolved: string[];
  dates: string[];
  jurisdiction: string;
  analysisMeta?: IAnalysisMeta;
  rawAnalysisText: string;
  createdAt: Date;
}

const AnalysisMetaSchema = new Schema(
  {
    modelUsed: { type: String, required: true },
    truncated: { type: Boolean, default: false },
    chunksProcessed: { type: Number, default: 1 },
    totalChunks: { type: Number, default: 1 },
    originalCharCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const AnalysisSchema: Schema = new Schema({
  documentId: { type: Schema.Types.ObjectId, ref: 'LegalDocument', required: true, index: true },
  summary: { type: String, required: true },
  riskScore: { type: Number, default: 5, min: 1, max: 10 },
  keyPoints: [{ type: String }],
  redFlags: [{ type: String }],
  recommendations: [{ type: String }],
  documentType: { type: String, default: 'Legal Document' },
  partiesInvolved: [{ type: String }],
  dates: [{ type: String }],
  jurisdiction: { type: String, default: 'Not specified' },
  analysisMeta: { type: AnalysisMetaSchema, required: false },
  rawAnalysisText: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model<IAnalysis>('Analysis', AnalysisSchema);
