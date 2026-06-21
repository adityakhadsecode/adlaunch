"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  Plus,
  Trash2,
  Rocket,
  ClipboardPaste,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  HelpCircle,
  ArrowRight
} from "lucide-react";

interface CreativeAsset {
  id: string;
  s3Key: string;
  fileUrl: string;
  fileType: string;
}

interface SheetRow {
  id: string;
  creativeId: string;
  campaignName: string;
  adSetName: string;
  primaryText: string;
  headline: string;
  destinationUrl: string;
  cta: string;
  budgetOverride: number;
  errors: Record<string, string>;
  selected: boolean;
}

export default function SheetsPage() {
  const router = useRouter();
  const [creatives, setCreatives] = useState<CreativeAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Spreadsheet state
  const [rows, setRows] = useState<SheetRow[]>([
    {
      id: "row_1",
      creativeId: "",
      campaignName: "US_BF_Sales_2026",
      adSetName: "Square_Feed_AdSet",
      primaryText: "Supercharge your ad operations with AdLaunch.",
      headline: "Bulk Upload Campaigns",
      destinationUrl: "https://yourbrand.com/deals",
      cta: "SHOP_NOW",
      budgetOverride: 50,
      errors: {},
      selected: false,
    },
  ]);

  // Bulk Edit tool state
  const [bulkColumn, setBulkColumn] = useState("campaignName");
  const [bulkValue, setBulkValue] = useState("");
  const [pasteData, setPasteData] = useState("");
  const [pasteModalOpen, setPasteModalOpen] = useState(false);

  useEffect(() => {
    const loadCreatives = async () => {
      try {
        const res = await fetch("/api/creatives/list");
        if (res.ok) {
          const d = await res.json();
          setCreatives(d.assets || []);
          // Automatically set first creative if available for row_1
          if (d.assets && d.assets.length > 0) {
            setRows((prev) =>
              prev.map((r, i) => (i === 0 ? { ...r, creativeId: d.assets[0].id } : r))
            );
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setFetching(false);
      }
    };
    loadCreatives();
  }, []);

  const addRow = () => {
    const newId = `row_${Date.now()}`;
    const defaultCreative = creatives[0]?.id || "";
    setRows([
      ...rows,
      {
        id: newId,
        creativeId: defaultCreative,
        campaignName: "US_BF_Sales_2026",
        adSetName: "Square_Feed_AdSet",
        primaryText: "Supercharge your ad operations with AdLaunch.",
        headline: "Bulk Upload Campaigns",
        destinationUrl: "https://yourbrand.com/deals",
        cta: "SHOP_NOW",
        budgetOverride: 50,
        errors: {},
        selected: false,
      },
    ]);
  };

  const deleteRow = (id: string) => {
    if (rows.length === 1) return; // Keep at least one row
    setRows(rows.filter((r) => r.id !== id));
  };

  const updateCell = (id: string, field: keyof SheetRow, value: any) => {
    setRows(
      rows.map((row) => {
        if (row.id === id) {
          const updatedRow = { ...row, [field]: value };
          updatedRow.errors = validateRow(updatedRow);
          return updatedRow;
        }
        return row;
      })
    );
  };

  const validateRow = (row: SheetRow): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!row.creativeId) errors.creativeId = "Creative required";
    if (!row.campaignName.trim()) errors.campaignName = "Campaign name required";
    if (!row.adSetName.trim()) errors.adSetName = "AdSet name required";
    if (!row.primaryText.trim()) errors.primaryText = "Primary text required";
    if (!row.headline.trim()) errors.headline = "Headline required";
    if (row.headline.length > 255) errors.headline = "Must be under 255 chars";
    if (!row.destinationUrl.trim()) {
      errors.destinationUrl = "URL required";
    } else {
      try {
        new URL(row.destinationUrl);
      } catch (_) {
        errors.destinationUrl = "Invalid URL format";
      }
    }
    if (row.budgetOverride <= 0) errors.budgetOverride = "Must be > 0";
    return errors;
  };

  const toggleSelectRow = (id: string) => {
    setRows(rows.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));
  };

  const toggleSelectAll = () => {
    const allSelected = rows.every((r) => r.selected);
    setRows(rows.map((r) => ({ ...r, selected: !allSelected })));
  };

  // Bulk Edit Apply
  const applyBulkEdit = () => {
    if (!bulkValue.trim()) return;
    setRows(
      rows.map((r) => {
        if (r.selected) {
          const updatedRow = { ...r, [bulkColumn]: bulkValue };
          updatedRow.errors = validateRow(updatedRow);
          return updatedRow;
        }
        return r;
      })
    );
    setBulkValue("");
  };

  // Clipboard Paste Parsing
  const handlePasteSubmit = () => {
    if (!pasteData.trim()) return;

    // Excel pastes cells separated by tabs (\t) and rows by newlines (\n)
    const lines = pasteData.trim().split("\n");
    const newRows: SheetRow[] = [];

    lines.forEach((line, idx) => {
      const cells = line.split("\t");
      if (cells.length < 5) return; // skip invalid lines

      const campaignName = cells[0] || "Campaign";
      const adSetName = cells[1] || "AdSet";
      const primaryText = cells[2] || "Primary text copy";
      const headline = cells[3] || "Headline";
      const destinationUrl = cells[4] || "https://yourstore.com/deal";
      const cta = cells[5] || "SHOP_NOW";
      const budgetOverride = Number(cells[6]) || 50;

      // Find matching creative ID by filename or fallback to first
      let creativeId = creatives[0]?.id || "";
      if (cells[7]) {
        const match = creatives.find((c) => c.s3Key.toLowerCase().includes(cells[7].toLowerCase()));
        if (match) creativeId = match.id;
      }

      const rowId = `row_paste_${Date.now()}_${idx}`;
      const row: SheetRow = {
        id: rowId,
        creativeId,
        campaignName,
        adSetName,
        primaryText,
        headline,
        destinationUrl,
        cta,
        budgetOverride,
        errors: {},
        selected: false,
      };

      row.errors = validateRow(row);
      newRows.push(row);
    });

    if (newRows.length > 0) {
      setRows(newRows);
      setSuccessMsg(`Imported ${newRows.length} rows from clipboard.`);
    } else {
      setErrorMsg("Failed to parse clipboard data. Verify layout.");
    }

    setPasteData("");
    setPasteModalOpen(false);
  };

  const handleLaunchAll = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    // Validate all rows
    const validatedRows = rows.map((r) => ({ ...r, errors: validateRow(r) }));
    setRows(validatedRows);

    const hasErrors = validatedRows.some((r) => Object.keys(r.errors).length > 0);
    if (hasErrors) {
      setErrorMsg("Please fix validation errors indicated on individual rows before launching.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/launch/sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: validatedRows }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Failed to launch sheet");
      }

      const d = await res.json();
      setSuccessMsg(`Successfully queued ${rows.length} ads for deployment. Job ID: ${d.jobId}`);
      setTimeout(() => {
        router.push("/dashboard");
      }, 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to launch spreadsheet ads");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const selectedCount = rows.filter((r) => r.selected).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans text-zinc-300 relative">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Sheets Launcher</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Power-user spreadsheet mode. Copy, paste, validation checks, and bulk edit hundred of ad rows.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPasteModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-zinc-900 border border-border hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition-all"
          >
            <ClipboardPaste size={14} className="text-primary" />
            Paste from Sheet
          </button>
          <button
            onClick={handleLaunchAll}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-semibold transition-all shadow-lg shadow-primary/25 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={14} /> : <Rocket size={14} />}
            Launch All ({rows.length} ads)
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5 animate-in fade-in duration-200">
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5 animate-in fade-in duration-200">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Bulk Action Bar */}
      <div className="glass-panel p-3.5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-border bg-zinc-900/40">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Bulk Edit Selected ({selectedCount})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bulkColumn}
            onChange={(e) => setBulkColumn(e.target.value)}
            className="bg-zinc-950 border border-border text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="campaignName">Campaign Name</option>
            <option value="adSetName">AdSet Name</option>
            <option value="primaryText">Primary Text</option>
            <option value="headline">Headline</option>
            <option value="destinationUrl">Destination URL</option>
            <option value="cta">CTA Button</option>
          </select>
          <input
            type="text"
            placeholder="Bulk value..."
            value={bulkValue}
            onChange={(e) => setBulkValue(e.target.value)}
            className="bg-zinc-950 border border-border text-xs rounded-lg px-3 py-1.5 text-white focus:outline-none focus:ring-1 focus:ring-primary w-48"
          />
          <button
            onClick={applyBulkEdit}
            disabled={selectedCount === 0}
            className="px-3.5 py-1.5 bg-primary hover:bg-primary/95 text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
          >
            Apply to Selection
          </button>
        </div>
      </div>

      {/* Spreadsheet Editor Grid */}
      <div className="glass-panel rounded-2xl border border-border overflow-hidden bg-zinc-950/20">
        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
            <thead>
              <tr className="border-b border-border text-[10px] text-muted-foreground uppercase font-bold bg-zinc-950/60 sticky top-0 z-10">
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && rows.every((r) => r.selected)}
                    onChange={toggleSelectAll}
                    className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                  />
                </th>
                <th className="py-2.5 px-3 w-40">Creative</th>
                <th className="py-2.5 px-3 w-48">Campaign Name</th>
                <th className="py-2.5 px-3 w-48">AdSet Name</th>
                <th className="py-2.5 px-3 w-64">Primary Text</th>
                <th className="py-2.5 px-3 w-48">Headline</th>
                <th className="py-2.5 px-3 w-56">Destination URL</th>
                <th className="py-2.5 px-3 w-36">CTA</th>
                <th className="py-2.5 px-3 w-24">Budget</th>
                <th className="py-2.5 px-3 w-28 text-center">Status</th>
                <th className="py-2.5 px-3 w-12 text-center">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs text-zinc-300">
              {rows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={`hover:bg-white/[0.02] transition-colors ${
                    row.selected ? "bg-primary/[0.02]" : ""
                  }`}
                >
                  {/* Select */}
                  <td className="py-2 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={() => toggleSelectRow(row.id)}
                      className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                    />
                  </td>

                  {/* Creative Selection dropdown */}
                  <td className="py-2 px-2">
                    <select
                      value={row.creativeId}
                      onChange={(e) => updateCell(row.id, "creativeId", e.target.value)}
                      className={`w-full bg-zinc-900 border text-xs rounded-lg p-1 text-white focus:outline-none focus:ring-1 focus:ring-primary ${
                        row.errors.creativeId ? "border-red-500" : "border-border"
                      }`}
                    >
                      <option value="" disabled>Select creative...</option>
                      {creatives.map((c) => (
                        <option key={c.id} value={c.id}>{c.s3Key}</option>
                      ))}
                    </select>
                  </td>

                  {/* Campaign Name */}
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.campaignName}
                      onChange={(e) => updateCell(row.id, "campaignName", e.target.value)}
                      className={`w-full bg-transparent border-b border-dashed text-xs p-1 text-white focus:outline-none focus:border-primary focus:bg-white/5 transition-all ${
                        row.errors.campaignName ? "border-red-500 text-red-400" : "border-zinc-700"
                      }`}
                    />
                  </td>

                  {/* AdSet Name */}
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.adSetName}
                      onChange={(e) => updateCell(row.id, "adSetName", e.target.value)}
                      className={`w-full bg-transparent border-b border-dashed text-xs p-1 text-white focus:outline-none focus:border-primary focus:bg-white/5 transition-all ${
                        row.errors.adSetName ? "border-red-500 text-red-400" : "border-zinc-700"
                      }`}
                    />
                  </td>

                  {/* Primary Text */}
                  <td className="py-2 px-2">
                    <textarea
                      rows={1}
                      value={row.primaryText}
                      onChange={(e) => updateCell(row.id, "primaryText", e.target.value)}
                      className={`w-full bg-transparent border-b border-dashed text-xs p-1 text-white focus:outline-none focus:border-primary focus:bg-white/5 resize-none overflow-hidden transition-all ${
                        row.errors.primaryText ? "border-red-500 text-red-400" : "border-zinc-700"
                      }`}
                    />
                  </td>

                  {/* Headline */}
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.headline}
                      onChange={(e) => updateCell(row.id, "headline", e.target.value)}
                      className={`w-full bg-transparent border-b border-dashed text-xs p-1 text-white focus:outline-none focus:border-primary focus:bg-white/5 transition-all ${
                        row.errors.headline ? "border-red-500 text-red-400" : "border-zinc-700"
                      }`}
                    />
                  </td>

                  {/* Destination URL */}
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.destinationUrl}
                      onChange={(e) => updateCell(row.id, "destinationUrl", e.target.value)}
                      className={`w-full bg-transparent border-b border-dashed text-xs p-1 text-white focus:outline-none focus:border-primary focus:bg-white/5 transition-all ${
                        row.errors.destinationUrl ? "border-red-500 text-red-400" : "border-zinc-700"
                      }`}
                    />
                  </td>

                  {/* CTA */}
                  <td className="py-2 px-2">
                    <select
                      value={row.cta}
                      onChange={(e) => updateCell(row.id, "cta", e.target.value)}
                      className="w-full bg-zinc-900 border border-border text-xs rounded-lg p-1 text-white focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="SHOP_NOW">SHOP_NOW</option>
                      <option value="LEARN_MORE">LEARN_MORE</option>
                      <option value="SIGN_UP">SIGN_UP</option>
                    </select>
                  </td>

                  {/* Budget Override */}
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      value={row.budgetOverride}
                      onChange={(e) => updateCell(row.id, "budgetOverride", Number(e.target.value))}
                      className={`w-full bg-transparent border-b border-dashed text-xs p-1 text-white focus:outline-none focus:border-primary focus:bg-white/5 text-right ${
                        row.errors.budgetOverride ? "border-red-500 text-red-400" : "border-zinc-700"
                      }`}
                    />
                  </td>

                  {/* Status indicator */}
                  <td className="py-2 px-3 text-center">
                    {Object.keys(row.errors).length > 0 ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-500/10 text-red-400 rounded-full font-semibold"
                        title={Object.values(row.errors).join(", ")}
                      >
                        <AlertCircle size={10} />
                        {Object.keys(row.errors).length} Errors
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-500/10 text-green-400 rounded-full font-semibold">
                        <CheckCircle2 size={10} />
                        Valid
                      </span>
                    )}
                  </td>

                  {/* Delete Button */}
                  <td className="py-2 px-3 text-center">
                    <button
                      onClick={() => deleteRow(row.id)}
                      disabled={rows.length === 1}
                      className="text-muted-foreground hover:text-red-400 disabled:opacity-30 p-1 rounded hover:bg-white/5 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Row Button footer */}
        <div className="p-3 border-t border-border bg-zinc-950/60 flex items-center justify-between">
          <button
            onClick={addRow}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-border hover:bg-zinc-800 text-white rounded-lg text-xs font-semibold transition-all"
          >
            <Plus size={12} />
            Add Row
          </button>
          <span className="text-xs text-muted-foreground">Total Rows: {rows.length}</span>
        </div>
      </div>

      {/* CLIPBOARD PASTE MODAL */}
      {pasteModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-border w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ClipboardPaste size={18} className="text-primary" />
                Paste Spreadsheet Data
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Copy columns from Google Sheets / Excel and paste below. Make sure columns match:
              </p>
              <div className="bg-zinc-950/60 border border-border p-2 rounded-lg text-[9px] font-mono text-zinc-400 mt-2 truncate">
                Campaign | AdSet | PrimaryText | Headline | DestinationURL | [CTA] | [Budget] | [CreativeFileKeyword]
              </div>
            </div>

            <textarea
              rows={8}
              value={pasteData}
              onChange={(e) => setPasteData(e.target.value)}
              placeholder="Paste cells here..."
              className="w-full bg-zinc-950 border border-border rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
            />

            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => { setPasteModalOpen(false); setPasteData(""); }}
                className="px-4 py-2 border border-border hover:bg-white/5 text-zinc-300 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handlePasteSubmit}
                disabled={!pasteData.trim()}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl font-semibold transition-all shadow-lg shadow-primary/25 disabled:opacity-50"
              >
                Import Data
                <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
