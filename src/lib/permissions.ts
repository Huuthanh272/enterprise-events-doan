export type UserRole = "ADMIN" | "ORGANIZER" | "STAFF";

export interface PermissionUser {
  id: string;
  role: UserRole;
}

export interface PermissionResource {
  organizerId?: string | null;
  assignedStaffIds?: string[];
  assignedStaff?: Array<{ id: string }>;
  userId?: string | null;
}

export type PermissionAction =
  | "dashboard:view"
  | "event:list_admin"
  | "event:view"
  | "event:create"
  | "event:update"
  | "event:cancel"
  | "registration:view"
  | "registration:export"
  | "checkin:perform"
  | "venue:view"
  | "venue:create"
  | "venue:update"
  | "venue:delete"
  | "user:manage"
  | "audit:view"
  | "report:view"
  | "staff_assignment:view"
  | "profile:manage";

type RuleFn = (user: PermissionUser, resource?: PermissionResource) => boolean;

function isEventOrganizer(
  user: PermissionUser,
  resource?: PermissionResource
): boolean {
  if (!resource || resource.organizerId === undefined) return true;
  return resource.organizerId === user.id;
}

function isAssignedStaff(
  user: PermissionUser,
  resource?: PermissionResource
): boolean {
  if (!resource) return true;
  if (resource.assignedStaffIds) {
    return resource.assignedStaffIds.includes(user.id);
  }
  if (resource.assignedStaff) {
    return resource.assignedStaff.some((s) => s.id === user.id);
  }
  return true;
}

const ALLOW: RuleFn = () => true;
const DENY: RuleFn = () => false;

/**
 * Ma trận phân quyền tập trung theo Role x Action (có hỗ trợ kiểm tra resource).
 */
const PERMISSION_MATRIX: Record<UserRole, Record<PermissionAction, RuleFn>> = {
  ADMIN: {
    "dashboard:view": ALLOW,
    "event:list_admin": ALLOW,
    "event:view": ALLOW,
    "event:create": ALLOW,
    "event:update": ALLOW,
    "event:cancel": ALLOW,
    "registration:view": ALLOW,
    "registration:export": ALLOW,
    "checkin:perform": DENY,
    "venue:view": ALLOW,
    "venue:create": ALLOW,
    "venue:update": ALLOW,
    "venue:delete": ALLOW,
    "user:manage": ALLOW,
    "audit:view": ALLOW,
    "report:view": ALLOW,
    "staff_assignment:view": ALLOW,
    "profile:manage": ALLOW,
  },
  ORGANIZER: {
    "dashboard:view": ALLOW,
    "event:list_admin": ALLOW,
    "event:view": isEventOrganizer,
    "event:create": ALLOW,
    "event:update": isEventOrganizer,
    "event:cancel": isEventOrganizer,
    "registration:view": isEventOrganizer,
    "registration:export": isEventOrganizer,
    "checkin:perform": DENY,
    "venue:view": ALLOW,
    "venue:create": ALLOW,
    "venue:update": ALLOW,
    "venue:delete": DENY,
    "user:manage": DENY,
    "audit:view": DENY,
    "report:view": ALLOW,
    "staff_assignment:view": ALLOW,
    "profile:manage": ALLOW,
  },
  STAFF: {
    "dashboard:view": ALLOW,
    "event:list_admin": ALLOW,
    "event:view": isAssignedStaff,
    "event:create": DENY,
    "event:update": DENY,
    "event:cancel": DENY,
    "registration:view": isAssignedStaff,
    "registration:export": DENY,
    "checkin:perform": isAssignedStaff,
    "venue:view": ALLOW,
    "venue:create": DENY,
    "venue:update": DENY,
    "venue:delete": DENY,
    "user:manage": DENY,
    "audit:view": DENY,
    "report:view": DENY,
    "staff_assignment:view": DENY,
    "profile:manage": ALLOW,
  },
};

/**
 * Kiểm tra xem người dùng có quyền thực hiện `action` trên `resource` hay không.
 */
