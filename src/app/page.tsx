"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Lock, Send, AlertTriangle } from "lucide-react";
import {
  TEAMS,
  VOTING_CATEGORIES,
  FEEDBACK_QUESTIONS,
  CategoryKey,
} from "@/config/nexpo";
import { RobotMascot } from "@/components/RobotMascot";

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

  const [votes, setVotes] = useState<Record<CategoryKey, string>>({
    fancy_design: "",
    clever_engineering: "",
    bold_marketing: "",
  });

  const [ratingQ1, setRatingQ1] = useState<number | null>(null);
  const [ratingQ2, setRatingQ2] = useState<number | null>(null);
  const [textQ1, setTextQ1] = useState("");
  const [textQ2, setTextQ2] = useState("");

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
      })
      .catch(() => {})
      .finally(() => setLoadingStatus(false));
  }, []);

  const handleSelectTeam = (category: CategoryKey, teamId: string) => {
    setVotes((prev) => ({ ...prev, [category]: teamId }));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!votes.fancy_design || !votes.clever_engineering || !votes.bold_marketing) {
      setErrorMsg("Please select a team for all 3 award categories before submitting.");
      return;
    }

    if (!ratingQ1) {
      setErrorMsg("Please select a 1–5 rating for the required feedback question.");
      return;
    }

    if (FEEDBACK_QUESTIONS.text_q1.required && !textQ1.trim()) {
      setErrorMsg("Please answer the required feedback question.");
      return;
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
          rating_q1: ratingQ1,
          rating_q2: ratingQ2,
          text_q1: textQ1,
          text_q2: textQ2,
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
          <RobotMascot className="w-20 h-24 shrink-0" />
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
          <div className="space-y-5">
            <div className="border-b border-[#2B3741] pb-2">
              <h2 className="font-mono text-sm uppercase tracking-wider text-[#12D3F5]">
                02 // NEXPO EVENT FEEDBACK
              </h2>
            </div>

            <section className="bg-[#2B3741]/70 border border-[#F2F4F7]/15 rounded-2xl p-5 space-y-6">
              {/* Rating Q1 (Required) */}
              <div>
                <label className="block text-sm font-semibold text-[#F2F4F7] mb-2">
                  {FEEDBACK_QUESTIONS.rating_q1.label}{" "}
                  <span className="text-[#B5EC16]">*</span>
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRatingQ1(num)}
                      className={`py-3 rounded-xl font-mono font-bold text-base border transition-all ${
                        ratingQ1 === num
                          ? "bg-[#12D3F5] text-[#0E1118] border-[#12D3F5]"
                          : "bg-[#0E1118]/80 text-[#F2F4F7] border-[#F2F4F7]/15 hover:border-[#12D3F5]"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between font-mono text-[11px] text-[#F2F4F7]/50 mt-1.5 px-1">
                  <span>1 = Low</span>
                  <span>5 = Awesome</span>
                </div>
              </div>

              {/* Rating Q2 (Optional) */}
              <div>
                <label className="block text-sm font-semibold text-[#F2F4F7] mb-2">
                  {FEEDBACK_QUESTIONS.rating_q2.label}
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRatingQ2(ratingQ2 === num ? null : num)}
                      className={`py-3 rounded-xl font-mono font-bold text-base border transition-all ${
                        ratingQ2 === num
                          ? "bg-[#12D3F5] text-[#0E1118] border-[#12D3F5]"
                          : "bg-[#0E1118]/80 text-[#F2F4F7] border-[#F2F4F7]/15 hover:border-[#12D3F5]"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Q1 (Required) */}
              <div>
                <label className="block text-sm font-semibold text-[#F2F4F7] mb-2">
                  {FEEDBACK_QUESTIONS.text_q1.label}{" "}
                  {FEEDBACK_QUESTIONS.text_q1.required && (
                    <span className="text-[#B5EC16]">*</span>
                  )}
                </label>
                <textarea
                  rows={3}
                  value={textQ1}
                  onChange={(e) => setTextQ1(e.target.value)}
                  placeholder={FEEDBACK_QUESTIONS.text_q1.placeholder}
                  className="w-full rounded-xl bg-[#0E1118] border border-[#F2F4F7]/20 p-3 text-sm text-[#F2F4F7] placeholder:text-[#F2F4F7]/40 focus:outline-none focus:border-[#12D3F5]"
                />
              </div>

              {/* Text Q2 (Optional) */}
              <div>
                <label className="block text-sm font-semibold text-[#F2F4F7] mb-2">
                  {FEEDBACK_QUESTIONS.text_q2.label}
                </label>
                <textarea
                  rows={2}
                  value={textQ2}
                  onChange={(e) => setTextQ2(e.target.value)}
                  placeholder={FEEDBACK_QUESTIONS.text_q2.placeholder}
                  className="w-full rounded-xl bg-[#0E1118] border border-[#F2F4F7]/20 p-3 text-sm text-[#F2F4F7] placeholder:text-[#F2F4F7]/40 focus:outline-none focus:border-[#12D3F5]"
                />
              </div>
            </section>
          </div>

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