import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = session.user.id;

  // Fetch user membership and teams
  let memberships = await prisma.teamMember.findMany({
    where: { userId },
    include: {
      team: {
        include: {
          metaConnection: true,
          subscription: true,
        },
      },
    },
  });

  // If no membership, create a default workspace
  if (memberships.length === 0 && userId) {
    const defaultTeamName = `${session.user.name || session.user.email?.split("@")[0]}'s Workspace`;
    
    await prisma.team.create({
      data: {
        name: defaultTeamName,
        members: {
          create: {
            userId: userId,
            role: "ADMIN",
          },
        },
        subscription: {
          create: {
            resetsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        },
      },
    });
    
    // Re-fetch memberships
    memberships = await prisma.teamMember.findMany({
      where: { userId },
      include: {
        team: {
          include: {
            metaConnection: true,
            subscription: true,
          },
        },
      },
    });
  }

  if (memberships.length === 0) {
    redirect("/login");
  }

  const activeMembership = memberships[0];
  const activeTeam = activeMembership.team;
  const teams = memberships.map((m) => ({ id: m.team.id, name: m.team.name }));

  // Fetch connected ad accounts
  const adAccounts = await prisma.adAccount.findMany({
    where: { teamId: activeTeam.id },
  });

  const connectionStatus = activeTeam.metaConnection
    ? activeTeam.metaConnection.expiresAt && activeTeam.metaConnection.expiresAt < new Date()
      ? "expired"
      : "connected"
    : "disconnected";

  const quotaUsed = activeTeam.subscription?.usageCounter || 0;
  const quotaLimit = activeTeam.subscription?.monthlyQuota || 100;

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar
        user={{ name: session.user.name, email: session.user.email }}
        activeTeam={{ id: activeTeam.id, name: activeTeam.name }}
        teams={teams}
      />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar
          adAccounts={adAccounts.map((a) => ({ id: a.id, name: a.name }))}
          metaConnectionStatus={connectionStatus}
          quotaUsed={quotaUsed}
          quotaLimit={quotaLimit}
        />
        <main className="flex-1 overflow-y-auto p-6 bg-zinc-950/40">
          {children}
        </main>
      </div>
    </div>
  );
}