export function can(
  user: PermissionUser | null | undefined,
  action: PermissionAction,
  resource?: PermissionResource
): boolean {
  if (!user?.id || !user.role) return false;
  const roleRules = PERMISSION_MATRIX[user.role];
  if (!roleRules) return false;
  const rule = roleRules[action];
  return rule ? rule(user, resource) : false;
}

/**
 * Kiểm tra quyền truy cập các đường dẫn trong khu vực /admin/*.
 */
export interface AdminRouteRule {
  prefix: string;
  action: PermissionAction;
}

const ADMIN_ROUTE_RULES: AdminRouteRule[] = [
  { prefix: "/admin/users", action: "user:manage" },
  { prefix: "/admin/audit-logs", action: "audit:view" },
  { prefix: "/admin/reports", action: "report:view" },
  { prefix: "/admin/venues", action: "venue:create" },
  { prefix: "/admin/staff-assignments", action: "staff_assignment:view" },
  { prefix: "/admin/checkin", action: "checkin:perform" },
  { prefix: "/admin/registrations", action: "registration:view" },
  { prefix: "/admin/events", action: "event:list_admin" },
  { prefix: "/admin/profile", action: "profile:manage" },
  { prefix: "/admin/change-password", action: "profile:manage" },
];

export function canAccessAdminPath(
  user: PermissionUser | null | undefined,
  pathname: string
): boolean {
  if (!user) return false;
  if (pathname === "/admin/forbidden") return true;

  for (const rule of ADMIN_ROUTE_RULES) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return can(user, rule.action);
    }
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return can(user, "dashboard:view");
  }

  return true;
}

/**
 * Route mặc định sau khi đăng nhập theo vai trò.
 */
export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case "STAFF":
      return "/admin/checkin";
    case "ORGANIZER":
    case "ADMIN":
    default:
      return "/admin";
  }
}

export interface AdminNavItemConfig {
  href: string;
  label: string;
  iconName: string;
  action: PermissionAction;
}

export const ADMIN_NAV_ITEMS: AdminNavItemConfig[] = [
  {
    href: "/admin",
    label: "Dashboard",
    iconName: "dashboard",
    action: "dashboard:view",
  },
  {
    href: "/admin/checkin",
    label: "Quét QR Check-in",
    iconName: "checkin",
    action: "checkin:perform",
  },
  {
    href: "/admin/events",
    label: "Sự kiện",
    iconName: "events",
    action: "event:list_admin",
  },
  {
    href: "/admin/registrations",
    label: "Khách đăng ký",
    iconName: "registrations",
    action: "registration:view",
  },
  {
    href: "/admin/staff-assignments",
    label: "Phân công nhân sự",
    iconName: "assignments",
    action: "staff_assignment:view",
  },
  {
    href: "/admin/reports",
    label: "Báo cáo & Xuất file",
    iconName: "reports",
    action: "report:view",
  },
  {
    href: "/admin/venues",
    label: "Địa điểm",
    iconName: "venues",
    action: "venue:create",
  },
  {
    href: "/admin/users",
    label: "Người dùng",
    iconName: "users",
    action: "user:manage",
  },
  {
    href: "/admin/audit-logs",
    label: "Nhật ký Hệ thống",
    iconName: "audit",
    action: "audit:view",
  },
];

export function getNavItemsForRole(role: UserRole) {
  const pseudoUser: PermissionUser = { id: "nav", role };
  return ADMIN_NAV_ITEMS.filter((item) => can(pseudoUser, item.action)).map(
    ({ href, label, iconName }) => ({ href, label, iconName })
  );
}

export const ROLE_META: Record<
  UserRole,
  { label: string; shortLabel: string; description: string }
> = {
  ADMIN: {
    label: "Quản trị viên",
    shortLabel: "ADMIN",
    description: "Toàn quyền quản trị hệ thống, người dùng và nhật ký bảo mật",
  },
  ORGANIZER: {
    label: "Tổ chức sự kiện",
    shortLabel: "ORGANIZER",
    description: "Quản lý sự kiện, địa điểm, phân công nhân sự và xuất báo cáo",
  },
  STAFF: {
    label: "Nhân sự Check-in",
    shortLabel: "STAFF",
    description: "Quét mã QR check-in và theo dõi khách tham dự sự kiện được giao",
  },
};
