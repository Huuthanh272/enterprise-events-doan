import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  authConfig,
  REMEMBER_ME_MAX_AGE_SECONDS,
  SHORT_SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth.config";
import {
  can,
  type PermissionAction,
  type PermissionResource,
  type UserRole,
} from "@/lib/permissions";
import { logAudit } from "@/services/audit.service";

export type { UserRole };

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MINUTES = 15;
export const LOCKOUT_DURATION_MS = LOCKOUT_DURATION_MINUTES * 60 * 1000;

class AuthCredentialsError extends CredentialsSignin {
  code: string;
  constructor(code: string) {
    super();
    this.code = code;
  }
}

async function safeAudit(params: Parameters<typeof logAudit>[0]) {
  try {
    await logAudit(params);
  } catch (err) {
    console.warn("[AUDIT_WARN] Không thể ghi nhật ký:", err);
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Tài khoản doanh nghiệp",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mật khẩu", type: "password" },
        rememberMe: { label: "Ghi nhớ đăng nhập", type: "checkbox" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          throw new AuthCredentialsError("INVALID_CREDENTIALS");
        }

        const normalizedEmail = parsed.data.email.toLowerCase();
        const { password, rememberMe } = parsed.data;

        const rl = checkRateLimit(`login:${normalizedEmail}`, 15, 60_000);
        if (!rl.allowed) {
          await safeAudit({
            userId: null,
            action: "LOGIN_FAILED",
            entity: "Auth",
            entityId: normalizedEmail,
            meta: { email: normalizedEmail, reason: "RATE_LIMITED" },
          });
          throw new AuthCredentialsError("RATE_LIMITED");
        }

        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (!user) {
          await safeAudit({
            userId: null,
            action: "LOGIN_FAILED",
            entity: "Auth",
            entityId: normalizedEmail,
            meta: { email: normalizedEmail, reason: "USER_NOT_FOUND" },
          });
          throw new AuthCredentialsError("INVALID_CREDENTIALS");
        }

        if (!user.active) {
          await safeAudit({
            userId: user.id,
            action: "LOGIN_FAILED",
            entity: "Auth",
            entityId: user.id,
            meta: { email: user.email, reason: "ACCOUNT_DISABLED" },
          });
          throw new AuthCredentialsError("ACCOUNT_DISABLED");
        }

        const now = new Date();
        if (user.lockedUntil && user.lockedUntil > now) {
          const remainingMinutes = Math.max(
            1,
            Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60_000)
          );
          await safeAudit({
            userId: user.id,
            action: "LOGIN_FAILED",
            entity: "Auth",
            entityId: user.id,
            meta: {
              email: user.email,
              reason: "ACCOUNT_LOCKED",
              lockedUntil: user.lockedUntil.toISOString(),
            },
          });
          throw new AuthCredentialsError(`ACCOUNT_LOCKED:${remainingMinutes}`);
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          const baseAttempts =
            user.lockedUntil && user.lockedUntil <= now
              ? 0
              : user.failedLoginAttempts;
          const nextAttempts = baseAttempts + 1;
          const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
          const lockedUntil = shouldLock
            ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
            : null;

          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: nextAttempts,
              lockedUntil,
            },
          });

          await safeAudit({
            userId: user.id,
            action: "LOGIN_FAILED",
            entity: "Auth",
            entityId: user.id,
            meta: {
              email: user.email,
              reason: shouldLock
                ? "LOCKED_AFTER_MAX_ATTEMPTS"
                : "INVALID_PASSWORD",
              failedAttempts: nextAttempts,
              lockedUntil: lockedUntil?.toISOString() ?? null,
            },
          });

          if (shouldLock) {
            throw new AuthCredentialsError(
              `ACCOUNT_LOCKED:${LOCKOUT_DURATION_MINUTES}`
            );
          }

          const remaining = MAX_FAILED_LOGIN_ATTEMPTS - nextAttempts;
          throw new AuthCredentialsError(`INVALID_CREDENTIALS:${remaining}`);
        }

        if (user.failedLoginAttempts > 0 || user.lockedUntil) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: 0,
              lockedUntil: null,
            },
          });
        }

        await safeAudit({
          userId: user.id,
          action: "LOGIN_SUCCESS",
          entity: "Auth",
          entityId: user.id,
          meta: {
            email: user.email,
            role: user.role,
            rememberMe: Boolean(rememberMe),
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as UserRole,
          avatarUrl: user.avatarUrl,
          mustChangePassword: user.mustChangePassword,
          rememberMe: Boolean(rememberMe),
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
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

      if (trigger === "update" && token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: {
            name: true,
            email: true,
            role: true,
            avatarUrl: true,
            mustChangePassword: true,
            active: true,
          },
        });
        if (!dbUser || !dbUser.active) {
          return null;
        }
        token.name = dbUser.name;
        token.email = dbUser.email;
        token.role = dbUser.role as UserRole;
        token.avatarUrl = dbUser.avatarUrl;
        token.mustChangePassword = dbUser.mustChangePassword;
      }

      if (token.customExp && Date.now() > Number(token.customExp)) {
        return null;
      }

      return token;
    },
  },
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.id) {
        await safeAudit({
          userId: message.token.id as string,
          action: "LOGOUT",
          entity: "Auth",
          entityId: message.token.id as string,
          meta: { email: message.token.email ?? null },
        });
      }
    },
  },
});

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  mustChangePassword?: boolean;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  const u = session.user as unknown as AuthUser;
  if (!u.id || !u.role) return null;
  return u;
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Chưa đăng nhập", 401);
  }
  return user;
}

export function assertPermission(
  user: AuthUser | null | undefined,
  action: PermissionAction,
  resource?: PermissionResource,
  message = "Không có quyền thực hiện thao tác này"
): asserts user is AuthUser {
  if (!user) {
    throw new AuthError("Chưa đăng nhập", 401);
  }
  if (!can(user, action, resource)) {
    throw new AuthError(message, 403);
  }
}

export async function requirePermission(
  action: PermissionAction,
  resource?: PermissionResource,
  message?: string
): Promise<AuthUser> {
  const user = await requireAuth();
  assertPermission(user, action, resource, message);
  return user;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<AuthUser> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new AuthError("Không có quyền thực hiện thao tác này", 403);
  }
  return user;
}
