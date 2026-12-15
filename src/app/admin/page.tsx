import { requirePermission } from "@/lib/auth";
import { getExecutiveDashboard } from "@/services/report.service";
import { ExecutiveDashboard } from "@/components/executive-dashboard";

export default async function AdminDashboardPage() {
  const user = await requirePermission("dashboard:view");
  const initialData = await getExecutiveDashboard(user, { range: "all" });

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Bảng điều khiển Quản trị Sự kiện</h1>

      <ExecutiveDashboard
        initialData={initialData}
        isAdmin={user.role === "ADMIN"}
        isStaff={user.role === "STAFF"}
      />
    </div>
  );
}
