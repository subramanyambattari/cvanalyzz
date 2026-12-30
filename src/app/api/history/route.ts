import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { deleteAnalysisForUser, listAnalysesForUser } from "@/lib/history";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const analyses = await listAnalysesForUser(session.user.id);
  return NextResponse.json({ analyses });
}

export async function DELETE(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { analysisId?: unknown } | null;
  const analysisId = typeof body?.analysisId === "string" ? body.analysisId : null;

  if (!analysisId) {
    return NextResponse.json({ error: "A valid analysis ID is required." }, { status: 400 });
  }

  const result = await deleteAnalysisForUser(session.user.id, analysisId);

  if (result.count === 0) {
    return NextResponse.json({ error: "Analysis not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
