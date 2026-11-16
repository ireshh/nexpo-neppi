"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Lock,
  Unlock,
  Trophy,
  Download,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { VOTING_CATEGORIES, CategoryKey } from "@/config/nexpo";

interface TallyItem {
  id: string;
  name: string;
  votes: number;
}

interface FeedbackRow {
  id: string;
  created_at: string;
  rating_q1: number;
  rating_q2: number | null;
  text_q1: string;
  text_q2: string | null;
}

interface AdminData {
  isVotingOpen: boolean;
  totalVotes: number;
  tallies: Record<CategoryKey, TallyItem[]>;
  feedback: FeedbackRow[];
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");
  const [actionError, setActionError] = useState("");
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [deviceUnlockedMsg, setDeviceUnlockedMsg] = useState(false);

  const fetchAdminData = useCallback(async (pwd: string) => {
    setLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin", {
        cache: "no-store",
        headers: { "x-admin-password": pwd },
      });
      if (res.status === 401) {
        setAuthenticated(false);
        sessionStorage.removeItem("nexpo_admin_pwd");
        setAuthError("Invalid admin password.");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Failed to load admin data.");
        return;
      }
      setData(json);
      setAuthenticated(true);
      sessionStorage.setItem("nexpo_admin_pwd", pwd);
    } catch {
      setAuthError("Failed to connect to admin API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("nexpo_admin_pwd");
    if (saved) {
      setPassword(saved);
      fetchAdminData(saved);
    }
  }, [fetchAdminData]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAdminData(password);
  };

  const toggleVoting = async () => {
    if (!data) return;
    setToggling(true);
    setActionError("");
    const nextState = !data.isVotingOpen;

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({ isVotingOpen: nextState }),
      });

      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Could not update voting state.");
        return;
      }

      setData((prev) => (prev ? { ...prev, isVotingOpen: nextState } : prev));
      await fetchAdminData(password);
    } catch {
      setActionError("Network error while toggling voting status.");
    } finally {
      setToggling(false);
    }
  };

  const handleResetAllBallots = async () => {
    setResetting(true);
    setActionError("");
    try {
      const res = await fetch("/api/admin", {
        method: "DELETE",
        headers: { "x-admin-password": password },
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Failed to reset ballots.");
        return;
      }
      setConfirmReset(false);
      await fetchAdminData(password);
    } catch {
      setActionError("Network error while resetting ballots.");
    } finally {
      setResetting(false);
    }
  };

  const handleResetThisDevice = () => {
    localStorage.removeItem("nexpo_voted");
    localStorage.removeItem("nexpo_voter_token");
    setDeviceUnlockedMsg(true);
    setTimeout(() => setDeviceUnlockedMsg(false), 3000);
  };

  const downloadFeedbackCsv = () => {
    if (!data) return;
    const headers = [
      "Timestamp",
      "Rating Q1 (1-5)",
      "Rating Q2 (1-5)",
      "Feedback Q1",
      "Feedback Q2",
    ];
    const escapeCsv = (val: string | number | null) => {
      if (val === null || val === undefined) return "";
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = data.feedback.map((f) =>
      [
        escapeCsv(new Date(f.created_at).toLocaleString()),
        escapeCsv(f.rating_q1),
        escapeCsv(f.rating_q2),
        escapeCsv(f.text_q1),
        escapeCsv(f.text_q2),
      ].join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `nexpo-feedback-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!authenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-[#2B3741] border border-[#12D3F5]/40 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#12D3F5]">
            <ShieldCheck className="w-6 h-6" />
            <h1 className="font-mono text-lg font-bold">NEXPO ADMIN ACCESS</h1>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter ADMIN_PASSWORD"
            className="w-full rounded-xl bg-[#0E1118] border border-[#F2F4F7]/20 p-3 text-sm text-[#F2F4F7] focus:outline-none focus:border-[#12D3F5]"
          />
          {authError && <p className="text-xs text-red-400">{authError}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#B5EC16] text-[#0E1118] font-bold text-sm"
          >
            {loading ? "VERIFYING..." : "UNLOCK DASHBOARD"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Top Control Header */}
      <header className="bg-[#2B3741] border border-[#12D3F5]/40 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="font-mono text-xs text-[#12D3F5]">
                CONTROL CENTER
              </span>
              <span
                className={`font-mono text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  data?.isVotingOpen
                    ? "bg-[#B5EC16]/20 text-[#B5EC16] border border-[#B5EC16]"
                    : "bg-red-500/20 text-red-300 border border-red-400"
                }`}
              >
                {data?.isVotingOpen ? "STATUS: LIVE & OPEN" : "STATUS: CLOSED"}
              </span>
            </div>
            <h1 className="text-2xl font-bold">
              NEXPO Live Results{" "}
              <span className="font-mono text-[#B5EC16]">
                ({data?.totalVotes ?? 0} Ballots)
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fetchAdminData(password)}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-[#0E1118] border border-[#F2F4F7]/20 text-sm font-mono flex items-center gap-2 hover:border-[#12D3F5] cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={toggleVoting}
              disabled={toggling}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
                data?.isVotingOpen
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-[#B5EC16] hover:bg-[#c5f832] text-[#0E1118]"
              }`}
            >
              {data?.isVotingOpen ? (
                <>
                  <Lock className="w-4 h-4" />
                  {toggling ? "CLOSING..." : "CLOSE VOTING NOW"}
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  {toggling ? "OPENING..." : "OPEN VOTING FOR EVENT"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Rehearsal & Reset Controls */}
        <div className="pt-4 border-t border-[#F2F4F7]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetThisDevice}
              className="px-3.5 py-2 rounded-xl bg-[#0E1118]/80 border border-[#F2F4F7]/20 hover:border-[#12D3F5] text-xs font-mono text-[#F2F4F7] flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#12D3F5]" />
              {deviceUnlockedMsg
                ? "DEVICE LOCK CLEARED!"
                : "CLEAR MY BROWSER VOTE LOCK"}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3.5 py-2 rounded-xl bg-red-500/10 border border-red-400/40 hover:bg-red-500/20 text-xs font-mono text-red-300 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                RESET ALL BALLOTS & FEEDBACK
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-red-500/15 border border-red-400 rounded-xl px-3 py-1.5">
                <span className="font-mono text-xs text-red-200">
                  Wipe all database votes?
                </span>
                <button
                  type="button"
                  onClick={handleResetAllBallots}
                  disabled={resetting}
                  className="px-3 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-white font-mono text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {resetting ? "WIPING..." : "YES, WIPE ALL"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  disabled={resetting}
                  className="px-2.5 py-1 rounded-lg bg-[#0E1118] text-[#F2F4F7] font-mono text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {actionError && (
          <div className="flex items-start gap-2 bg-red-500/15 border border-red-400 text-red-200 rounded-xl p-3 text-xs font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}
      </header>

      {/* Category Leaderboards */}
      <section className="grid md:grid-cols-3 gap-6">
        {VOTING_CATEGORIES.map((category) => {
          const items = data?.tallies[category.key] ?? [];
          const topVotes = items[0]?.votes ?? 0;

          return (
            <div
              key={category.key}
              className="bg-[#2B3741]/70 border border-[#F2F4F7]/15 rounded-2xl p-5"
            >
              <div className="flex items-center gap-2 text-[#12D3F5] mb-3">
                <Trophy className="w-5 h-5" />
                <h2 className="font-bold text-lg text-[#F2F4F7]">
                  {category.title}
                </h2>
              </div>

              <div className="space-y-2.5">
                {items.map((team, idx) => {
                  const isLeader = topVotes > 0 && team.votes === topVotes;
                  const pct =
                    data && data.totalVotes > 0
                      ? Math.round((team.votes / data.totalVotes) * 100)
                      : 0;

                  return (
                    <div
                      key={team.id}
                      className={`p-3 rounded-xl border ${
                        isLeader
                          ? "bg-[#B5EC16]/15 border-[#B5EC16]"
                          : "bg-[#0E1118]/70 border-[#F2F4F7]/10"
                      }`}
                    >
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-medium">
                          <span className="font-mono text-xs text-[#F2F4F7]/50 mr-2">
                            #{idx + 1}
                          </span>
                          {team.name}
                        </span>
                        <span className="font-mono font-bold text-[#B5EC16]">
                          {team.votes}{" "}
                          <span className="text-xs text-[#F2F4F7]/60">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Feedback Responses */}
      <section className="bg-[#2B3741]/70 border border-[#F2F4F7]/15 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              Event Feedback ({data?.feedback.length ?? 0})
            </h2>
            <p className="text-xs text-[#F2F4F7]/70">
              Export all responses for Unna & Lucas.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadFeedbackCsv}
            className="px-4 py-2.5 rounded-xl bg-[#12D3F5] text-[#0E1118] font-bold text-sm flex items-center gap-2 self-start cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {data?.feedback.length === 0 && (
            <p className="text-sm text-[#F2F4F7]/60">
              No feedback submitted yet.
            </p>
          )}
          {data?.feedback.map((item) => (
            <div
              key={item.id}
              className="bg-[#0E1118]/80 border border-[#F2F4F7]/10 rounded-xl p-4 space-y-2 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#12D3F5]">
                <span>
                  Q1 Rating:{" "}
                  <strong className="text-[#B5EC16]">{item.rating_q1}/5</strong>
                  {item.rating_q2 !== null && (
                    <>
                      {" "}
                      • Q2 Rating:{" "}
                      <strong className="text-[#B5EC16]">
                        {item.rating_q2}/5
                      </strong>
                    </>
                  )}
                </span>
                <span className="text-[#F2F4F7]/50">
                  {new Date(item.created_at).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-[#F2F4F7]">
                <span className="font-mono text-xs text-[#F2F4F7]/50 mr-2">
                  Q1:
                </span>
                {item.text_q1}
              </p>
              {item.text_q2 && (
                <p className="text-[#F2F4F7]/85">
                  <span className="font-mono text-xs text-[#F2F4F7]/50 mr-2">
                    Q2:
                  </span>
                  {item.text_q2}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}