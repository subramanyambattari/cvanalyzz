import { db } from "@/lib/db";
import type { ValidatedResumeAnalysis } from "@/lib/validation/analysis";

export async function saveAnalysisForUser(input: {
  userId: string;
  fileName: string;
  fileType: string;
  resumeText: string;
  jobDescription?: string;
  result: ValidatedResumeAnalysis;
}) {
  return db.$transaction(async (transaction) => {
    const resume = await transaction.resume.create({
      data: {
        userId: input.userId,
        fileName: input.fileName,
        fileType: input.fileType,
        extractedText: input.resumeText,
      },
    });

    return transaction.analysis.create({
      data: {
        userId: input.userId,
        resumeId: resume.id,
        jobDescription: input.jobDescription || null,
        result: input.result,
      },
      select: { id: true, createdAt: true },
    });
  });
}

export async function listAnalysesForUser(userId: string) {
  return db.analysis.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      jobDescription: true,
      resume: { select: { fileName: true, fileType: true } },
      result: true,
    },
  });
}

export async function deleteAnalysisForUser(userId: string, analysisId: string) {
  return db.analysis.deleteMany({
    where: { id: analysisId, userId },
  });
}
