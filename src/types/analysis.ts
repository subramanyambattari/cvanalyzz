export type ScoreBreakdown = {
  score: number;
  maxScore: number;
  explanation: string;
};

export type AtsScore = {
  overall: number;
  estimatedOnly: true;
  skillsRelevance: ScoreBreakdown;
  experienceRelevance: ScoreBreakdown;
  educationRelevance: ScoreBreakdown;
  keywords: ScoreBreakdown;
  resumeStructure: ScoreBreakdown;
};

export type ResumeSectionReview = {
  present: boolean;
  assessment: string;
  suggestions: string[];
};

export type BulletImprovement = {
  original: string;
  improved: string;
  evidenceUsed: string;
};

export type ResumeAnalysis = {
  atsScore: AtsScore;
  jobMatchPercentage: number;
  professionalSummary: ResumeSectionReview;
  technicalSkills: string[];
  softSkills: string[];
  education: ResumeSectionReview;
  workExperience: ResumeSectionReview;
  projects: ResumeSectionReview;
  certifications: ResumeSectionReview;
  achievements: ResumeSectionReview;
  formatting: ResumeSectionReview;
  grammarAndSpelling: ResumeSectionReview;
  matchingSkills: string[];
  missingSkills: string[];
  missingKeywords: string[];
  relevantExperience: string[];
  strengths: string[];
  weaknesses: string[];
  recommendedImprovements: string[];
  improvedSummary: string;
  bulletImprovements: BulletImprovement[];
  actionVerbs: string[];
  projectSuggestions: string[];
  skillsToHighlight: string[];
  atsSuggestions: string[];
  caveats: string[];
};

export type AnalysisRequest = {
  resumeText: string;
  jobDescription?: string;
  fileName?: string;
};
