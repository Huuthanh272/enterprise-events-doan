import { test, expect } from "@playwright/test";

test.describe("Luồng E2E Hệ thống Sự kiện Doanh nghiệp", () => {
  test("1. Công khai: Xem sự kiện -> Đăng ký -> Vé QR -> Hủy đăng ký", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: /Xem chi tiết & Đăng ký/i }).first()
    ).toBeVisible();

    await page
      .getByRole("link", { name: /Xem chi tiết & Đăng ký/i })
      .first()
      .click();

    await expect(page.getByText("Đăng ký tham dự")).toBeVisible();

    const uniqueEmail = `e2e-${Date.now()}@enterprise.vn`;
    await page.getByPlaceholder("Nguyễn Văn A").fill("Phạm Văn E2E");
    await page.getByPlaceholder("ten@congty.vn").fill(uniqueEmail);
    await page.getByPlaceholder("0901234567").fill("0909888777");
    await page.getByPlaceholder("Công ty Cổ phần ABC").fill("Công ty E2E");
    await page.getByRole("checkbox").check();

    await page.getByRole("button", { name: /Xác nhận Đăng ký/i }).click();

    await page.waitForURL(/\/tickets\/.+/);
    await expect(page.getByText("Đã xác nhận (CONFIRMED)")).toBeVisible();
    await expect(page.getByAltText("Mã QR Vé tham dự")).toBeVisible();

    // Hủy đăng ký
    page.on("dialog", (dialog) => dialog.accept());
    const cancelBtn = page.getByRole("button", { name: /Hủy đăng ký/i });
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      await expect(page.getByText("Đã hủy (CANCELLED)")).toBeVisible();
    }
  });

  test("2. Phân quyền RBAC: STAFF đăng nhập -> Check-in OK, truy cập /admin/users bị chặn 403", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/Email công việc/i).fill("staff@enterprise.vn");
    await page.getByLabel(/Mật khẩu/i).fill("Staff@123");
    await page.getByRole("button", { name: /^Đăng nhập$/i }).click();

    await page.waitForURL(/\/admin\/checkin/);
    await expect(page.getByText(/Trạm Check-in QR/i)).toBeVisible();

    const response = await page.goto("/admin/users");
    expect(response?.status()).toBe(403);
    await expect(page.getByText("Không có quyền truy cập")).toBeVisible();
  });

  test("3. ORGANIZER đăng nhập -> Mở Wizard tạo sự kiện 5 bước", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/Email công việc/i).fill("organizer@enterprise.vn");
    await page.getByLabel(/Mật khẩu/i).fill("Organizer@123");
    await page.getByRole("button", { name: /^Đăng nhập$/i }).click();

    await page.waitForURL(/\/admin/);
    await page.goto("/admin/events");
    await page.getByRole("button", { name: /Tạo sự kiện mới/i }).click();
    await expect(page.getByText("Thông tin chung")).toBeVisible();
  });
});
