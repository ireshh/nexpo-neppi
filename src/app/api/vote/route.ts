import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TEAMS, FEEDBACK_QUESTIONS } from "@/config/nexpo";

const validTeamIds = new Set(TEAMS.map((t) => t.id));

export async function POST(req: NextRequest) {
  try {
    // 1. Check if voting is still open
    const { data: settings } = await supabaseAdmin
      .from("event_settings")
      .select("is_voting_open")
      .eq("id", 1)
      .single();

    if (!settings?.is_voting_open) {
      return NextResponse.json(
        { error: "Voting has officially closed for NEXPO!" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      fancy_design,
      clever_engineering,
      bold_marketing,
      voter_token,
      rating_q1,
      rating_q2,
      text_q1,
      text_q2,
    } = body;

    // 2. Validate ballot (all 3 categories required; same team allowed)
    if (
      !validTeamIds.has(fancy_design) ||
      !validTeamIds.has(clever_engineering) ||
      !validTeamIds.has(bold_marketing)
    ) {
      return NextResponse.json(
        { error: "Please select a team for all three categories." },
        { status: 400 }
      );
    }

    if (!voter_token || typeof voter_token !== "string") {
      return NextResponse.json(
        { error: "Missing browser verification token." },
        { status: 400 }
      );
    }

    // 3. Validate feedback (required vs optional)
    const r1 = Number(rating_q1);
    if (!Number.isInteger(r1) || r1 < 1 || r1 > 5) {
      return NextResponse.json(
        { error: "Please answer the required rating question (1-5)." },
        { status: 400 }
      );
    }

    let r2: number | null = null;
    if (rating_q2 !== null && rating_q2 !== undefined && rating_q2 !== "") {
      const parsedR2 = Number(rating_q2);
      if (!Number.isInteger(parsedR2) || parsedR2 < 1 || parsedR2 > 5) {
        return NextResponse.json(
          { error: "Optional rating must be between 1 and 5." },
          { status: 400 }
        );
      }
      r2 = parsedR2;
    } else if (FEEDBACK_QUESTIONS.rating_q2.required) {
      return NextResponse.json(
        { error: "Please complete all required rating questions." },
        { status: 400 }
      );
    }

    const cleanText1 = typeof text_q1 === "string" ? text_q1.trim() : "";
    if (FEEDBACK_QUESTIONS.text_q1.required && !cleanText1) {
      return NextResponse.json(
        { error: "Please answer the required feedback question." },
        { status: 400 }
      );
    }

    const cleanText2 =
      typeof text_q2 === "string" && text_q2.trim().length > 0
        ? text_q2.trim()
        : null;
    if (FEEDBACK_QUESTIONS.text_q2.required && !cleanText2) {
      return NextResponse.json(
        { error: "Please complete all required text questions." },
        { status: 400 }
      );
    }

    // 4. Insert vote (unique voter_token blocks double submissions)
    const { error: voteError } = await supabaseAdmin.from("votes").insert({
      fancy_design,
      clever_engineering,
      bold_marketing,
      voter_token,
    });

    if (voteError) {
      if (voteError.code === "23505") {
        return NextResponse.json(
          { error: "A vote has already been recorded from this device." },
          { status: 409 }
        );
      }
      throw voteError;
    }

    // 5. Insert feedback
    const { error: feedbackError } = await supabaseAdmin.from("feedback").insert({
      rating_q1: r1,
      rating_q2: r2,
      text_q1: cleanText1 || "N/A",
      text_q2: cleanText2,
    });

    if (feedbackError) {
      throw feedbackError;
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Vote submission error:", err);
    return NextResponse.json(
      { error: "Something went wrong submitting your ballot." },
      { status: 500 }
    );
  }
}