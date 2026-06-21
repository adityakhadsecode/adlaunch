import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import {
  Rocket,
  Plus,
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle
} from "lucide-react";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const membership = await prisma.teamMember.findFirst({
    where: { userId },
    include: { team: true },
  });

  const team = membership?.team;
  if (!team) return null;

  // Gather stats
  const [
    metaConn,
    driveConn,
    activeAccountsCount,
    totalLaunchJobs,
    recentJobs,
    creativeCount
  ] = await Promise.all([
    prisma.metaConnection.findUnique({ where: { teamId: team.id } }),
    prisma.googleDriveConnection.findUnique({ where: { teamId: team.id } }),
    prisma.adAccount.count({ where: { teamId: team.id } }),
    prisma.launchJob.count({ where: { teamId: team.id } }),
    prisma.launchJob.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.creativeAsset.count({ where: { teamId: team.id } }),
  ]);

  // Calculate estimated time saved
  // Assumes average manual launch is 3 minutes per ad, vs 5 seconds on AdLaunch
  const successfulAdsCount = recentJobs.reduce((acc, job) => acc + job.adsLaunched, 0);
  const timeSavedMinutes = successfulAdsCount * 3;

  const stats = [
    { name: "Active Accounts", value: activeAccountsCount, label: "Connected accounts" },
    { name: "Creative Staging", value: creativeCount, label: "Assets staged" },
    { name: "Launch Jobs", value: totalLaunchJobs, label: "Total jobs executed" },
    { name: "Ads Launched", value: successfulAdsCount, label: "Total successfully launched" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Welcome Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 glass-panel rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl -z-10" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {session?.user?.name || "User"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Monitor, stage, and push your performance ads to Meta in bulk.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/dashboard/quick-launch"
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-primary/25"
          >
            <Rocket size={16} />
            Quick Launch
          </Link>
          <Link
            href="/dashboard/sheets"
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-border text-white rounded-xl text-sm font-semibold transition-all"
          >
            <Plus size={16} />
            Bulk Sheets
          </Link>
        </div>
      </div>

      {/* Grid: Onboarding Checklist & Time Saved */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Onboarding Wizard Card */}
        <div className="glass-panel p-5 rounded-2xl lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp size={18} className="text-primary" /> Setup Checklist
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`p-4 rounded-xl border flex items-start gap-3 ${
              metaConn ? "border-green-500/20 bg-green-500/5" : "border-border bg-white/5"
            }`}>
              {metaConn ? (
                <ShieldCheck className="text-green-400 mt-0.5 shrink-0" size={18} />
              ) : (
                <ShieldAlert className="text-amber-500 mt-0.5 shrink-0" size={18} />
              )}
              <div>
                <h3 className="text-sm font-bold text-white">Meta Business OAuth</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {metaConn ? "Meta Business account successfully connected." : "Connect to fetch ad accounts, pixels, and pages."}
                </p>
                {!metaConn && (
                  <Link href="/dashboard/settings?tab=connections" className="text-xs text-primary hover:underline mt-2 inline-block font-medium">
                    Connect Meta
                  </Link>
                )}
              </div>
            </div>

            <div className={`p-4 rounded-xl border flex items-start gap-3 ${
              driveConn ? "border-green-500/20 bg-green-500/5" : "border-border bg-white/5"
            }`}>
              {driveConn ? (
                <ShieldCheck className="text-green-400 mt-0.5 shrink-0" size={18} />
              ) : (
                <ShieldAlert className="text-zinc-500 mt-0.5 shrink-0" size={18} />
              )}
              <div>
                <h3 className="text-sm font-bold text-white">Google Drive OAuth</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {driveConn ? "Google Drive connection is active." : "Link Google Drive to import bulk creative assets directly."}
                </p>
                {!driveConn && (
                  <Link href="/dashboard/settings?tab=connections" className="text-xs text-primary hover:underline mt-2 inline-block font-medium">
                    Link Google Drive
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Time Saved Card */}
        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Clock size={18} className="text-primary" /> Time Saved
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Estimated hours saved using bulk launching vs. manual Ads Manager.
            </p>
          </div>
          <div className="py-4">
            <p className="text-4xl font-extrabold text-white tracking-tight">
              {timeSavedMinutes > 60 ? `${(timeSavedMinutes / 60).toFixed(1)}h` : `${timeSavedMinutes}m`}
            </p>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              Based on {successfulAdsCount} successfully launched ads.
            </p>
          </div>
          <Link href="/dashboard/quick-launch" className="text-xs text-primary hover:underline font-semibold flex items-center gap-1">
            Launch more ads <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      {/* Grid: Stats & Recent Jobs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.name} className="glass-panel p-5 rounded-2xl space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{stat.name}</p>
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Recent Launch Jobs */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Recent Launch History</h2>
          <Link href="/dashboard/history" className="text-xs text-primary hover:underline font-semibold flex items-center gap-1">
            View all history <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase font-bold">
                <th className="py-3 px-4">Job ID</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Ads Created</th>
                <th className="py-3 px-4">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm text-zinc-300">
              {recentJobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    No launch jobs found. Get started by launching your first ad!
                  </td>
                </tr>
              ) : (
                recentJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-white">
                      {job.id.substring(0, 8)}...
                    </td>
                    <td className="py-3.5 px-4 capitalize">{job.mode}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        job.status === "COMPLETED"
                          ? "bg-green-500/10 text-green-400"
                          : job.status === "FAILED"
                          ? "bg-red-500/10 text-red-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}>
                        {job.status === "COMPLETED" ? (
                          <CheckCircle size={12} />
                        ) : job.status === "FAILED" ? (
                          <AlertTriangle size={12} />
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                        )}
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {job.adsLaunched} / {job.totalAdsRequested}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-foreground">
                      {new Date(job.createdAt).toLocaleDateString()} {new Date(job.createdAt).toLocaleTimeString()}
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
