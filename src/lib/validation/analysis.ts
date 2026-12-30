import { z } from "zod";

const scoreBreakdownSchema = z.object({
  score: z.number().min(0),
  maxScore: z.number().positive(),
  explanation: z.string().min(1),
});

const sectionReviewSchema = z.object({
  present: z.boolean(),
  assessment: z.string(),
  suggestions: z.array(z.string()),
});

export const resumeAnalysisSchema = z.object({
  atsScore: z.object({
    overall: z.number().min(0).max(100),
    estimatedOnly: z.literal(true),
    skillsRelevance: scoreBreakdownSchema,
    experienceRelevance: scoreBreakdownSchema,
    educationRelevance: scoreBreakdownSchema,
    keywords: scoreBreakdownSchema,
    resumeStructure: scoreBreakdownSchema,
  }),
  jobMatchPercentage: z.number().min(0).max(100),
  professionalSummary: sectionReviewSchema,
  technicalSkills: z.array(z.string()),
  softSkills: z.array(z.string()),
  education: sectionReviewSchema,
  workExperience: sectionReviewSchema,
  projects: sectionReviewSchema,
  certifications: sectionReviewSchema,
  achievements: sectionReviewSchema,
  formatting: sectionReviewSchema,
  grammarAndSpelling: sectionReviewSchema,
  matchingSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  relevantExperience: z.array(z.string()),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  recommendedImprovements: z.array(z.string()),
  improvedSummary: z.string(),
  bulletImprovements: z.array(z.object({
    original: z.string(),
    improved: z.string(),
    evidenceUsed: z.string(),
  })),
  actionVerbs: z.array(z.string()),
  projectSuggestions: z.array(z.string()),
  skillsToHighlight: z.array(z.string()),
  atsSuggestions: z.array(z.string()),
  caveats: z.array(z.string()),
});

export const analysisRequestSchema = z.object({
  resumeText: z.string().trim().min(80).max(100_000),
  jobDescription: z.string().trim().max(50_000).optional().or(z.literal("")),
  fileName: z.string().trim().max(255).optional(),
});

export type ValidatedResumeAnalysis = z.infer<typeof resumeAnalysisSchema>;
export type ValidatedAnalysisRequest = z.infer<typeof analysisRequestSchema>;
