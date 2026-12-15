import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";
import {
  canAccessAdminPath,
  getDefaultRouteForRole,
  type UserRole,
} from "@/lib/permissions";

const { auth } = NextAuth(authConfig);

interface SessionUser {
  id: string;
  role: UserRole;
  mustChangePassword?: boolean;
}

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const sessionUser = req.auth?.user as unknown as SessionUser | undefined;
  const isAuthenticated = Boolean(sessionUser?.id && sessionUser?.role);

  // Đã đăng nhập mà truy cập trang auth công khai -> redirect theo vai trò
  if (
    pathname === "/login" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password"
  ) {
    if (isAuthenticated && sessionUser) {
      const target = sessionUser.mustChangePassword
        ? "/admin/change-password"
        : getDefaultRouteForRole(sessionUser.role);
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  // Bảo vệ toàn bộ khu vực /admin/*
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isAuthenticated || !sessionUser) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    // Bắt buộc đổi mật khẩu lần đầu trước khi sử dụng hệ thống
    if (
      sessionUser.mustChangePassword &&
      pathname !== "/admin/change-password"
    ) {
      return NextResponse.redirect(new URL("/admin/change-password", req.url));
    }

    // Kiểm tra quyền truy cập route theo ma trận phân quyền tập trung
    if (!canAccessAdminPath(sessionUser, pathname)) {
      const forbiddenUrl = new URL("/admin/forbidden", req.url);
      forbiddenUrl.searchParams.set("from", pathname);
      return NextResponse.rewrite(forbiddenUrl, { status: 403 });
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/admin/:path*",
    "/login",
    "/forgot-password",
    "/reset-password",
  ],
};
