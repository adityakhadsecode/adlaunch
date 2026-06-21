"use client";

import { useState } from "react";
import { RefreshCw, ShieldCheck, ShieldAlert, KeyRound, Sparkles } from "lucide-react";

interface AdAccountData {
  id: string;
  name: string;
}

interface TopbarProps {
  adAccounts?: AdAccountData[];
  selectedAccountId?: string;
  onSelectAccount?: (id: string) => void;
  metaConnectionStatus?: "connected" | "disconnected" | "expired";
  quotaUsed?: number;
  quotaLimit?: number;
  onSyncAssets?: () => Promise<void>;
}

export default function Topbar({
  adAccounts = [],
  selectedAccountId = "",
  onSelectAccount = () => {},
  metaConnectionStatus = "disconnected",
  quotaUsed = 0,
  quotaLimit = 100,
  onSyncAssets
}: TopbarProps) {
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    if (!onSyncAssets) return;
    try {
      setSyncing(true);
      await onSyncAssets();
    } catch (e) {
      console.error(e);
    } finally {
      setSyncing(false);
    }
  };

  const quotaPercent = Math.min(100, Math.round((quotaUsed / quotaLimit) * 100));

  return (
    <header className="glass-panel border-b border-border h-16 w-full px-6 flex items-center justify-between z-20">
      {/* Left: Ad Account Switcher */}
      <div className="flex items-center gap-4">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Ad Account
        </label>
        <select
          value={selectedAccountId}
          onChange={(e) => onSelectAccount(e.target.value)}
          className="bg-zinc-900 border border-border text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer w-64 transition-all"
        >
          {adAccounts.length === 0 ? (
            <option value="" disabled>No Ad Accounts connected</option>
          ) : (
            adAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.id})
              </option>
            ))
          )}
        </select>

        {onSyncAssets && (
          <button
            onClick={handleSync}
            disabled={syncing || adAccounts.length === 0}
            className="p-2 rounded-lg text-muted-foreground hover:text-white hover:bg-white/5 disabled:opacity-50 transition-all duration-200"
            title="Sync Assets from Meta"
          >
            <RefreshCw size={16} className={syncing ? "animate-spin text-primary" : ""} />
          </button>
        )}
      </div>

      {/* Right: Meta Connection Indicator, Quota Status & Upgrade */}
      <div className="flex items-center gap-6">
        {/* Quota Progress */}
        <div className="hidden sm:flex flex-col items-end gap-1.5">
          <div className="flex items-center justify-between text-xs w-36">
            <span className="text-muted-foreground font-medium">Launch Quota</span>
            <span className="text-white font-bold">{quotaUsed} / {quotaLimit}</span>
          </div>
          <div className="h-1.5 w-36 bg-zinc-800 rounded-full overflow-hidden border border-white/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                quotaPercent > 90
                  ? "bg-red-500 shadow-md shadow-red-500/20"
                  : quotaPercent > 70
                  ? "bg-amber-500 shadow-md shadow-amber-500/20"
                  : "bg-gradient-to-r from-primary to-purple-500"
              }`}
              style={{ width: `${quotaPercent}%` }}
            />
          </div>
        </div>

        {/* Connection Status Badge */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
            metaConnectionStatus === "connected"
              ? "bg-green-500/10 text-green-400 border-green-500/20"
              : metaConnectionStatus === "expired"
              ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
              : "bg-red-500/10 text-red-400 border-red-500/20"
          }`}
        >
          {metaConnectionStatus === "connected" ? (
            <>
              <ShieldCheck size={14} className="shrink-0 animate-pulse" />
              <span>Meta API Live</span>
            </>
          ) : metaConnectionStatus === "expired" ? (
            <>
              <ShieldAlert size={14} className="shrink-0" />
              <span>Token Expiring</span>
            </>
          ) : (
            <>
              <ShieldAlert size={14} className="shrink-0" />
              <span>Meta Disconnected</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
