"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  Rocket,
  ShieldCheck,
  Building,
  KeyRound,
  ChevronRight,
  FolderOpen,
  Sliders,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step state
  const [metaConnected, setMetaConnected] = useState(false);
  const [driveConnected, setDriveConnected] = useState(false);
  const [adAccounts, setAdAccounts] = useState([
    { id: "act_1010203040", name: "US E-commerce Scaling Account", selected: true },
    { id: "act_9988776655", name: "International Retargeting Account", selected: false },
    { id: "act_1122334455", name: "Lead Gen & Branding Hub", selected: false },
  ]);

  // Naming Rule Template
  const [namingRule, setNamingRule] = useState("{date}_{campaignObjective}_{creativeName}_{variant}");
  
  // Launch Template Settings
  const [objective, setObjective] = useState("OUTCOME_SALES");
  const [budgetType, setBudgetType] = useState("DAILY");
  const [budgetAmount, setBudgetAmount] = useState(50);
  const [cta, setCta] = useState("SHOP_NOW");

  const toggleAccount = (id: string) => {
    setAdAccounts(adAccounts.map(acc => 
      acc.id === id ? { ...acc, selected: !acc.selected } : acc
    ));
  };

  const handleNext = () => {
    setError("");
    if (step === 1 && !metaConnected) {
      setError("Please connect your Meta Business account to proceed (or use simulated connection).");
      return;
    }
    setStep(step + 1);
  };

  const handleSimulateMeta = () => {
    setMetaConnected(true);
    setError("");
  };

  const handleFinish = async () => {
    setLoading(true);
    setError("");

    try {
      const selectedAccounts = adAccounts.filter(a => a.selected);
      const res = await fetch("/api/onboarding/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedAccounts,
          namingRule,
          launchTemplate: {
            objective,
            budgetType,
            budgetAmount: parseFloat(budgetAmount.toString()),
            cta,
          }
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Failed to save onboarding settings");
      }

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-4 relative overflow-hidden font-sans">
      {/* Background radial effects */}
      <div className="absolute top-[-25%] left-[-25%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[140px] -z-10" />
      <div className="absolute bottom-[-25%] right-[-25%] w-[70%] h-[70%] bg-purple-500/10 rounded-full blur-[140px] -z-10" />

      <div className="w-full max-w-2xl bg-zinc-900/60 border border-border backdrop-blur-xl p-8 rounded-3xl shadow-2xl relative">
        
        {/* Step indicator */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className="flex items-center flex-1 last:flex-initial">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs border transition-all ${
                step >= s
                  ? "bg-primary text-white border-primary shadow-lg shadow-primary/20"
                  : "bg-zinc-950 text-muted-foreground border-border"
              }`}>
                {s}
              </div>
              {s < 4 && (
                <div className={`h-[2px] flex-1 mx-2 transition-all ${
                  step > s ? "bg-primary" : "bg-border"
                }`} />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5 mb-6">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: CONNECT META */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Building size={20} className="text-primary" /> Connect Meta Business
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                AdLaunch connects directly to the Meta Marketing API. By connecting, we will read your ad accounts, pages, and pixels.
              </p>
            </div>

            <div className="p-6 bg-zinc-950/60 rounded-2xl border border-border space-y-4 flex flex-col items-center justify-center text-center py-8">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
                <KeyRound size={28} />
              </div>
              {metaConnected ? (
                <div className="space-y-2">
                  <p className="text-sm font-bold text-green-400 flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={16} /> Meta Connection Successful
                  </p>
                  <p className="text-xs text-muted-foreground">Tokens initialized and secure.</p>
                </div>
              ) : (
                <div className="space-y-3 w-full max-w-xs">
                  <button
                    onClick={() => signIn("facebook")}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#1877F2] hover:bg-[#166FE5] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#1877F2]/20"
                  >
                    <svg className="h-4 w-4 fill-white mr-1" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    Login with Meta Business
                  </button>
                  <button
                    onClick={handleSimulateMeta}
                    className="w-full py-2 px-4 bg-zinc-900 border border-border hover:bg-zinc-800 text-zinc-300 rounded-xl text-xs font-semibold transition-all"
                  >
                    Simulate Connection (Local Testing)
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-border">
              <button
                onClick={handleNext}
                className="flex items-center gap-1.5 px-5 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-semibold transition-all shadow-lg shadow-primary/25"
              >
                Continue
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: SELECT AD ACCOUNTS */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Sliders size={20} className="text-primary" /> Select Ad Accounts
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Select which Meta ad accounts you want to import into your workspace. You can change this later in Settings.
              </p>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {adAccounts.map((acc) => (
                <div
                  key={acc.id}
                  onClick={() => toggleAccount(acc.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    acc.selected
                      ? "border-primary/40 bg-primary/5 hover:bg-primary/10"
                      : "border-border bg-zinc-950/40 hover:bg-zinc-950/70"
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{acc.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{acc.id}</p>
                  </div>
                  <div className={`h-5 w-5 rounded-md border flex items-center justify-center transition-all ${
                    acc.selected
                      ? "bg-primary border-primary text-white"
                      : "border-zinc-700 bg-transparent"
                  }`}>
                    {acc.selected && <CheckCircle2 size={12} />}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-4 border-t border-border">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2 border border-border hover:bg-white/5 text-zinc-300 rounded-xl text-xs font-semibold transition-all"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="flex items-center gap-1.5 px-5 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-semibold transition-all shadow-lg shadow-primary/25"
              >
                Continue
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: GOOGLE DRIVE (OPTIONAL) */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <FolderOpen size={20} className="text-primary" /> Connect Google Drive (Optional)
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Link your team's Google Drive folder to automatically pull, resize, and stage ad creative folders.
              </p>
            </div>

            <div className="p-6 bg-zinc-950/60 rounded-2xl border border-border flex flex-col items-center justify-center text-center py-8">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
                <FolderOpen size={28} />
              </div>
              {driveConnected ? (
                <div className="space-y-2">
                  <p className="text-sm font-bold text-green-400 flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={16} /> Google Drive Connected
                  </p>
                  <p className="text-xs text-zinc-400">Direct creative asset imports ready.</p>
                </div>
              ) : (
                <div className="space-y-3 w-full max-w-xs">
                  <button
                    onClick={() => signIn("google")}
                    className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 border border-border text-white rounded-xl text-xs font-bold transition-all"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path
                        fill="#EA4335"
                        d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.227-3.1C18.281 1.05 15.45 0 12.24 0 5.58 0 0 5.37 0 12s5.58 12 12.24 12c6.96 0 11.57-4.89 11.57-11.79 0-.795-.085-1.4-.195-1.925H12.24z"
                      />
                    </svg>
                    Link Google Drive
                  </button>
                  <button
                    onClick={() => setDriveConnected(true)}
                    className="text-xs text-muted-foreground hover:text-white underline transition-colors"
                  >
                    Skip connection for now
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-between pt-4 border-t border-border">
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2 border border-border hover:bg-white/5 text-zinc-300 rounded-xl text-xs font-semibold transition-all"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="flex items-center gap-1.5 px-5 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-semibold transition-all shadow-lg shadow-primary/25"
              >
                Continue
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: NAMING RULES & TEMPLATES */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Rocket size={20} className="text-primary" /> Naming Rules & Settings
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Configure your first Naming Rule template and default parameters to streamline the 2-click launch flow.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Ad Naming Pattern
                </label>
                <input
                  type="text"
                  value={namingRule}
                  onChange={(e) => setNamingRule(e.target.value)}
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3.5 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
                <span className="text-[10px] text-muted-foreground block">
                  Tokens: <span className="font-mono">{`{date}`}</span>, <span className="font-mono">{`{campaignObjective}`}</span>, <span className="font-mono">{`{creativeName}`}</span>, <span className="font-mono">{`{variant}`}</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Default Objective
                  </label>
                  <select
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="OUTCOME_SALES">Sales / Conversions</option>
                    <option value="OUTCOME_LEADS">Lead Generation</option>
                    <option value="OUTCOME_TRAFFIC">Website Traffic</option>
                    <option value="OUTCOME_ENGAGEMENT">Engagement</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Default Budget (USD)
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={budgetType}
                      onChange={(e) => setBudgetType(e.target.value)}
                      className="bg-zinc-950 border border-border rounded-xl py-2 px-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="DAILY">Daily</option>
                      <option value="LIFETIME">Lifetime</option>
                    </select>
                    <input
                      type="number"
                      value={budgetAmount}
                      onChange={(e) => setBudgetAmount(Number(e.target.value))}
                      className="flex-1 bg-zinc-950 border border-border rounded-xl py-2 px-3.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-border">
              <button
                onClick={() => setStep(3)}
                className="px-4 py-2 border border-border hover:bg-white/5 text-zinc-300 rounded-xl text-xs font-semibold transition-all"
              >
                Back
              </button>
              <button
                onClick={handleFinish}
                disabled={loading}
                className="flex items-center gap-1.5 px-5 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-semibold transition-all shadow-lg shadow-primary/25 disabled:opacity-50"
              >
                {loading ? "Saving..." : "Complete Setup"}
                {!loading && <CheckCircle2 size={14} />}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
