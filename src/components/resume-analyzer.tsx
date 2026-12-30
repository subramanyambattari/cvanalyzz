"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronRight, CircleHelp, Download, FileText, FolderClock, Gauge, Lightbulb, Loader2, LogIn, LogOut, Moon, Plus, RefreshCw, Settings2, ShieldCheck, Sparkles, Sun, Target, Trash2, UserRound, X } from "lucide-react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { signIn, signOut } from "next-auth/react";
import { jsPDF } from "jspdf";

import type { ResumeAnalysis } from "@/types/analysis";

const navItems = [
  { label: "Overview", icon: Gauge, active: true },
  { label: "Resume Matcher", icon: Target },
  { label: "History", icon: FolderClock },
];

const supportItems = [
  { label: "Settings", icon: Settings2 },
  { label: "Help center", icon: CircleHelp },
];

type HistoryRecord = {
  id: string;
  createdAt: string;
  jobDescription: string | null;
  resume: { fileName: string; fileType: string };
  result: ResumeAnalysis;
};

function downloadReport(analysis: ResumeAnalysis, fileName: string) {
  const document = new jsPDF();
  const lines = [
    "CVAlyzz Resume Analysis",
    fileName,
    `Generated: ${new Date().toLocaleDateString()}`,
    "",
    `Estimated ATS score: ${analysis.atsScore.overall}/100`,
    `Job match percentage: ${analysis.jobMatchPercentage}%`,
    "",
    "Professional summary",
    analysis.improvedSummary || "No improved summary returned.",
    "",
    "Strengths",
    ...analysis.strengths.map((item) => `• ${item}`),
    "",
    "Recommended improvements",
    ...analysis.recommendedImprovements.map((item) => `• ${item}`),
    "",
    "Missing keywords",
    ...analysis.missingKeywords.map((item) => `• ${item}`),
  ];
  let y = 20;
  document.setFontSize(16);
  lines.forEach((line, index) => {
    if (index === 0) document.setFont("helvetica", "bold");
    if (index === 1) document.setFontSize(10);
    if (index === 2) document.setFont("helvetica", "normal");
    const wrapped = document.splitTextToSize(line, 175) as string[];
    if (y + wrapped.length * 6 > 280) { document.addPage(); y = 20; }
    document.text(wrapped, 18, y);
    y += Math.max(6, wrapped.length * 6);
  });
  document.save(`${fileName.replace(/\.[^/.]+$/, "") || "resume"}-analysis.pdf`);
}

function ScoreRing({ score, small = false }: { score: number; small?: boolean }) {
  return <div className={`relative flex ${small ? "h-20 w-20" : "h-36 w-36"} items-center justify-center rounded-full`} style={{ background: `conic-gradient(#14b8a6 ${score}%, #e2e8f0 ${score}% 100%)` }}><div className="absolute inset-[7px] flex flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900"><span className={`${small ? "text-xl" : "text-4xl"} font-bold tracking-tight text-slate-950 dark:text-white`}>{score}</span>{!small && <span className="text-xs font-medium text-slate-400">out of 100</span>}</div></div>;
}

function ScoreCard({ label, score, detail, violet = false }: { label: string; score: number; detail: string; violet?: boolean }) {
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="mb-4 flex items-center justify-between"><span className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</span><span className={`h-2 w-2 rounded-full ${violet ? "bg-violet-400" : "bg-teal-400"}`} /></div><div className="mb-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{score}%</div><div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${violet ? "bg-violet-400" : "bg-teal-400"}`} style={{ width: `${score}%` }} /></div><p className="text-xs text-slate-400">{detail}</p></div>;
}

