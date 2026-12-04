/**
 * TÊN FILE: index.ts (Mongoose Models)
 * CÔNG DỤNG: Định nghĩa 4 Mongoose Schema cốt lõi (`decks`, `studySessions`, `mistakes`, `notes`)
 *            kèm đầy đủ chỉ mục bắt buộc theo structure/02-database-and-sync.md.
 * PHẠM VI DÙNG: Tầng Server Services (src/server/services/*). TUYỆT ĐỐI không import vào Client.
 */
import mongoose, { Schema, type Model } from "mongoose";

export interface MongoSyncDoc {
  userId: string;
  id: string;
  updatedAt: string;
  deletedAt: string | null;
  [key: string]: unknown;
}

const deckSchema = new Schema<MongoSyncDoc>(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true },
    schemaVersion: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    subject: { type: String, default: "" },
    tags: { type: [String], default: [] },
    questions: { type: [Schema.Types.Mixed], default: [] },
    defaultTimeLimitSec: { type: Number, default: null },
    shuffleQuestions: { type: Boolean, default: false },
    isPublic: { type: Boolean, default: false },
    shareCode: { type: String, default: null },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    deletedAt: { type: String, default: null },
  },
  { collection: "decks", strict: false, versionKey: false },
);
deckSchema.index({ userId: 1, updatedAt: -1 });
deckSchema.index({ userId: 1, id: 1 }, { unique: true });
deckSchema.index(
  { shareCode: 1 },
  { unique: true, partialFilterExpression: { shareCode: { $type: "string" } } },
);

const studySessionSchema = new Schema<MongoSyncDoc>(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true },
    deckId: { type: String, required: true },
    parentSessionId: { type: String, default: null },
    mode: { type: String, required: true },
    status: { type: String, required: true },
    questionOrder: { type: [String], default: [] },
    answers: { type: [Schema.Types.Mixed], default: [] },
    summary: { type: Schema.Types.Mixed, default: null },
    startedAt: { type: String, required: true },
    completedAt: { type: String, default: null },
    updatedAt: { type: String, required: true },
    deletedAt: { type: String, default: null },
  },
  { collection: "studySessions", strict: false, versionKey: false },
);
studySessionSchema.index({ userId: 1, updatedAt: -1 });
studySessionSchema.index({ userId: 1, id: 1 }, { unique: true });

const mistakeSchema = new Schema<MongoSyncDoc>(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true },
    deckId: { type: String, required: true },
    questionId: { type: String, required: true },
    wrongCount: { type: Number, required: true },
    correctStreak: { type: Number, required: true },
    isMastered: { type: Boolean, required: true },
    nextReviewAt: { type: String, default: null },
    easeFactor: { type: Number, required: true },
    intervalDays: { type: Number, required: true },
    lastWrongAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    deletedAt: { type: String, default: null },
  },
  { collection: "mistakes", strict: false, versionKey: false },
);
mistakeSchema.index({ userId: 1, updatedAt: -1 });
mistakeSchema.index({ userId: 1, id: 1 }, { unique: true });
mistakeSchema.index({ userId: 1, isMastered: 1, nextReviewAt: 1 });

const noteSchema = new Schema<MongoSyncDoc>(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true },
    deckId: { type: String, required: true },
    questionId: { type: String, required: true },
    content: { type: String, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    deletedAt: { type: String, default: null },
  },
  { collection: "notes", strict: false, versionKey: false },
);
noteSchema.index({ userId: 1, updatedAt: -1 });
noteSchema.index({ userId: 1, id: 1 }, { unique: true });
noteSchema.index({ userId: 1, deckId: 1, questionId: 1 });

export const DeckModel: Model<MongoSyncDoc> =
  (mongoose.models.Deck as Model<MongoSyncDoc> | undefined) ??
  mongoose.model<MongoSyncDoc>("Deck", deckSchema);

export const StudySessionModel: Model<MongoSyncDoc> =
  (mongoose.models.StudySession as Model<MongoSyncDoc> | undefined) ??
  mongoose.model<MongoSyncDoc>("StudySession", studySessionSchema);

export const MistakeModel: Model<MongoSyncDoc> =
  (mongoose.models.Mistake as Model<MongoSyncDoc> | undefined) ??
  mongoose.model<MongoSyncDoc>("Mistake", mistakeSchema);

export const NoteModel: Model<MongoSyncDoc> =
  (mongoose.models.Note as Model<MongoSyncDoc> | undefined) ??
  mongoose.model<MongoSyncDoc>("Note", noteSchema);
