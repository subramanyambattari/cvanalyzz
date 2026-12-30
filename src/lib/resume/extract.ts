import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { WorkerMessageHandler } from "pdfjs-dist/legacy/build/pdf.worker.mjs";

import { sanitizeDocumentText } from "@/lib/utils";

export const ACCEPTED_RESUME_TYPES = {
  pdf: {
    extensions: [".pdf"],
    mimeTypes: ["application/pdf", "application/x-pdf", "application/octet-stream"],
  },
  docx: {
    extensions: [".docx"],
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/octet-stream",
    ],
  },
} as const;

export type ResumeFileKind = keyof typeof ACCEPTED_RESUME_TYPES;

const pdfJsGlobal = globalThis as typeof globalThis & {
  pdfjsWorker?: { WorkerMessageHandler: unknown };
};

pdfJsGlobal.pdfjsWorker ??= { WorkerMessageHandler };

export function getResumeFileKind(file: Pick<File, "name" | "type">): ResumeFileKind | null {
  const extension = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
  const mimeType = file.type.toLowerCase().split(";", 1)[0].trim();

  for (const [kind, definition] of Object.entries(ACCEPTED_RESUME_TYPES) as [ResumeFileKind, (typeof ACCEPTED_RESUME_TYPES)[ResumeFileKind]][]) {
    if (definition.extensions.includes(extension as never) && (mimeType === "" || definition.mimeTypes.includes(mimeType as never))) {
      return kind;
    }
  }

  return null;
}

function hasPdfSignature(buffer: Buffer) {
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

function hasZipSignature(buffer: Buffer) {
  return buffer.subarray(0, 2).toString("ascii") === "PK";
}

async function extractPdf(buffer: Buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });

  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function extractDocx(buffer: Buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function extractResumeText(file: File, kind: ResumeFileKind) {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (kind === "pdf" && !hasPdfSignature(buffer)) {
    throw new Error("The uploaded PDF signature is invalid.");
  }

  if (kind === "docx" && !hasZipSignature(buffer)) {
    throw new Error("The uploaded DOCX signature is invalid.");
  }

  const extractedText = kind === "pdf" ? await extractPdf(buffer) : await extractDocx(buffer);
  const text = sanitizeDocumentText(extractedText);

  if (text.length < 80) {
    throw new Error("The resume did not contain enough readable text.");
  }

  return text;
}
