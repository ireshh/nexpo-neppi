import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TEAMS } from "@/config/nexpo";

export const dynamic = "force-dynamic";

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
        .single(),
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
    isVotingOpen: settings?.is_voting_open ?? true,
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
    .update({ is_voting_open: Boolean(isVotingOpen) })
    .eq("id", 1);

  if (error) {
    return NextResponse.json(
      { error: "Failed to update voting status" },
      { status: 500 }
    );
  }

  return NextResponse.json({ isVotingOpen: Boolean(isVotingOpen) });
}