import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...authConfig.providers,
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        
        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ],
  events: {
    // Save OAuth access tokens to MetaConnection or GoogleDriveConnection under the user's team
    async linkAccount({ account, user }) {
      if (!user.id) return;

      // Find user's active team/workspace (or first available team)
      let membership = await prisma.teamMember.findFirst({
        where: { userId: user.id },
        include: { team: true },
      });

      // If user doesn't have a team, create one for them
      if (!membership) {
        const newTeam = await prisma.team.create({
          data: {
            name: `${user.name || user.email?.split("@")[0]}'s Workspace`,
            members: {
              create: {
                userId: user.id,
                role: "ADMIN",
              },
            },
            subscription: {
              create: {
                resetsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
              },
            },
          },
        });
        membership = {
          id: "temp",
          teamId: newTeam.id,
          userId: user.id,
          role: "ADMIN",
          team: newTeam,
        } as any;
      }

      const teamId = membership!.teamId;

      if (account.provider === "facebook" && account.access_token) {
        await prisma.metaConnection.upsert({
          where: { teamId },
          update: {
            accessToken: account.access_token,
            expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
          },
          create: {
            teamId,
            accessToken: account.access_token,
            expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
            connectedAdAccounts: [],
            connectedPages: [],
            connectedPixels: [],
          },
        });
      } else if (account.provider === "google" && account.access_token) {
        await prisma.googleDriveConnection.upsert({
          where: { teamId },
          update: {
            accessToken: account.access_token,
            refreshToken: account.refresh_token || null,
            expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
          },
          create: {
            teamId,
            accessToken: account.access_token,
            refreshToken: account.refresh_token || null,
            expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
            connectedFolders: [],
          },
        });
      }
    },
  },
});
