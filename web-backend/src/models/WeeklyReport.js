// A saved weekly report (a snapshot, so it reads the same later even after items change).
import mongoose from "mongoose";

const weeklyReportSchema = new mongoose.Schema({
  startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
  week: { type: Number, required: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  generatedAt: { type: Date, default: Date.now },
});
weeklyReportSchema.index({ startupId: 1, generatedAt: -1 });

export const WeeklyReport = mongoose.model("WeeklyReport", weeklyReportSchema);
