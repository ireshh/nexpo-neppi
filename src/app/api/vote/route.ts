import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TEAMS, resolveFeedbackConfig } from "@/config/nexpo";

const validTeamIds = new Set(TEAMS.map((t) => t.id));

export async function POST(req: NextRequest) {
  try {
    const { data: settings } = await supabaseAdmin
      .from("event_settings")
      .select("is_voting_open, feedback_config")
      .eq("id", 1)
      .maybeSingle();

    if (!settings?.is_voting_open) {
      return NextResponse.json(
        { error: "Voting has officially closed for NEXPO!" },
        { status: 403 }
      );
    }

    const config = resolveFeedbackConfig(settings.feedback_config);
    const maxScale = config.ratingScale;

    const body = await req.json();
    const {
      fancy_design,
      clever_engineering,
      bold_marketing,
      voter_token,
      ratings = {},
      texts = {},
    } = body;

    // 1. Validate ballot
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

    // 2. Validate dynamic rating questions
    const cleanRatings: Record<string, number> = {};
    for (const q of config.ratingQuestions) {
      const rawVal = ratings?.[q.id];
      if (rawVal === null || rawVal === undefined || rawVal === "") {
        if (q.required) {
          return NextResponse.json(
            { error: `Please rate: "${q.label}"` },
            { status: 400 }
          );
        }
        continue;
      }

      const num = Number(rawVal);
      if (!Number.isInteger(num) || num < 1 || num > maxScale) {
        return NextResponse.json(
          { error: `Ratings must be between 1 and ${maxScale}.` },
          { status: 400 }
        );
      }
      cleanRatings[q.id] = num;
    }

    // 3. Validate dynamic text questions
    const cleanTexts: Record<string, string> = {};
    for (const q of config.textQuestions) {
      const rawText = typeof texts?.[q.id] === "string" ? texts[q.id].trim() : "";
      if (!rawText) {
        if (q.required) {
          return NextResponse.json(
            { error: `Please answer: "${q.label}"` },
            { status: 400 }
          );
        }
        continue;
      }
      cleanTexts[q.id] = rawText;
    }

    // 4. Insert vote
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

    // 5. Insert feedback (stores full dynamic map in `responses` + populates legacy columns)
    const ratingValues = Object.values(cleanRatings);
    const textValues = Object.values(cleanTexts);

    const { error: feedbackError } = await supabaseAdmin.from("feedback").insert({
      rating_q1: ratingValues[0] ?? null,
      rating_q2: ratingValues[1] ?? null,
      text_q1: textValues[0] ?? null,
      text_q2: textValues[1] ?? null,
      responses: {
        ratings: cleanRatings,
        texts: cleanTexts,
      },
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