function ListBlock({ title, items, tone = "neutral" }: { title: string; items: string[]; tone?: "positive" | "negative" | "neutral" }) {
  const iconClass = tone === "positive" ? "text-teal-500" : tone === "negative" ? "text-amber-500" : "text-violet-500";
  return <div><h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">{title}</h3><div className="space-y-2.5">{items.length ? items.map((item) => <div className="flex items-start gap-2 text-sm leading-5 text-slate-600 dark:text-slate-300" key={item}><CheckCircle2 className={`mt-0.5 shrink-0 ${iconClass}`} size={15} /><span>{item}</span></div>) : <p className="text-sm text-slate-400">No findings returned.</p>}</div></div>;
}

function EmptyResults() {
  return <div className="flex min-h-[430px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 text-center dark:border-slate-700 dark:bg-slate-900/50"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400"><Sparkles size={25} /></div><h3 className="text-lg font-semibold text-slate-900 dark:text-white">Your analysis will appear here</h3><p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">Upload your resume and add a job description to get a detailed ATS score and practical feedback.</p></div>;
}

function HistoryView({ records, loading, error, onDelete, onOpen, onSignIn }: { records: HistoryRecord[]; loading: boolean; error: string; onDelete: (id: string) => void; onOpen: (record: HistoryRecord) => void; onSignIn: () => void }) {
  return <div className="mx-auto max-w-[1100px] space-y-6 p-5 md:p-10"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Workspace</p><h2 className="mt-1 text-3xl font-bold tracking-tight">Analysis history</h2><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Saved reports are private to your account.</p></div>{loading ? <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><Loader2 className="animate-spin text-teal-500" /></div> : error ? <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center dark:border-slate-700 dark:bg-slate-900"><UserRound className="mb-3 text-slate-400" size={28} /><h3 className="font-semibold">Sign in to view history</h3><p className="mt-2 max-w-sm text-sm text-slate-500">{error}</p><button onClick={onSignIn} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-teal-500 dark:text-slate-950"><LogIn size={16} />Sign in with Google</button></div> : records.length === 0 ? <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center dark:border-slate-700 dark:bg-slate-900"><FolderClock className="mb-3 text-slate-400" size={28} /><h3 className="font-semibold">No saved analyses yet</h3><p className="mt-2 text-sm text-slate-500">Your authenticated reports will appear here.</p></div> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="divide-y divide-slate-100 dark:divide-slate-800">{records.map((record) => <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between" key={record.id}><div className="flex min-w-0 items-center gap-3"><div className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950/50 dark:text-teal-300"><FileText size={19} /></div><div className="min-w-0"><p className="truncate text-sm font-semibold">{record.resume.fileName}</p><p className="mt-1 text-xs text-slate-400">{new Date(record.createdAt).toLocaleString()} · ATS {record.result.atsScore.overall}/100</p></div></div><div className="flex items-center gap-2"><button onClick={() => onOpen(record)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">View report</button><button onClick={() => onDelete(record.id)} aria-label="Delete analysis" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"><Trash2 size={16} /></button></div></div>)}</div></div>}</div>;
}

function SettingsView({ onSignIn }: { onSignIn: () => void }) {
  return <div className="mx-auto max-w-[900px] space-y-6 p-5 md:p-10"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Workspace</p><h2 className="mt-1 text-3xl font-bold tracking-tight">Settings</h2><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage your account and privacy preferences.</p></div><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center gap-3"><div className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950/50 dark:text-teal-300"><UserRound size={20} /></div><div><h3 className="font-semibold">Account</h3><p className="text-sm text-slate-500">Sign in to save and manage your analysis history.</p></div></div><div className="mt-6 flex flex-wrap gap-3"><button onClick={onSignIn} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-teal-500 dark:text-slate-950"><LogIn size={16} />Sign in with Google</button><button onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"><LogOut size={16} />Sign out</button></div></div><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center gap-3"><ShieldCheck className="text-teal-500" size={20} /><div><h3 className="font-semibold">Privacy and security</h3><p className="text-sm text-slate-500">Your Groq key stays server-side. Uploaded content is only stored when you are authenticated.</p></div></div></div></div>;
}

export function ResumeAnalyzer() {
  const [fileName, setFileName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState<"overview" | "history" | "settings">("overview");
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setError(""); setAnalysis(null); setFileName(file.name); setIsUploading(true);
    try {
      const formData = new FormData(); formData.append("file", file);
      const response = await fetch("/api/resume/upload", { method: "POST", body: formData });
      const data = await response.json() as { resumeText?: string; error?: string };
      if (!response.ok || !data.resumeText) throw new Error(data.error || "Unable to process this resume.");
      setResumeText(data.resumeText);
    } catch (uploadError) {
      setFileName(""); setResumeText(""); setError(uploadError instanceof Error ? uploadError.message : "Unable to process this resume.");
    } finally { setIsUploading(false); }
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({ onDrop, noClick: true, multiple: false, maxSize: 10 * 1024 * 1024, accept: { "application/pdf": [".pdf"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"] }, onDropRejected: () => setError("Upload a PDF or DOCX file under 10 MB.") });

  const runAnalysis = async () => {
    if (!resumeText) { setError("Upload a resume before starting the analysis."); return; }
    setError(""); setIsAnalyzing(true);
    try {
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resumeText, jobDescription, fileName }) });
      const data = await response.json() as { analysis?: ResumeAnalysis; error?: string };
      if (!response.ok || !data.analysis) throw new Error(data.error || "Analysis failed. Please try again.");
      setAnalysis(data.analysis);
    } catch (analysisError) { setError(analysisError instanceof Error ? analysisError.message : "Analysis failed. Please try again."); } finally { setIsAnalyzing(false); }
  };

  const chartData = useMemo(() => analysis ? [
    { subject: "Skills", score: analysis.atsScore.skillsRelevance.score / analysis.atsScore.skillsRelevance.maxScore * 100 },
    { subject: "Experience", score: analysis.atsScore.experienceRelevance.score / analysis.atsScore.experienceRelevance.maxScore * 100 },
    { subject: "Education", score: analysis.atsScore.educationRelevance.score / analysis.atsScore.educationRelevance.maxScore * 100 },
    { subject: "Keywords", score: analysis.atsScore.keywords.score / analysis.atsScore.keywords.maxScore * 100 },
    { subject: "Structure", score: analysis.atsScore.resumeStructure.score / analysis.atsScore.resumeStructure.maxScore * 100 },
  ] : [], [analysis]);

  const toggleTheme = () => { const next = !darkMode; setDarkMode(next); document.documentElement.classList.toggle("dark", next); };

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true); setHistoryError("");
    try {
      const response = await fetch("/api/history");
      const data = await response.json() as { analyses?: HistoryRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to load history.");
      setHistory(data.analyses || []);
    } catch (historyLoadError) { setHistoryError(historyLoadError instanceof Error ? historyLoadError.message : "Unable to load history."); } finally { setHistoryLoading(false); }
  }, []);

  useEffect(() => {
    if (view !== "history") return;
    const timer = window.setTimeout(() => { void loadHistory(); }, 0);
    return () => window.clearTimeout(timer);
  }, [view, loadHistory]);

  const deleteHistory = async (id: string) => {
    const response = await fetch("/api/history", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ analysisId: id }) });
    if (response.ok) setHistory((items) => items.filter((item) => item.id !== id));
  };

  const openHistory = (record: HistoryRecord) => { setFileName(record.resume.fileName); setAnalysis(record.result); setView("overview"); };
  const startSignIn = () => { void signIn("google"); };

  return <div className="flex min-h-screen bg-[#f6f8fb] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
    <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white px-4 py-6 lg:block dark:border-slate-800 dark:bg-slate-950"><div className="mb-10 flex items-center gap-2 px-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500 text-white"><Sparkles size={17} /></div><span className="text-lg font-bold tracking-tight">CVAlyzz</span></div><nav className="space-y-1"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Workspace</p>{navItems.map(({ label, icon: Icon, active }) => <button onClick={() => setView(label === "History" ? "history" : "overview")} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${((active && view === "overview") || (label === "History" && view === "history")) ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300" : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900"}`} key={label}><Icon size={17} />{label}{((active && view === "overview") || (label === "History" && view === "history")) && <ChevronRight className="ml-auto" size={14} />}</button>)}</nav><nav className="mt-10 space-y-1"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Support</p>{supportItems.map(({ label, icon: Icon }) => <button onClick={() => setView(label === "Settings" ? "settings" : "overview")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900" key={label}><Icon size={17} />{label}</button>)}</nav><div className="mt-auto pt-24"><div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900"><ShieldCheck className="mb-3 text-teal-500" size={19} /><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Your data stays private</p><p className="mt-1 text-[11px] leading-4 text-slate-400">Resume content is processed securely on the server.</p></div></div></aside>
    <main className="min-w-0 flex-1"><header className="flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/80 px-5 backdrop-blur md:px-10 dark:border-slate-800 dark:bg-slate-950/80"><div><p className="text-xs font-medium text-slate-400">Resume workspace</p><h1 className="mt-1 text-lg font-bold tracking-tight">Analyze your next opportunity</h1></div><div className="flex items-center gap-2"><button onClick={startSignIn} className="hidden items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 sm:flex dark:text-slate-300 dark:hover:bg-slate-900"><LogIn size={15} />Sign in</button><button aria-label="Toggle theme" onClick={toggleTheme} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900">{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button><div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white dark:bg-teal-500">CV</div></div></header>
      {analysis && <div className="flex justify-end px-5 pt-5 md:px-10"><button onClick={() => downloadReport(analysis, fileName)} className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-teal-600"><Download size={14} />Download PDF report</button></div>}
      {view === "overview" ? <div className="mx-auto max-w-[1480px] space-y-8 p-5 md:p-10"><section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-sm font-medium text-teal-600"><Sparkles size={15} />AI-powered resume insights</div><h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white md:text-4xl">Make your resume <span className="text-teal-500">stand out.</span></h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">Compare your resume against any job description and get clear, actionable feedback in seconds.</p></div><button onClick={() => { setAnalysis(null); setFileName(""); setResumeText(""); setJobDescription(""); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-700 dark:bg-teal-500 dark:text-slate-950"><Plus size={17} />New analysis</button></section>
        <section className="grid gap-5 xl:grid-cols-[1fr_1fr_0.8fr]"><div {...getRootProps()} className={`rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${isDragActive ? "border-teal-400 ring-4 ring-teal-100 dark:ring-teal-950" : "border-slate-200/80"}`}><input {...getInputProps()} /><div className="mb-5 flex items-start justify-between"><div><h3 className="font-semibold">Upload your resume</h3><p className="mt-1 text-xs text-slate-400">PDF or DOCX, max 10 MB</p></div><div className="rounded-lg bg-teal-50 p-2 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"><FileText size={18} /></div></div>{fileName ? <div className="flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-3 dark:border-teal-900 dark:bg-teal-950/30"><FileText className="text-teal-500" size={20} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{fileName}</p><p className="text-xs text-teal-600">{isUploading ? "Extracting text…" : `${resumeText.length.toLocaleString()} characters ready`}</p></div>{isUploading ? <Loader2 className="animate-spin text-teal-500" size={17} /> : <button onClick={() => { setFileName(""); setResumeText(""); setAnalysis(null); }} className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700"><X size={16} /></button>}</div> : <div className="flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-700"><p className="text-sm text-slate-500">{isDragActive ? "Drop it here" : "Drag and drop your file here"}</p><button type="button" onClick={open} className="mt-3 text-xs font-semibold text-teal-600 hover:text-teal-700">or browse files</button></div>}</div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="mb-5 flex items-start justify-between"><div><h3 className="font-semibold">Add a job description</h3><p className="mt-1 text-xs text-slate-400">Optional, but recommended for matching</p></div><div className="rounded-lg bg-violet-50 p-2 text-violet-500 dark:bg-violet-950/40 dark:text-violet-300"><Target size={18} /></div></div><textarea value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} placeholder="Paste the job description you’re applying for…" className="h-32 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-5 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-50 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-teal-950" /><div className="mt-2 flex justify-end text-[11px] text-slate-400">{jobDescription.length.toLocaleString()} / 50,000</div></div>
          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm dark:from-teal-950 dark:to-slate-900"><div><div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-teal-300"><Lightbulb size={18} /></div><h3 className="text-lg font-semibold">Ready to get hired?</h3><p className="mt-2 text-sm leading-5 text-slate-300">Our AI reviews your resume like a recruiter and an ATS.</p></div><button onClick={runAnalysis} disabled={isAnalyzing || isUploading} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50">{isAnalyzing ? <><Loader2 className="animate-spin" size={16} />Analyzing resume…</> : <><Sparkles size={16} />Analyze my resume<ArrowUpRight size={16} /></>}</button></div></section>
        {error && <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"><AlertCircle size={17} /><span>{error}</span><button onClick={() => setError("")} className="ml-auto"><X size={16} /></button></div>}
        <section><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Latest report</p><h2 className="mt-1 text-xl font-bold tracking-tight">Analysis overview</h2></div>{analysis && <button onClick={runAnalysis} className="flex items-center gap-2 text-xs font-semibold text-teal-600"><RefreshCw size={14} />Run again</button>}</div>{!analysis ? <EmptyResults /> : <div className="space-y-5"><div className="grid gap-5 md:grid-cols-3"><div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-sm font-medium text-slate-500">Overall ATS score</p><div className="mt-5 flex items-center gap-5"><ScoreRing score={analysis.atsScore.overall} /><div><p className="text-sm font-semibold text-teal-600">Estimated compatibility</p><p className="mt-1 text-xs leading-5 text-slate-400">Not a score from a specific ATS platform.</p></div></div></div><ScoreCard label="Job match score" score={analysis.jobMatchPercentage} detail="Based on your resume and job description" violet /><div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-sm font-medium text-slate-500">Skills detected</p><div className="mt-4 flex flex-wrap gap-2">{analysis.technicalSkills.slice(0, 8).map((skill) => <span key={skill} className="rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">{skill}</span>)}</div><p className="mt-4 text-xs text-slate-400">{analysis.technicalSkills.length} technical skills identified</p></div></div><div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]"><div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><h3 className="font-semibold">ATS score breakdown</h3><p className="mt-1 text-xs text-slate-400">Performance across key categories</p><div className="h-64"><ResponsiveContainer width="100%" height="100%"><RadarChart data={chartData} cx="50%" cy="50%" outerRadius="70%"><PolarGrid stroke="#cbd5e1" /><PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "#94a3b8" }} /><Radar dataKey="score" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.24} /><Tooltip /></RadarChart></ResponsiveContainer></div></div><div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><h3 className="font-semibold">What’s working</h3><p className="mt-1 text-xs text-slate-400">The strongest signals in your resume</p><div className="mt-5 grid gap-5 sm:grid-cols-2"><ListBlock title="Strengths" items={analysis.strengths} tone="positive" /><ListBlock title="Focus areas" items={analysis.weaknesses} tone="negative" /></div></div></div><div className="grid gap-5 lg:grid-cols-2"><div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><ListBlock title="Missing keywords" items={analysis.missingKeywords} tone="neutral" /></div><div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><ListBlock title="Recommended improvements" items={analysis.recommendedImprovements} tone="positive" /></div></div></div>}</section>
      </div> : view === "history" ? <HistoryView records={history} loading={historyLoading} error={historyError} onDelete={deleteHistory} onOpen={openHistory} onSignIn={startSignIn} /> : <SettingsView onSignIn={startSignIn} />}
    </main>
  </div>;
}
