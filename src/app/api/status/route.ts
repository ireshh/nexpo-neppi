import { NextResponse, connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { resolveFeedbackConfig } from "@/config/nexpo";

export async function GET() {
  await connection();

  const [{ data: settings }, { count, error: countError }] =
    await Promise.all([
      supabaseAdmin
        .from("event_settings")
        .select("is_voting_open, feedback_config")
        .eq("id", 1)
        .maybeSingle(),
      supabaseAdmin.from("votes").select("*", { count: "exact", head: true }),
    ]);

  if (countError) {
    return NextResponse.json(
      { error: "Failed to fetch event status" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    isVotingOpen: settings?.is_voting_open ?? false,
    totalVotes: count ?? 0,
    feedbackConfig: resolveFeedbackConfig(settings?.feedback_config),
  });
}