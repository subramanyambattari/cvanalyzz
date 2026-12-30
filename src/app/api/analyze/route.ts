import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { env } from "@/lib/env";
import { analyzeResume, ResumeAnalysisError } from "@/lib/ai/groq";
import { saveAnalysisForUser } from "@/lib/history";
import { analysisRequestSchema } from "@/lib/validation/analysis";
import { checkRateLimit } from "@/lib/security/rate-limit";

function getClientKey(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const address = forwardedFor?.split(",")[0]?.trim();
  return address || request.headers.get("x-real-ip") || "anonymous";
}

function responseError(message: string, status: number, resetAt?: number) {
  const response = NextResponse.json({ error: message }, { status });

  if (resetAt) {
    response.headers.set("retry-after", String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))));
  }

  return response;
}

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(`analysis:${getClientKey(request)}`, env.ANALYSIS_RATE_LIMIT);

  if (!rateLimit.allowed) {
    return responseError("Analysis limit reached. Please try again later.", 429, rateLimit.resetAt);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return responseError("The request body must be valid JSON.", 400);
  }

  const parsed = analysisRequestSchema.safeParse(body);

  if (!parsed.success) {
    return responseError("Provide a readable resume and an optional job description.", 400);
  }

  try {
    const analysis = await analyzeResume(parsed.data);
    let userId: string | undefined;

    try {
      const session = await auth();
      userId = session?.user?.id ?? undefined;
    } catch (error) {
      console.warn("Authentication is unavailable; returning an unsaved analysis:", error instanceof Error ? error.message : error);
    }

    let savedAnalysisId: string | undefined;

    if (userId) {
      try {
        const saved = await saveAnalysisForUser({
          userId,
          fileName: parsed.data.fileName || "resume",
          fileType: parsed.data.fileName?.toLowerCase().endsWith(".docx") ? "docx" : "pdf",
          resumeText: parsed.data.resumeText,
          jobDescription: parsed.data.jobDescription,
          result: analysis,
        });
        savedAnalysisId = saved.id;
      } catch (error) {
        console.warn("Analysis completed but could not be saved:", error instanceof Error ? error.message : error);
      }
    }

    return NextResponse.json({
      analysis,
      savedAnalysisId,
      fileName: parsed.data.fileName,
      analyzedAt: new Date().toISOString(),
    });
  } catch (error) {
    if (!(error instanceof ResumeAnalysisError)) {
      return responseError("Unable to complete the resume analysis.", 500);
    }

    const statusByCode = {
      configuration: 503,
      timeout: 504,
      provider: 502,
      invalid_response: 502,
    } as const;

    const messageByCode = {
      configuration: "AI analysis is not configured on the server.",
      timeout: "AI analysis timed out. Please try again.",
      provider: "The AI provider is temporarily unavailable. Please try again.",
      invalid_response: "The AI provider returned an invalid analysis. Please try again.",
    } as const;

    return responseError(messageByCode[error.code], statusByCode[error.code]);
  }
}
