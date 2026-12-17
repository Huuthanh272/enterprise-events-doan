import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import {
  StaffAssignmentsManager,
  type AssignmentEventItem,
} from "@/components/staff-assignments-manager";

export default async function StaffAssignmentsPage() {
  const user = await requirePermission("staff_assignment:view");

  const [events, staffUsers] = await Promise.all([
    prisma.event.findMany({
      where: user.role === "ADMIN" ? {} : { organizerId: user.id },
      orderBy: { startAt: "asc" },
      include: {
        venue: { select: { name: true, address: true } },
        organizer: { select: { id: true, name: true } },
        assignedStaff: {
          select: { id: true, name: true, email: true, active: true },
          orderBy: { name: "asc" },
        },
        _count: {
          select: {
            registrations: { where: { status: "CONFIRMED" } },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "STAFF", active: true },
      select: { id: true, name: true, email: true, active: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedEvents: AssignmentEventItem[] = events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    status: ev.status,
    capacity: ev.capacity,
    startAt: ev.startAt.toISOString(),
    endAt: ev.endAt.toISOString(),
    venue: ev.venue,
    organizer: ev.organizer,
    assignedStaff: ev.assignedStaff,
    _count: ev._count,
  }));

  return (
    <StaffAssignmentsManager
      initialEvents={serializedEvents}
      staffUsers={staffUsers}
    />
  );
}
