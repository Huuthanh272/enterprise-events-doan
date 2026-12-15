import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  registerForEvent,
  cancelRegistrationByCode,
} from "@/services/registration.service";
import { performCheckIn } from "@/services/checkin.service";

describe("Quy tắc nghiệp vụ Sự kiện & Check-in", () => {
  let organizerId: string;
  let staffId: string;
  let venueId: string;
  let eventId: string;
  let ticketTypeId: string;

  beforeAll(async () => {
    const hash = await bcrypt.hash("Test@123", 10);
    const org = await prisma.user.create({
      data: {
        name: "Test Organizer",
        email: `org-${Date.now()}@test.vn`,
        passwordHash: hash,
        role: "ORGANIZER",
      },
    });
    organizerId = org.id;

    const staff = await prisma.user.create({
      data: {
        name: "Test Staff",
        email: `staff-${Date.now()}@test.vn`,
        passwordHash: hash,
        role: "STAFF",
      },
    });
    staffId = staff.id;

    const venue = await prisma.venue.create({
      data: {
        name: "Test Venue",
        address: "123 Test Street",
        capacity: 10,
      },
    });
    venueId = venue.id;

    const now = new Date();
    const future = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const event = await prisma.event.create({
      data: {
        title: "Sự kiện Test Sức chứa",
        slug: `test-event-${Date.now()}`,
        description: "Mô tả sự kiện test nghiệp vụ",
        startAt: future,
        endAt: new Date(future.getTime() + 3600000),
        registrationDeadline: future,
        venueId,
        capacity: 1, // Chỉ cho phép 1 người CONFIRMED
        status: "PUBLISHED",
        organizerId,
        assignedStaff: { connect: [{ id: staffId }] },
        ticketTypes: {
          create: [{ name: "Vé Standard", quota: 5 }],
        },
      },
      include: { ticketTypes: true },
    });
    eventId = event.id;
    ticketTypeId = event.ticketTypes[0].id;
  });

  afterAll(async () => {
    await prisma.event.deleteMany({ where: { id: eventId } });
    await prisma.venue.deleteMany({ where: { id: venueId } });
    await prisma.user.deleteMany({
      where: { id: { in: [organizerId, staffId] } },
    });
    await prisma.$disconnect();
  });

  it("1. Người đầu tiên đăng ký được CONFIRMED, người thứ 2 vào WAITLIST, chặn trùng email", async () => {
    const reg1 = await registerForEvent(eventId, {
      ticketTypeId,
      fullName: "Người Một",
      email: "user1@test.vn",
      phone: "0901111111",
      company: "Công ty A",
    });
    expect(reg1.status).toBe("CONFIRMED");

    // Chặn trùng email
    await expect(
      registerForEvent(eventId, {
        ticketTypeId,
        fullName: "Người Một Trùng",
        email: "user1@test.vn",
        phone: "0901111111",
        company: "Công ty A",
      })
    ).rejects.toThrow(/đã đăng ký/);

    // Hết chỗ -> vào WAITLIST
    const reg2 = await registerForEvent(eventId, {
      ticketTypeId,
      fullName: "Người Hai",
      email: "user2@test.vn",
      phone: "0902222222",
      company: "Công ty B",
    });
    expect(reg2.status).toBe("WAITLIST");

    // Hủy người 1 -> người 2 tự động lên CONFIRMED
    const { promoted } = await cancelRegistrationByCode(reg1.code);
    expect(promoted).not.toBeNull();
    expect(promoted?.id).toBe(reg2.id);
    expect(promoted?.status).toBe("CONFIRMED");

    // Check-in người 2 thành công
    const staffUser = {
      id: staffId,
      name: "Test Staff",
      email: "staff@test.vn",
      role: "STAFF" as const,
    };
    const ci = await performCheckIn(reg2.code, staffUser);
    expect(ci.registration.fullName).toBe("Người Hai");

    // Quét lại báo đã check-in
    await expect(performCheckIn(reg2.code, staffUser)).rejects.toThrow(
      /đã check-in/
    );
  });
});
