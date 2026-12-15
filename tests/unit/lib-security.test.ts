import { describe, it, expect, beforeEach } from "vitest";
import {
  strongPasswordSchema,
  registerEventSchema,
  createEventSchema,
} from "@/lib/validators";
import {
  can,
  canAccessAdminPath,
  getDefaultRouteForRole,
  getNavItemsForRole,
} from "@/lib/permissions";
import {
  checkRateLimit,
  checkRateLimitAsync,
  resetRateLimitStore,
} from "@/lib/rate-limit";
import {
  generateQrToken,
  signQrPayload,
  verifyQrPayload,
} from "@/lib/qr";
import {
  escapeHtml,
  buildRegistrationConfirmedEmail,
  buildWaitlistEmail,
  buildStaffAssignedEmail,
  buildStaffUnassignedEmail,
} from "@/lib/email-templates";
import { assertStrongProductionSecret } from "@/lib/env";

describe("Unit Tests — Bảo mật, Phân quyền, QR HMAC, Rate Limit & Validators", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("1. Chính sách mật khẩu mạnh (Zod)", () => {
    expect(strongPasswordSchema.safeParse("Admin@123").success).toBe(true);
    expect(strongPasswordSchema.safeParse("weak").success).toBe(false);
    expect(strongPasswordSchema.safeParse("alllowercase1!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("ALLUPPERCASE1!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoNumber@abc").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoSpecial123").success).toBe(false);
  });

  it("2. Validate sự kiện & đăng ký (Zod)", () => {
    const validReg = registerEventSchema.safeParse({
      ticketTypeId: "tt-1",
      fullName: "Nguyễn Văn A",
      email: "a@company.vn",
      phone: "0901234567",
      company: "ABC Corp",
      consentAccepted: true,
    });
    expect(validReg.success).toBe(true);

    const invalidDates = createEventSchema.safeParse({
      title: "Hội nghị Test",
      description: "Mô tả hợp lệ dài hơn 10 ký tự",
      startAt: "2026-12-10T10:00:00.000Z",
      endAt: "2026-12-10T09:00:00.000Z",
      registrationDeadline: "2026-12-09T10:00:00.000Z",
      venueId: "v-1",
      capacity: 100,
      ticketTypes: [{ name: "Standard", quota: 100 }],
    });
    expect(invalidDates.success).toBe(false);
  });

  it("3. Ma trận phân quyền RBAC (src/lib/permissions.ts)", () => {
    const admin = { id: "u-admin", role: "ADMIN" as const };
    const org = { id: "u-org", role: "ORGANIZER" as const };
    const staff = { id: "u-staff", role: "STAFF" as const };

    expect(can(admin, "user:manage")).toBe(true);
    expect(can(org, "user:manage")).toBe(false);
    expect(can(staff, "user:manage")).toBe(false);

    expect(can(org, "event:update", { organizerId: "u-org" })).toBe(true);
    expect(can(org, "event:update", { organizerId: "other" })).toBe(false);

    expect(
      can(staff, "checkin:perform", { assignedStaffIds: ["u-staff"] })
    ).toBe(true);
    expect(
      can(staff, "checkin:perform", { assignedStaffIds: ["other"] })
    ).toBe(false);

    expect(canAccessAdminPath(staff, "/admin/users")).toBe(false);
    expect(canAccessAdminPath(staff, "/admin/checkin")).toBe(true);
    expect(canAccessAdminPath(admin, "/admin/checkin")).toBe(false);
    expect(canAccessAdminPath(org, "/admin/checkin")).toBe(false);
    expect(getDefaultRouteForRole("STAFF")).toBe("/admin/checkin");
    expect(getNavItemsForRole("STAFF").some((i) => i.href === "/admin/users")).toBe(
      false
    );
    expect(getNavItemsForRole("STAFF").some((i) => i.href === "/admin/checkin")).toBe(
      true
    );
    expect(getNavItemsForRole("ADMIN").some((i) => i.href === "/admin/checkin")).toBe(
      false
    );
    expect(
      getNavItemsForRole("ORGANIZER").some((i) => i.href === "/admin/checkin")
    ).toBe(false);
  });

  it("4. Rate Limit in-memory & async fallback", async () => {
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("test:ip", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("test:ip", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const asyncRes = await checkRateLimitAsync("test:async", 2, 60_000);
    expect(asyncRes.allowed).toBe(true);
  });

  it("5. QR HMAC signing & chống giả mạo", () => {
    const code = generateQrToken();
    expect(code).toHaveLength(32);

    const signed = signQrPayload(code);
    expect(signed.startsWith("EE1.")).toBe(true);

    const ok = verifyQrPayload(signed);
    expect(ok.valid).toBe(true);
    expect(ok.code).toBe(code);
    expect(ok.signed).toBe(true);

    // Giả mạo chữ ký -> phải bị từ chối
    const tampered = `${signed.slice(0, -4)}ffff`;
    expect(verifyQrPayload(tampered).valid).toBe(false);
  });

  it("6. Escape HTML trong email chống XSS/HTML Injection", () => {
    const xss = `<script>alert("xss")</script>`;
    expect(escapeHtml(xss)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );

    const html = buildRegistrationConfirmedEmail({
      fullName: xss,
      eventTitle: "Hội nghị <b>2026</b>",
      eventId: "ev-1",
      ticketName: "VIP",
      startAtText: "20/11/2026",
      venueName: "GEM Center",
      code: "abc123456789",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");

    const wlHtml = buildWaitlistEmail({
      fullName: "Khách Waitlist",
      eventTitle: "Summit",
      code: "wl-123",
      waitlistPosition: 3,
    });
    expect(wlHtml).toContain("#3");

    const staffHtml = buildStaffAssignedEmail({
      staffName: "Trần Thị Lan",
      eventTitle: "Summit 2026",
      eventId: "ev-1",
      startAtText: "20/11/2026 08:00",
      endAtText: "20/11/2026 17:00",
      venueName: "GEM Center",
      venueAddress: "8 Nguyễn Bỉnh Khiêm",
      assignedByName: "Admin",
      note: `<img src=x onerror=alert(1)>`,
    });
    expect(staffHtml).toContain("/admin/checkin");
    expect(staffHtml).not.toContain("<img src=x");
    expect(staffHtml).toContain("&lt;img src=x");

    const unassignHtml = buildStaffUnassignedEmail({
      staffName: "Trần Thị Lan",
      eventTitle: "Summit 2026",
      startAtText: "20/11/2026 08:00",
      venueName: "GEM Center",
      updatedByName: "Admin",
      reason: "Điều chuyển sự kiện",
    });
    expect(unassignHtml).toContain("Điều chuyển sự kiện");
  });

  it("7. Bắt buộc AUTH_SECRET mạnh khi production", () => {
    expect(() =>
      assertStrongProductionSecret("short", "production")
    ).toThrow();
    expect(() =>
      assertStrongProductionSecret(
        "change-me-in-production-32-chars-minimum",
        "production"
      )
    ).toThrow();
    expect(() =>
      assertStrongProductionSecret(
        "9f8e7d6c5b4a3210fedcba9876543210abcdef123456",
        "production"
      )
    ).not.toThrow();
  });
});
