import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  const [{ data: settings, error: settingsError }, { count, error: countError }] =
    await Promise.all([
      supabaseAdmin
        .from("event_settings")
        .select("is_voting_open")
        .eq("id", 1)
        .single(),
      supabaseAdmin.from("votes").select("*", { count: "exact", head: true }),
    ]);

  if (settingsError || countError) {
    return NextResponse.json(
      { error: "Failed to fetch event status" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    isVotingOpen: settings?.is_voting_open ?? true,
    totalVotes: count ?? 0,
  });
}