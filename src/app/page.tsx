"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Lock, Send, AlertTriangle } from "lucide-react";
import {
  TEAMS,
  VOTING_CATEGORIES,
  DEFAULT_FEEDBACK_CONFIG,
  FeedbackConfig,
  CategoryKey,
} from "@/config/nexpo";

function getOrCreateVoterToken(): string {
  const existing = localStorage.getItem("nexpo_voter_token");
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
  localStorage.setItem("nexpo_voter_token", generated);
  return generated;
}

export default function VotingPage() {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [isVotingOpen, setIsVotingOpen] = useState(false);
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [feedbackConfig, setFeedbackConfig] = useState<FeedbackConfig>(
    DEFAULT_FEEDBACK_CONFIG
  );

  const [votes, setVotes] = useState<Record<CategoryKey, string>>({
    fancy_design: "",
    clever_engineering: "",
    bold_marketing: "",
  });

  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (localStorage.getItem("nexpo_voted") === "true") {
      setAlreadyVoted(true);
    }

    fetch("/api/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.isVotingOpen === "boolean") {
          setIsVotingOpen(data.isVotingOpen);
        }
        if (data.feedbackConfig) {
          const cfg: FeedbackConfig = data.feedbackConfig;
          setFeedbackConfig(cfg);

          // Pre-fill required sliders to the midpoint so they are ready to drag
          const midpoint = Math.ceil(cfg.ratingScale / 2);
          const initialRatings: Record<string, number> = {};
          cfg.ratingQuestions.forEach((q) => {
            if (q.required) {
              initialRatings[q.id] = midpoint;
            }
          });
          setRatings(initialRatings);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingStatus(false));
  }, []);

  const scaleNumbers = Array.from(
    { length: feedbackConfig.ratingScale },
    (_, i) => i + 1
  );
  const midpoint = Math.ceil(feedbackConfig.ratingScale / 2);

  const handleSelectTeam = (category: CategoryKey, teamId: string) => {
    setVotes((prev) => ({ ...prev, [category]: teamId }));
    setErrorMsg(null);
  };

  const handleRatingChange = (questionId: string, value: number) => {
    setRatings((prev) => ({ ...prev, [questionId]: value }));
    setErrorMsg(null);
  };

  const handleClearOptionalRating = (questionId: string) => {
    setRatings((prev) => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  };

  const handleTextChange = (questionId: string, value: string) => {
    setTexts((prev) => ({ ...prev, [questionId]: value }));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!votes.fancy_design || !votes.clever_engineering || !votes.bold_marketing) {
      setErrorMsg(
        "Please select a team for all 3 award categories before submitting."
      );
      return;
    }

    for (const q of feedbackConfig.ratingQuestions) {
      if (q.required && typeof ratings[q.id] !== "number") {
        setErrorMsg(`Please provide a rating for: "${q.label}"`);
        return;
      }
    }

    for (const q of feedbackConfig.textQuestions) {
      if (q.required && !texts[q.id]?.trim()) {
        setErrorMsg(`Please answer the required question: "${q.label}"`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const voter_token = getOrCreateVoterToken();
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...votes,
          voter_token,
          ratings,
          texts,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          localStorage.setItem("nexpo_voted", "true");
          setAlreadyVoted(true);
          return;
        }
        setErrorMsg(data.error || "Submission failed. Please try again.");
        return;
      }

      localStorage.setItem("nexpo_voted", "true");
      setAlreadyVoted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStatus) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="font-mono text-sm tracking-widest text-[#12D3F5] animate-pulse">
          INITIALIZING NEXPO TERMINAL...
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-xl mx-auto px-4 py-8 pb-20">
      {/* Header Banner */}
      <header className="bg-[#2B3741]/60 border border-[#12D3F5]/40 rounded-2xl p-5 mb-6 relative overflow-hidden">
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="inline-block font-mono text-xs uppercase tracking-widest px-2.5 py-1 rounded bg-[#12D3F5]/15 text-[#12D3F5] border border-[#12D3F5]/30 mb-2">
              NEPPI // OFFICIAL BALLOT
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-[#F2F4F7]">
              NEXPO <span className="text-[#B5EC16]">2026</span>
            </h1>
            <p className="text-sm text-[#F2F4F7]/80 mt-1">
              Vote for your favorite teams across all 3 categories and share quick feedback.
            </p>
          </div>
          <img
              src="/nexpo-bot.png"
              alt="NEXPO Robot"
              className="w-20 h-24 object-contain shrink-0"
            />
        </div>
        <div className="h-2 w-full retro-checker mt-4 opacity-60 rounded" />
      </header>

      {/* State 1: Voting Closed */}
      {!isVotingOpen && !alreadyVoted && (
        <section className="bg-[#2B3741] border border-[#12D3F5]/40 rounded-2xl p-8 text-center">
          <Lock className="w-12 h-12 text-[#12D3F5] mx-auto mb-3" />
          <span className="font-mono text-xs uppercase tracking-widest text-[#12D3F5]">
            TERMINAL STANDBY
          </span>
          <h2 className="text-2xl font-bold text-[#F2F4F7] mt-1">
            The Event is Closed Right Now
          </h2>
          <p className="text-sm text-[#F2F4F7]/80 mt-2">
            Voting and feedback are currently locked. Refresh this page once NEXPO kicks off!
          </p>
        </section>
      )}

      {/* State 2: Vote Already Submitted */}
      {alreadyVoted && (
        <section className="bg-[#2B3741] border-2 border-[#B5EC16] rounded-2xl p-8 text-center">
          <CheckCircle2 className="w-14 h-14 text-[#B5EC16] mx-auto mb-3" />
          <span className="font-mono text-xs uppercase tracking-widest text-[#12D3F5]">
            TRANSMISSION LOGGED
          </span>
          <h2 className="text-2xl font-bold text-[#F2F4F7] mt-1">
            Thank You for Voting!
          </h2>
          <p className="text-sm text-[#F2F4F7]/80 mt-2">
            Your anonymous ballot and event feedback have been recorded. Stick around for the live award ceremony!
          </p>
        </section>
      )}

      {/* State 3: Active Ballot & Feedback Form */}
      {isVotingOpen && !alreadyVoted && (
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* PART 1: VOTING CATEGORIES */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[#2B3741] pb-2">
              <h2 className="font-mono text-sm uppercase tracking-wider text-[#12D3F5]">
                01 // CAST YOUR VOTES (ALL 3 REQUIRED)
              </h2>
              <span className="font-mono text-xs text-[#F2F4F7]/60">
                Same team allowed
              </span>
            </div>

            {VOTING_CATEGORIES.map((category, idx) => {
              const selectedId = votes[category.key];
              return (
                <section
                  key={category.key}
                  className="bg-[#2B3741]/70 border border-[#F2F4F7]/15 rounded-2xl p-5"
                >
                  <div className="mb-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-[#12D3F5]">
                        CATEGORY 0{idx + 1}
                      </span>
                      {selectedId && (
                        <span className="font-mono text-xs text-[#B5EC16]">
                          SELECTED
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-[#F2F4F7] mt-0.5">
                      {category.title}
                    </h3>
                    <p className="text-xs text-[#F2F4F7]/75 mt-1">
                      {category.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {TEAMS.map((team) => {
                      const isSelected = selectedId === team.id;
                      return (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => handleSelectTeam(category.key, team.id)}
                          className={`px-3.5 py-3 rounded-xl text-left font-medium text-sm transition-all border ${
                            isSelected
                              ? "bg-[#B5EC16] text-[#0E1118] border-[#B5EC16] font-bold shadow-[0_0_15px_rgba(181,236,22,0.35)]"
                              : "bg-[#0E1118]/80 text-[#F2F4F7] border-[#F2F4F7]/15 hover:border-[#12D3F5]"
                          }`}
                        >
                          <span className="block truncate">{team.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* PART 2: EVENT FEEDBACK */}
          {(feedbackConfig.ratingQuestions.length > 0 ||
            feedbackConfig.textQuestions.length > 0) && (
            <div className="space-y-5">
              <div className="border-b border-[#2B3741] pb-2">
                <h2 className="font-mono text-sm uppercase tracking-wider text-[#12D3F5]">
                  02 // NEXPO EVENT FEEDBACK
                </h2>
              </div>

              <section className="bg-[#2B3741]/70 border border-[#F2F4F7]/15 rounded-2xl p-5 space-y-6">
                {/* Dynamic Retro Sliders */}
                {feedbackConfig.ratingQuestions.map((q) => {
                  const currentVal = ratings[q.id];
                  const isRated = typeof currentVal === "number";
                  const sliderValue = isRated ? currentVal : midpoint;
                  const fillPercent =
                    ((sliderValue - 1) / (feedbackConfig.ratingScale - 1)) * 100;

                  return (
                    <div
                      key={q.id}
                      className="bg-[#0E1118]/60 border border-[#F2F4F7]/10 rounded-xl p-4 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label
                          htmlFor={`slider-${q.id}`}
                          className="block text-sm font-semibold text-[#F2F4F7]"
                        >
                          {q.label}{" "}
                          {q.required ? (
                            <span className="text-[#B5EC16]">*</span>
                          ) : (
                            <span className="text-xs font-normal text-[#F2F4F7]/50">
                              (Optional)
                            </span>
                          )}
                        </label>

                        <div className="flex items-center gap-2 shrink-0">
                          {isRated ? (
                            <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-[#12D3F5]/15 text-[#B5EC16] border border-[#12D3F5]/40 tabular-nums">
                              {currentVal} / {feedbackConfig.ratingScale}
                            </span>
                          ) : (
                            <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-[#2B3741]/60 text-[#F2F4F7]/60">
                              Slide to rate
                            </span>
                          )}

                          {!q.required && isRated && (
                            <button
                              type="button"
                              onClick={() => handleClearOptionalRating(q.id)}
                              className="font-mono text-[11px] text-[#F2F4F7]/50 hover:text-red-300 underline cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Custom Visual Track + Invisible Native Range Input */}
                      <div>
                        <div className="relative h-8 flex items-center select-none">
                          {/* Track Background */}
                          <div className="w-full mx-3 h-3 rounded-full bg-[#2B3741] relative">
                            {/* Active Cyan-to-Lime Fill */}
                            <div
                              className="h-full rounded-full transition-all duration-75"
                              style={{
                                width: `${isRated ? fillPercent : 0}%`,
                                background:
                                  "linear-gradient(90deg, #12D3F5 0%, #B5EC16 100%)",
                              }}
                            />

                            {/* Custom Retro Thumb */}
                            <div
                              className={`w-6 h-6 rounded-lg absolute top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center transition-all duration-75 ${
                                isRated
                                  ? "bg-[#B5EC16] border-2 border-[#0E1118] shadow-[0_0_14px_rgba(181,236,22,0.65)]"
                                  : "bg-[#2B3741] border-2 border-[#12D3F5]"
                              }`}
                              style={{ left: `${fillPercent}%` }}
                            >
                              <span
                                className={`w-1 h-2.5 rounded-full ${
                                  isRated ? "bg-[#0E1118]" : "bg-[#12D3F5]"
                                }`}
                              />
                            </div>
                          </div>

                          {/* Full-width Native Range Overlay for Drag/Touch/Keyboard */}
                          <input
                            id={`slider-${q.id}`}
                            type="range"
                            min={1}
                            max={feedbackConfig.ratingScale}
                            step={1}
                            value={sliderValue}
                            onChange={(e) =>
                              handleRatingChange(q.id, Number(e.target.value))
                            }
                            onPointerDown={() => {
                              if (!isRated) {
                                handleRatingChange(q.id, sliderValue);
                              }
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
                          />
                        </div>

                        {/* Aligned Clickable Tick Numbers */}
                        <div className="relative h-5 mx-3 mt-1">
                          {scaleNumbers.map((num) => {
                            const leftPct =
                              ((num - 1) / (feedbackConfig.ratingScale - 1)) *
                              100;
                            const isCurrent = isRated && currentVal === num;

                            return (
                              <button
                                key={num}
                                type="button"
                                onClick={() => handleRatingChange(q.id, num)}
                                style={{ left: `${leftPct}%` }}
                                className={`absolute -translate-x-1/2 font-mono text-xs px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                                  isCurrent
                                    ? "text-[#B5EC16] font-bold"
                                    : "text-[#F2F4F7]/60 hover:text-[#12D3F5]"
                                }`}
                              >
                                {num}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Dynamic Open-Ended Text Questions */}
                {feedbackConfig.textQuestions.map((q) => (
                  <div key={q.id}>
                    <label
                      htmlFor={`text-${q.id}`}
                      className="block text-sm font-semibold text-[#F2F4F7] mb-2"
                    >
                      {q.label}{" "}
                      {q.required ? (
                        <span className="text-[#B5EC16]">*</span>
                      ) : (
                        <span className="text-xs font-normal text-[#F2F4F7]/50">
                          (Optional)
                        </span>
                      )}
                    </label>
                    <textarea
                      id={`text-${q.id}`}
                      rows={q.required ? 3 : 2}
                      value={texts[q.id] ?? ""}
                      onChange={(e) => handleTextChange(q.id, e.target.value)}
                      placeholder={q.placeholder}
                      className="w-full rounded-xl bg-[#0E1118] border border-[#F2F4F7]/20 p-3 text-sm text-[#F2F4F7] placeholder:text-[#F2F4F7]/40 focus:outline-none focus:border-[#12D3F5]"
                    />
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-red-500/15 border border-red-400 text-red-200 rounded-xl p-4 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-2xl bg-[#B5EC16] hover:bg-[#c5f832] disabled:opacity-50 text-[#0E1118] font-bold text-base tracking-wide flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(181,236,22,0.3)]"
          >
            <Send className="w-5 h-5" />
            {submitting ? "TRANSMITTING..." : "TRANSMIT VOTE & FEEDBACK"}
          </button>
        </form>
      )}
    </main>
  );
}