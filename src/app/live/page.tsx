"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Radio, Lock } from "lucide-react";

export default function LiveMonitorPage() {
  const [totalVotes, setTotalVotes] = useState<number>(0);
  const [isVotingOpen, setIsVotingOpen] = useState<boolean>(false);
  const [voteUrl, setVoteUrl] = useState<string>("");

  useEffect(() => {
    setVoteUrl(window.location.origin);

    const fetchStatus = async () => {
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        const data = await res.json();
        if (typeof data.totalVotes === "number") setTotalVotes(data.totalVotes);
        if (typeof data.isVotingOpen === "boolean") setIsVotingOpen(data.isVotingOpen);
      } catch {
        // Ignore transient network drops on venue Wi-Fi
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="min-h-screen flex flex-col justify-between p-8 md:p-12 bg-[#0E1118] text-[#F2F4F7]">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-[#2B3741] pb-6">
        <div className="flex items-center gap-5">
          <img
                src="/nexpo-bot.png"
                alt="NEXPO Robot"
                className="w-28 h-32 object-contain"
              />
          <div>
            <p className="font-mono text-sm tracking-widest text-[#12D3F5]">
              NEPPI // TUAS EXHIBITION HALL
            </p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              NEXPO<span className="text-[#B5EC16]">2026</span>
            </h1>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 px-5 py-3 rounded-full font-mono text-sm font-bold border ${
            isVotingOpen
              ? "bg-[#B5EC16]/15 text-[#B5EC16] border-[#B5EC16]"
              : "bg-red-500/15 text-red-300 border-red-400"
          }`}
        >
          {isVotingOpen ? (
            <>
              <Radio className="w-5 h-5 animate-pulse" />
              BALLOTS OPEN
            </>
          ) : (
            <>
              <Lock className="w-5 h-5" />
              VOTING CLOSED
            </>
          )}
        </div>
      </header>

      {/* Center Display: Live Counter + QR Code */}
      <div className="grid md:grid-cols-2 gap-10 items-center my-auto py-8">
        {/* Left: Live Vote Counter */}
        <div className="bg-[#2B3741]/60 border-2 border-[#12D3F5]/40 rounded-3xl p-8 md:p-12 text-center">
          <p className="font-mono text-sm md:text-base uppercase tracking-widest text-[#12D3F5] mb-4">
            TOTAL BALLOTS TRANSMITTED
          </p>
          <div className="font-mono text-8xl md:text-9xl font-bold text-[#B5EC16] tracking-tighter tabular-nums">
            {String(totalVotes).padStart(3, "0")}
          </div>
          <p className="text-base md:text-lg text-[#F2F4F7]/80 mt-6">
            3 Award Categories: <span className="text-[#12D3F5]">Fancy Design</span> •{" "}
            <span className="text-[#12D3F5]">Clever Engineering</span> •{" "}
            <span className="text-[#12D3F5]">Bold Marketing</span>
          </p>
        </div>

        {/* Right: QR Code */}
        <div className="bg-[#2B3741]/60 border-2 border-[#B5EC16]/50 rounded-3xl p-8 md:p-12 flex flex-col items-center text-center">
          <p className="font-mono text-sm md:text-base uppercase tracking-widest text-[#B5EC16] mb-6">
            SCAN TO VOTE & GIVE FEEDBACK
          </p>
          <div className="bg-[#F2F4F7] p-6 rounded-2xl shadow-2xl">
            {voteUrl && (
              <QRCodeSVG
                value={voteUrl}
                size={240}
                bgColor="#F2F4F7"
                fgColor="#0E1118"
                level="H"
              />
            )}
          </div>
          <p className="font-mono text-sm text-[#12D3F5] mt-6 break-all">
            {voteUrl.replace(/^https?:\/\//, "")}
          </p>
        </div>
      </div>

      {/* Bottom Bar */}
      <footer className="space-y-3">
        <div className="h-2.5 w-full retro-checker opacity-70 rounded" />
        <div className="flex justify-between font-mono text-xs text-[#F2F4F7]/60">
          <span>STANDINGS HIDDEN UNTIL AWARD CEREMONY</span>
          <span>AUTO-SYNCING EVERY 5S</span>
        </div>
      </footer>
    </main>
  );
}