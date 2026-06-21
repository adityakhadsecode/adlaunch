"use client";

import { useState, useEffect } from "react";
import {
  Upload,
  FolderOpen,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Settings,
  HelpCircle,
  Eye
} from "lucide-react";

interface Asset {
  id: string;
  s3Key: string;
  fileUrl: string;
  fileType: string;
  dimensions: string;
  aspectRatio: string;
  detectedPlacementGroup: string;
  uploadStatus: string;
}

export default function CreativesPage() {
  const [uploading, setUploading] = useState(false);
  const [syncingDrive, setSyncingDrive] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Load existing assets from backend
  const fetchAssets = async () => {
    try {
      const res = await fetch("/api/creatives/list");
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const formData = new FormData();
    for (let i = 0; i < e.target.files.length; i++) {
      formData.append("files", e.target.files[i]);
    }

    try {
      const res = await fetch("/api/creatives/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Failed to upload files");
      }

      setSuccessMsg(`Successfully uploaded ${e.target.files.length} creative asset(s).`);
      fetchAssets();
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred during upload");
    } finally {
      setUploading(false);
    }
  };

  const handleDriveSync = async () => {
    setSyncingDrive(true);
    setErrorMsg("");
    setSuccessMsg("");
    
    // Simulate Drive download queue
    await new Promise((resolve) => setTimeout(resolve, 3000));
    
    try {
      // Mock assets creation
      const mockFiles = [
        { name: "black_friday_square_1.png", w: 1080, h: 1080, type: "image" },
        { name: "black_friday_stories_1.mp4", w: 1080, h: 1920, type: "video" },
        { name: "black_friday_landscape_1.png", w: 1200, h: 628, type: "image" },
      ];

      const res = await fetch("/api/creatives/mock-drive-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: mockFiles }),
      });

      if (!res.ok) throw new Error("Sync failed");

      setSuccessMsg("Synced 3 assets from Google Drive folder successfully.");
      fetchAssets();
    } catch (err) {
      setErrorMsg("Failed to sync from Google Drive.");
    } finally {
      setSyncingDrive(false);
    }
  };

  const updatePlacementMapping = async (assetId: string, newGroup: string) => {
    try {
      setAssets(assets.map(a => a.id === assetId ? { ...a, detectedPlacementGroup: newGroup } : a));
      
      await fetch(`/api/creatives/${assetId}/update-placement`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placementGroup: newGroup }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Creative Staging</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Stage, inspect, and map creatives to specific Facebook placement groups before bulk launching.
        </p>
      </div>

      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5">
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-xl flex items-start gap-2.5">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Grid: Uploader & Drive Picker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Local Drag & Drop */}
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden border border-border flex flex-col justify-between min-h-48">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Upload size={16} className="text-primary" /> Drag & Drop Upload
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Select files (PNG, JPG, MP4) from your desktop staging folders.
            </p>
          </div>
          <div className="mt-4 border-2 border-dashed border-border hover:border-primary/50 transition-all rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer relative bg-zinc-950/20">
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            {uploading ? (
              <Loader2 className="animate-spin text-primary mb-2" size={24} />
            ) : (
              <Upload className="text-muted-foreground mb-2" size={24} />
            )}
            <p className="text-xs font-semibold text-white">Click or drag files here to upload</p>
            <p className="text-[10px] text-muted-foreground mt-1">Supports PNG, JPG, MP4 up to 50MB</p>
          </div>
        </div>

        {/* Google Drive Folder Sync */}
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden border border-border flex flex-col justify-between min-h-48">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FolderOpen size={16} className="text-primary" /> Google Drive Staging
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Sync complete creative asset folders from Google Drive.
            </p>
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex gap-2">
              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="flex-1 bg-zinc-950 border border-border rounded-xl py-2 px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="">Select Drive Campaign Folder...</option>
                <option value="bf2026_creatives">/Drive/Marketing/BF_2026_Creatives</option>
                <option value="leadgen_v3">/Drive/Marketing/LeadGen_v3</option>
              </select>
              <button
                onClick={handleDriveSync}
                disabled={syncingDrive || !selectedFolder}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 disabled:opacity-50"
              >
                {syncingDrive ? <Loader2 className="animate-spin" size={14} /> : <FolderOpen size={14} />}
                Sync Folder
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Note: Drive folders should have sub-folders named by aspect ratio (e.g. 1-1, 9-16) for automatic placement mapping.
            </p>
          </div>
        </div>
      </div>

      {/* Placement Mapping Table Matrix */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Staged Asset & Placement Matrix</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Confirm or override where creatives will be mapped on campaign submission.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase font-bold">
                <th className="py-3 px-4">Preview</th>
                <th className="py-3 px-4">Filename</th>
                <th className="py-3 px-4">Specs</th>
                <th className="py-3 px-4">Mapped Placement Group</th>
                <th className="py-3 px-4 text-center">Feeds</th>
                <th className="py-3 px-4 text-center">Stories</th>
                <th className="py-3 px-4 text-center">In-Stream</th>
                <th className="py-3 px-4 text-center">Right Col</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs text-zinc-300">
              {assets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    No staged assets found. Upload files or sync from Google Drive.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4">
                      {asset.fileType === "image" ? (
                        <img
                          src={asset.fileUrl}
                          alt={asset.s3Key}
                          className="h-10 w-10 object-cover rounded-md border border-border bg-black"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-md border border-border bg-black flex items-center justify-center text-muted-foreground">
                          <ImageIcon size={16} />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium text-white truncate max-w-xs" title={asset.s3Key}>
                      {asset.s3Key}
                    </td>
                    <td className="py-3 px-4 text-zinc-400">
                      <div>Ratio: <span className="font-semibold text-white">{asset.aspectRatio}</span></div>
                      <div className="mt-0.5">Size: {asset.dimensions}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={asset.detectedPlacementGroup || "feed"}
                        onChange={(e) => updatePlacementMapping(asset.id, e.target.value)}
                        className="bg-zinc-900 border border-border text-white text-xs rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="feed">Feeds & Streams</option>
                        <option value="stories">Stories & Reels</option>
                        <option value="instream">In-Stream Videos</option>
                        <option value="right_column">Right Column</option>
                      </select>
                    </td>
                    {/* Checkbox matrix mapped directly to value */}
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={asset.detectedPlacementGroup === "feed"}
                        onChange={() => updatePlacementMapping(asset.id, "feed")}
                        className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-4 w-4"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={asset.detectedPlacementGroup === "stories"}
                        onChange={() => updatePlacementMapping(asset.id, "stories")}
                        className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-4 w-4"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={asset.detectedPlacementGroup === "instream"}
                        onChange={() => updatePlacementMapping(asset.id, "instream")}
                        className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-4 w-4"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={asset.detectedPlacementGroup === "right_column"}
                        onChange={() => updatePlacementMapping(asset.id, "right_column")}
                        className="rounded border-zinc-700 bg-transparent text-primary focus:ring-primary cursor-pointer h-4 w-4"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
