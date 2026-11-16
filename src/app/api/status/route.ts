import { NextResponse, connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET() {
  await connection();

  const [{ data: settings }, { count, error: countError }] =
    await Promise.all([
      supabaseAdmin
        .from("event_settings")
        .select("is_voting_open")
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
  });
}