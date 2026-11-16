import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TEAMS } from "@/config/nexpo";

function isAuthorized(req: NextRequest): boolean {
  const provided = req.headers.get("x-admin-password");
  return Boolean(provided && provided === process.env.ADMIN_PASSWORD);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: votes }, { data: feedback }, { data: settings }] =
    await Promise.all([
      supabaseAdmin.from("votes").select("*"),
      supabaseAdmin
        .from("feedback")
        .select("*")
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("event_settings")
        .select("is_voting_open")
        .eq("id", 1)
        .maybeSingle(),
    ]);

  const allVotes = votes ?? [];

  const tallyCategory = (
    field: "fancy_design" | "clever_engineering" | "bold_marketing"
  ) => {
    const counts: Record<string, number> = {};
    TEAMS.forEach((t) => (counts[t.id] = 0));

    allVotes.forEach((v) => {
      const choice = v[field] as string;
      if (counts[choice] !== undefined) {
        counts[choice] += 1;
      }
    });

    return TEAMS.map((t) => ({
      id: t.id,
      name: t.name,
      votes: counts[t.id],
    })).sort((a, b) => b.votes - a.votes);
  };

  return NextResponse.json({
    isVotingOpen: settings?.is_voting_open ?? false,
    totalVotes: allVotes.length,
    tallies: {
      fancy_design: tallyCategory("fancy_design"),
      clever_engineering: tallyCategory("clever_engineering"),
      bold_marketing: tallyCategory("bold_marketing"),
    },
    feedback: feedback ?? [],
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { isVotingOpen } = await req.json();

  const { error } = await supabaseAdmin
    .from("event_settings")
    .upsert(
      { id: 1, is_voting_open: Boolean(isVotingOpen) },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Admin toggle error:", error);
    return NextResponse.json(
      { error: `Database error: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ isVotingOpen: Boolean(isVotingOpen) });
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dummyUuid = "00000000-0000-0000-0000-000000000000";

  const [{ error: votesError }, { error: feedbackError }] = await Promise.all([
    supabaseAdmin.from("votes").delete().neq("id", dummyUuid),
    supabaseAdmin.from("feedback").delete().neq("id", dummyUuid),
  ]);

  if (votesError || feedbackError) {
    console.error("Reset error:", votesError || feedbackError);
    return NextResponse.json(
      {
        error: `Failed to reset data: ${(votesError || feedbackError)?.message}`,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}