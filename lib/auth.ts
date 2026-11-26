import "server-only";
import { cache } from "react";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DEFAULT_FOLDERS } from "@/lib/config/folders";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  session: {
    strategy: "database",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user && user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      try {
        await prisma.folder.createMany({
          data: DEFAULT_FOLDERS.map((folder) => ({
            userId: user.id,
            name: folder.name,
            color: folder.color,
            icon: folder.icon,
            order: folder.order,
            isDefault: true,
          })),
          skipDuplicates: true,
        });
      } catch (error) {
        console.error("Failed to seed default folders for user:", error);
      }
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export interface AuthenticatedUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

export const getCurrentUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return null;
    }
    return {
      id: session.user.id,
      name: session.user.name ?? null,
      email: session.user.email ?? null,
      image: session.user.image ?? null,
    };
  }
);

export async function requireCurrentUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
