import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/lib/permissions";

export const REMEMBER_ME_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 ngày
export const SHORT_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 8 giờ

export const authConfig: NextAuthConfig = {
  session: {
    strategy: "jwt",
    maxAge: REMEMBER_ME_MAX_AGE_SECONDS,
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as {
          id: string;
          name: string;
          email: string;
          role: UserRole;
          avatarUrl?: string | null;
          mustChangePassword?: boolean;
          rememberMe?: boolean;
        };
        token.id = u.id;
        token.name = u.name;
        token.email = u.email;
        token.role = u.role;
        token.avatarUrl = u.avatarUrl ?? null;
        token.mustChangePassword = Boolean(u.mustChangePassword);
        token.rememberMe = Boolean(u.rememberMe);
        const ttlMs =
          (u.rememberMe
            ? REMEMBER_ME_MAX_AGE_SECONDS
            : SHORT_SESSION_MAX_AGE_SECONDS) * 1000;
        token.customExp = Date.now() + ttlMs;
      }

      if (token.customExp && Date.now() > Number(token.customExp)) {
        return null;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token?.id) {
        const sessionUser = session.user as unknown as {
          id: string;
          name: string;
          email: string;
          role: UserRole;
          avatarUrl: string | null;
          mustChangePassword: boolean;
          rememberMe: boolean;
        };
        sessionUser.id = token.id as string;
        sessionUser.name = (token.name as string) || session.user.name || "";
        sessionUser.email = (token.email as string) || session.user.email || "";
        sessionUser.role = token.role as UserRole;
        sessionUser.avatarUrl = (token.avatarUrl as string | null) ?? null;
        sessionUser.mustChangePassword = Boolean(token.mustChangePassword);
        sessionUser.rememberMe = Boolean(token.rememberMe);
      }
      return session;
    },
  },
};
