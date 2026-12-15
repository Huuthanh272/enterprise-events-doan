import { z } from "zod";

export const PASSWORD_REQUIREMENTS = [
  { id: "length", label: "Tối thiểu 8 ký tự", test: (v: string) => v.length >= 8 },
  { id: "upper", label: "Ít nhất 1 chữ cái viết hoa (A-Z)", test: (v: string) => /[A-Z]/.test(v) },
  { id: "lower", label: "Ít nhất 1 chữ cái viết thường (a-z)", test: (v: string) => /[a-z]/.test(v) },
  { id: "number", label: "Ít nhất 1 chữ số (0-9)", test: (v: string) => /[0-9]/.test(v) },
  {
    id: "special",
    label: "Ít nhất 1 ký tự đặc biệt (!@#$%^&*...)",
    test: (v: string) => /[^A-Za-z0-9]/.test(v),
  },
] as const;

export const strongPasswordSchema = z
  .string()
  .min(8, "Mật khẩu phải có tối thiểu 8 ký tự")
  .max(128, "Mật khẩu không được vượt quá 128 ký tự")
  .regex(/[A-Z]/, "Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa")
  .regex(/[a-z]/, "Mật khẩu phải chứa ít nhất 1 chữ cái viết thường")
  .regex(/[0-9]/, "Mật khẩu phải chứa ít nhất 1 chữ số")
  .regex(/[^A-Za-z0-9]/, "Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt");

export const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  rememberMe: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v === true || v === "true"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(16, "Mã đặt lại mật khẩu không hợp lệ"),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Mật khẩu mới phải khác mật khẩu hiện tại",
    path: ["newPassword"],
  });

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(100, "Họ tên quá dài"),
  avatarUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) =>
        !val ||
        val.startsWith("/") ||
        /^https?:\/\/.+/.test(val),
      "Đường dẫn ảnh đại diện phải là URL hợp lệ (http/https hoặc đường dẫn nội bộ)"
    ),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Tên tối thiểu 2 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  password: strongPasswordSchema,
  role: z.enum(["ADMIN", "ORGANIZER", "STAFF"]),
  active: z.boolean().optional().default(true),
  mustChangePassword: z.boolean().optional().default(true),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Tên tối thiểu 2 ký tự").optional(),
  role: z.enum(["ADMIN", "ORGANIZER", "STAFF"]).optional(),
  active: z.boolean().optional(),
  password: strongPasswordSchema.optional(),
  mustChangePassword: z.boolean().optional(),
  unlockAccount: z.boolean().optional(),
});

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (val) => !val || val.startsWith("/") || /^https?:\/\/.+/.test(val),
    "Đường dẫn phải là URL hợp lệ (http/https hoặc đường dẫn nội bộ)"
  );

export const venueSchema = z.object({
  name: z.string().trim().min(2, "Tên địa điểm tối thiểu 2 ký tự"),
  address: z.string().trim().min(5, "Địa chỉ tối thiểu 5 ký tự"),
  capacity: z.coerce.number().int().positive("Sức chứa phải lớn hơn 0"),
  imageUrl: optionalUrlSchema,
  mapUrl: optionalUrlSchema,
  amenities: z.array(z.string().trim().min(1)).optional().default([]),
});

export const agendaItemSchema = z.object({
  id: z.string().optional(),
  time: z.string().trim().min(1, "Vui lòng nhập khung giờ"),
  title: z.string().trim().min(2, "Tiêu đề phiên tối thiểu 2 ký tự"),
  speaker: z.string().trim().optional().default(""),
  description: z.string().trim().optional().default(""),
});

export const speakerSchema = z.object({
  name: z.string().trim().min(2, "Tên diễn giả tối thiểu 2 ký tự"),
  title: z.string().trim().min(2, "Chức danh tối thiểu 2 ký tự"),
  company: z.string().trim().min(1, "Vui lòng nhập công ty / tổ chức"),
  avatarUrl: optionalUrlSchema,
  bio: z.string().trim().optional().nullable(),
});

export const ticketTypeInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Tên loại vé không được trống"),
  description: z.string().trim().optional().nullable(),
  price: z.coerce.number().min(0, "Giá vé không được âm").optional().default(0),
  currency: z.string().trim().min(1).max(10).optional().default("VND"),
  benefits: z.array(z.string().trim().min(1)).optional().default([]),
  quota: z.coerce.number().int().positive("Số lượng vé phải lớn hơn 0"),
  saleStartAt: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v && v.trim().length > 0 ? v : null)),
  saleEndAt: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v && v.trim().length > 0 ? v : null)),
});

export const createEventBaseSchema = z.object({
  title: z.string().trim().min(3, "Tiêu đề tối thiểu 3 ký tự"),
  slug: z.string().trim().min(3).optional(),
  description: z.string().trim().min(10, "Mô tả tối thiểu 10 ký tự"),
  coverImageUrl: optionalUrlSchema,
  agenda: z.array(agendaItemSchema).optional().default([]),
  startAt: z
    .string()
    .refine((v) => !isNaN(Date.parse(v)), "Ngày bắt đầu không hợp lệ"),
  endAt: z
    .string()
    .refine((v) => !isNaN(Date.parse(v)), "Ngày kết thúc không hợp lệ"),
  venueId: z.string().min(1, "Vui lòng chọn địa điểm"),
  capacity: z.coerce.number().int().positive("Sức chứa phải lớn hơn 0"),
  status: z
    .enum(["DRAFT", "PUBLISHED", "CANCELLED", "ENDED"])
    .optional()
    .default("DRAFT"),
  registrationDeadline: z
    .string()
    .refine((v) => !isNaN(Date.parse(v)), "Hạn đăng ký không hợp lệ"),
  staffIds: z.array(z.string()).optional().default([]),
  speakerIds: z.array(z.string()).optional().default([]),
  ticketTypes: z.array(ticketTypeInputSchema).min(1, "Cần ít nhất 1 loại vé"),
});

export const createEventSchema = createEventBaseSchema.refine(
  (data) => new Date(data.endAt) > new Date(data.startAt),
  {
    message: "Thời gian kết thúc phải sau thời gian bắt đầu",
    path: ["endAt"],
  }
);

export const updateEventSchema = createEventBaseSchema.partial();

export const bulkEventActionSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Vui lòng chọn ít nhất 1 sự kiện"),
  action: z.enum(["PUBLISH", "DRAFT", "CANCEL"]),
});

export const registerEventSchema = z.object({
  ticketTypeId: z.string().min(1, "Vui lòng chọn loại vé"),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  phone: z.string().trim().min(8, "Số điện thoại không hợp lệ").max(20),
  company: z.string().trim().min(1, "Vui lòng nhập tên công ty / tổ chức"),
  jobTitle: z.string().trim().max(100).optional().nullable(),
  consentAccepted: z.boolean().optional().default(true),
  website: z.string().optional().default(""),
});

export const checkInSchema = z.object({
  code: z.string().min(6, "Mã vé không hợp lệ"),
});
