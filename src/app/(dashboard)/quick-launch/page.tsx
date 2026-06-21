"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Rocket,
  Settings,
  Sparkles,
  HelpCircle,
  FileText,
  CheckCircle,
  Loader2,
  AlertCircle,
  LayoutGrid
} from "lucide-react";
import { resolveNamingPattern } from "@/lib/meta/naming-engine";

interface AdAccount {
  id: string;
  name: string;
}

interface LaunchTemplate {
  id: string;
  name: string;
  defaultObjective: string;
  defaultBudgetType: string;
  defaultBudgetAmount: number;
  defaultCta: string;
}

interface CreativeAsset {
  id: string;
  s3Key: string;
  fileUrl: string;
  fileType: string;
  aspectRatio: string;
}

interface CopyTemplate {
  id: string;
  name: string;
  primaryTextVariants: string[];
  headlineVariants: string[];
  callToAction: string;
}

export default function QuickLaunchPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Data lists
  const [accounts, setAccounts] = useState<AdAccount[]>([]);
  const [templates, setTemplates] = useState<LaunchTemplate[]>([]);
  const [creatives, setCreatives] = useState<CreativeAsset[]>([]);
  const [copyTemplates, setCopyTemplates] = useState<CopyTemplate[]>([]);

  // Selected values
  const [selectedAccount, setSelectedAccount] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [selectedCreatives, setSelectedCreatives] = useState<string[]>([]);
  const [selectedCopyTemplate, setSelectedCopyTemplate] = useState("");

  // Dynamic parameters (auto-filled by template)
  const [objective, setObjective] = useState("OUTCOME_SALES");
  const [budgetType, setBudgetType] = useState("DAILY");
  const [budgetAmount, setBudgetAmount] = useState(50);
  const [cta, setCta] = useState("SHOP_NOW");

  // Custom text overrides
  const [primaryText, setPrimaryText] = useState("");
  const [headline, setHeadline] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("https://yourstore.com/deal");
  const [oneAdPerAdset, setOneAdPerAdset] = useState(true);

  // Naming preview
  const [namingRule, setNamingRule] = useState("{date}_{campaignObjective}_{creativeName}_{variant}");

  // AI Generator state
  const [generatingCopy, setGeneratingCopy] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setFetching(true);
        const [accRes, tmplRes, creRes, copyRes] = await Promise.all([
          fetch("/api/onboarding/accounts"), // list accounts
          fetch("/api/templates/launch"),    // list launch templates
          fetch("/api/creatives/list"),       // list staged creatives
          fetch("/api/templates/copy")       // list copy templates
        ]);

        if (accRes.ok) {
          const d = await accRes.json();
          setAccounts(d.accounts || []);
          if (d.accounts && d.accounts.length > 0) {
            setSelectedAccount(d.accounts[0].id);
          }
        }
        if (tmplRes.ok) {
          const d = await tmplRes.json();
          setTemplates(d.templates || []);
          if (d.templates && d.templates.length > 0) {
            applyTemplate(d.templates[0]);
          }
        }
        if (creRes.ok) {
          const d = await creRes.json();
          setCreatives(d.assets || []);
        }
        if (copyRes.ok) {
          const d = await copyRes.json();
          setCopyTemplates(d.templates || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setFetching(false);
      }
    };
    loadData();
  }, []);

  const applyTemplate = (tmpl: LaunchTemplate) => {
    setSelectedTemplate(tmpl.id);
    setObjective(tmpl.defaultObjective);
    setBudgetType(tmpl.defaultBudgetType);
    setBudgetAmount(tmpl.defaultBudgetAmount);
    setCta(tmpl.defaultCta);
  };

  const handleTemplateChange = (id: string) => {
    const tmpl = templates.find((t) => t.id === id);
    if (tmpl) applyTemplate(tmpl);
  };

  const toggleCreative = (id: string) => {
    if (selectedCreatives.includes(id)) {
      setSelectedCreatives(selectedCreatives.filter((c) => c !== id));
    } else {
      setSelectedCreatives([...selectedCreatives, id]);
    }
  };

  const handleCopyTemplateChange = (id: string) => {
    setSelectedCopyTemplate(id);
    const tmpl = copyTemplates.find((t) => t.id === id);
    if (tmpl) {
      setPrimaryText(tmpl.primaryTextVariants[0] || "");
      setHeadline(tmpl.headlineVariants[0] || "");
      setCta(tmpl.callToAction);
    }
  };

  const handleGenerateCopy = async () => {
    setGeneratingCopy(true);
    // Simulate AI LLM latency
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setPrimaryText("🔥 Deal Alert! Get our highest-rated product today. Automate your campaigns and save hours in manual Ads Manager setup. Click to shop now.");
    setHeadline("10x Faster Meta Launching");
    setGeneratingCopy(false);
  };

  const handleLaunch = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    if (selectedCreatives.length === 0) {
      setErrorMsg("Please select at least one creative asset.");
      return;
    }
    if (!primaryText || !headline) {
      setErrorMsg("Please enter primary text and headline variants.");
      return;
    }
    if (!destinationUrl) {
      setErrorMsg("Destination URL is required.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/launch/quick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adAccountId: selectedAccount,
          objective,
          budgetType,
          budgetAmount: Number(budgetAmount),
          cta,
          creatives: selectedCreatives,
          primaryText,
          headline,
          destinationUrl,
          oneAdPerAdset,
          namingRule
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Failed to initiate launch job");
      }

      setSuccessMsg("Launch job successfully queued in background.");
      // Redirect to main dashboard after success
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Get resolved name preview based on first creative
  const previewCreative = creatives.find((c) => selectedCreatives.includes(c.id)) || creatives[0];
  const resolvedCampaignName = resolveNamingPattern(namingRule, {
    campaignObjective: objective,
    creativeName: previewCreative ? previewCreative.s3Key.split(".")[0] : "creative_file",
    variant: "V1"
  });

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 font-sans text-zinc-300">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Quick Launch</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Deploy bulk ads into Meta in just 2 clicks using saved settings templates.
        </p>
      </div>

      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5">
          <CheckCircle size={16} className="shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Columns: Form Fields */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Step 1: Base Configuration */}
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span className="h-5 w-5 bg-primary/20 text-primary rounded-md flex items-center justify-center text-xs font-extrabold">1</span>
              Campaign Parameters & Template
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Settings Template
                </label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Choose a Settings Template...</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Campaign Objective
                </label>
                <select
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                >
                  <option value="OUTCOME_SALES">Sales / Conversions</option>
                  <option value="OUTCOME_LEADS">Lead Generation</option>
                  <option value="OUTCOME_TRAFFIC">Traffic</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Daily Budget (USD)
                </label>
                <input
                  type="number"
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Destination URL
                </label>
                <input
                  type="url"
                  placeholder="https://yourbrand.com/promo"
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Select Creatives */}
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span className="h-5 w-5 bg-primary/20 text-primary rounded-md flex items-center justify-center text-xs font-extrabold">2</span>
              Select Staged Creatives
            </h2>

            {creatives.length === 0 ? (
              <div className="p-8 border border-dashed border-border rounded-xl text-center text-muted-foreground">
                <p className="text-xs">No creative assets available in library.</p>
                <button
                  onClick={() => router.push("/dashboard/creatives")}
                  className="mt-3 text-xs text-primary hover:underline font-semibold"
                >
                  Go to Creative Staging
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-48 overflow-y-auto pr-1">
                {creatives.map((c) => {
                  const isSelected = selectedCreatives.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      onClick={() => toggleCreative(c.id)}
                      className={`relative aspect-square rounded-xl border overflow-hidden cursor-pointer transition-all ${
                        isSelected 
                          ? "border-primary ring-2 ring-primary/30" 
                          : "border-border hover:border-zinc-500"
                      }`}
                    >
                      {c.fileType === "image" ? (
                        <img src={c.fileUrl} alt={c.s3Key} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full bg-black flex items-center justify-center text-xs text-zinc-500">
                          Video
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1 truncate text-[10px] text-zinc-300">
                        {c.s3Key}
                      </div>
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 h-4.5 w-4.5 rounded-full bg-primary flex items-center justify-center text-white border border-black shadow">
                          ✓
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Copy Generator & Picker */}
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span className="h-5 w-5 bg-primary/20 text-primary rounded-md flex items-center justify-center text-xs font-extrabold">3</span>
                Ad Copy & Headlines
              </h2>
              <button
                onClick={handleGenerateCopy}
                disabled={generatingCopy}
                className="flex items-center gap-1 px-3 py-1 bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
              >
                {generatingCopy ? <Loader2 className="animate-spin" size={12} /> : <Sparkles size={12} />}
                Auto-Generate Copy
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Copy Templates
                </label>
                <select
                  value={selectedCopyTemplate}
                  onChange={(e) => handleCopyTemplateChange(e.target.value)}
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                >
                  <option value="">Select a Saved Copy Template...</option>
                  {copyTemplates.map((ct) => (
                    <option key={ct.id} value={ct.id}>{ct.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Primary Text (Body Copy)
                </label>
                <textarea
                  rows={4}
                  value={primaryText}
                  onChange={(e) => setPrimaryText(e.target.value)}
                  placeholder="Enter main text copy..."
                  className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Headline
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Enter headline..."
                    className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Call To Action Button
                  </label>
                  <select
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                    className="w-full bg-zinc-950 border border-border rounded-xl py-2 px-3 text-sm text-white focus:outline-none"
                  >
                    <option value="SHOP_NOW">Shop Now</option>
                    <option value="LEARN_MORE">Learn More</option>
                    <option value="SIGN_UP">Sign Up</option>
                    <option value="BOOK_NOW">Book Now</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Execution Settings & Naming Preview */}
        <div className="space-y-6">
          {/* Naming Review */}
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              Naming Rules Review
            </h2>
            
            <div className="space-y-3.5 bg-zinc-950/60 p-4 rounded-xl border border-border">
              <div>
                <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Resolved Campaign Name</p>
                <p className="text-xs text-white font-mono break-all mt-1">{resolvedCampaignName || "..."}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Resolved AdSet Name</p>
                <p className="text-xs text-white font-mono break-all mt-1">{resolvedCampaignName ? `${resolvedCampaignName}_AdSet_1` : "..."}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Resolved Ad Name</p>
                <p className="text-xs text-white font-mono break-all mt-1">{resolvedCampaignName ? `${resolvedCampaignName}_Ad_1` : "..."}</p>
              </div>
            </div>
          </div>

          {/* Launch Control Panel */}
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              Launch Options
            </h2>

            <div className="space-y-4">
              {/* One ad per adset toggle */}
              <div className="flex items-center justify-between p-3 bg-zinc-950/40 border border-border rounded-xl">
                <div>
                  <h3 className="text-xs font-bold text-white">One Ad Per Adset</h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Creates a distinct AdSet matching each selected creative.</p>
                </div>
                <input
                  type="checkbox"
                  checked={oneAdPerAdset}
                  onChange={() => setOneAdPerAdset(!oneAdPerAdset)}
                  className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-5 w-5"
                />
              </div>

              <div className="bg-zinc-950/60 p-3.5 rounded-xl border border-border text-center text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Creatives Selected:</span>
                  <span className="text-white font-semibold">{selectedCreatives.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Ads Created:</span>
                  <span className="text-white font-semibold">{selectedCreatives.length}</span>
                </div>
              </div>

              <button
                onClick={handleLaunch}
                disabled={loading}
                className="w-full py-3 bg-primary hover:bg-primary/95 text-white font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/25 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    Deploying to Meta...
                  </>
                ) : (
                  <>
                    <Rocket size={16} />
                    Launch Campaign Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
