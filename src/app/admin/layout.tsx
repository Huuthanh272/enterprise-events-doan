import { redirect } from "next/navigation";
import { getCurrentUser, signOut } from "@/lib/auth";
import { getNavItemsForRole } from "@/lib/permissions";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminThemeShell } from "@/components/admin-theme-shell";
import { AdminTopbar } from "@/components/admin-topbar";
import { AuthSessionProvider } from "@/components/auth-session-provider";
import { ToastProvider } from "@/components/ui/toast";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const navItems = getNavItemsForRole(user.role);

  async function handleLogout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <AuthSessionProvider>
      <ToastProvider>
        <AdminThemeShell>
          <AdminSidebar
            userName={user.name}
            userRole={user.role}
            userAvatar={user.avatarUrl}
            navItems={navItems}
            logoutAction={handleLogout}
          />
          <div className="flex-1 flex flex-col min-w-0">
            <AdminTopbar userRole={user.role} />
            <main className="admin-theme flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
              {children}
            </main>
          </div>
        </AdminThemeShell>
      </ToastProvider>
    </AuthSessionProvider>
  );
}
