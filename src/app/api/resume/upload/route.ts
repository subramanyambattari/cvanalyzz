import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { extractResumeText, getResumeFileKind } from "@/lib/resume/extract";

const MAX_FILE_NAME_LENGTH = 255;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File)) {
      return errorResponse("Please upload a PDF or DOCX resume.", 400);
    }

    if (fileEntry.name.length > MAX_FILE_NAME_LENGTH) {
      return errorResponse("The file name is too long.", 400);
    }

    const maxBytes = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;

    if (fileEntry.size === 0) {
      return errorResponse("The uploaded file is empty.", 400);
    }

    if (fileEntry.size > maxBytes) {
      return errorResponse(`Resume files must be smaller than ${env.MAX_UPLOAD_SIZE_MB} MB.`, 413);
    }

    const kind = getResumeFileKind(fileEntry);

    if (!kind) {
      return errorResponse("Only PDF and DOCX resume files are supported.", 415);
    }

    const resumeText = await Promise.race([
      extractResumeText(fileEntry, kind),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Resume extraction timed out.")), 20_000);
      }),
    ]);

    return NextResponse.json({
      fileName: fileEntry.name,
      fileType: kind,
      characterCount: resumeText.length,
      resumeText,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to process the resume.";
    const isTimeout = message === "Resume extraction timed out.";
    const isUploadInputError = message.includes("signature is invalid") || message.includes("enough readable text");

    console.error("Resume upload failed:", error);

    return errorResponse(
      isTimeout
        ? "Resume processing timed out. Try a smaller or simpler file."
        : isUploadInputError
          ? message
          : "Unable to read this resume. Please verify that the file is a valid PDF or DOCX resume.",
      isTimeout ? 408 : 422,
    );
  }
}
