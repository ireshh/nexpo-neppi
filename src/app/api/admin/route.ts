import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TEAMS, resolveFeedbackConfig } from "@/config/nexpo";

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
        .select("is_voting_open, feedback_config")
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

  // Normalize feedback rows so both dynamic JSONB and legacy columns work cleanly
  const normalizedFeedback = (feedback ?? []).map((row) => {
    const resp =
      row.responses && typeof row.responses === "object"
        ? (row.responses as {
            ratings?: Record<string, number>;
            texts?: Record<string, string>;
          })
        : {};

    const ratings: Record<string, number> = { ...(resp.ratings ?? {}) };
    const texts: Record<string, string> = { ...(resp.texts ?? {}) };

    if (Object.keys(ratings).length === 0) {
      if (typeof row.rating_q1 === "number") ratings["rating-1"] = row.rating_q1;
      if (typeof row.rating_q2 === "number") ratings["rating-2"] = row.rating_q2;
    }

    if (Object.keys(texts).length === 0) {
      if (row.text_q1 && row.text_q1 !== "N/A") texts["text-1"] = row.text_q1;
      if (row.text_q2) texts["text-2"] = row.text_q2;
    }

    return {
      id: row.id as string,
      created_at: row.created_at as string,
      ratings,
      texts,
    };
  });

  return NextResponse.json({
    isVotingOpen: settings?.is_voting_open ?? false,
    feedbackConfig: resolveFeedbackConfig(settings?.feedback_config),
    totalVotes: allVotes.length,
    tallies: {
      fancy_design: tallyCategory("fancy_design"),
      clever_engineering: tallyCategory("clever_engineering"),
      bold_marketing: tallyCategory("bold_marketing"),
    },
    feedback: normalizedFeedback,
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  const { data: existing } = await supabaseAdmin
    .from("event_settings")
    .select("is_voting_open, feedback_config")
    .eq("id", 1)
    .maybeSingle();

  const nextIsVotingOpen =
    typeof body.isVotingOpen === "boolean"
      ? body.isVotingOpen
      : existing?.is_voting_open ?? false;

  const nextFeedbackConfig = body.feedbackConfig
    ? resolveFeedbackConfig(body.feedbackConfig)
    : resolveFeedbackConfig(existing?.feedback_config);

  const { error } = await supabaseAdmin.from("event_settings").upsert(
    {
      id: 1,
      is_voting_open: nextIsVotingOpen,
      feedback_config: nextFeedbackConfig,
    },
    { onConflict: "id" }
  );

  if (error) {
    console.error("Admin settings error:", error);
    return NextResponse.json(
      { error: `Database error: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    isVotingOpen: nextIsVotingOpen,
    feedbackConfig: nextFeedbackConfig,
  });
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