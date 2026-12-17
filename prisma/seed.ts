/**
 * Seed dữ liệu mẫu cho Enterprise Events.
 * Idempotent: chạy nhiều lần không sinh bản ghi trùng (dùng upsert theo khóa ổn định).
 */
import {
  PrismaClient,
  Role,
  EventStatus,
  RegistrationStatus,
  SponsorTier,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const unsplash = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

/** Mã vé ổn định theo (sự kiện, email) để seed idempotent. */
const stableCode = (slug: string, email: string) =>
  crypto.createHash("sha256").update(`${slug}:${email}`).digest("hex").slice(0, 32);

/** Đặt ngày tương đối so với hôm nay, cố định giờ bắt đầu. */
function dayAt(offsetDays: number, hour: number, minute = 0) {
  const d = new Date(Date.now() + offsetDays * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

// ---------------------------------------------------------------------------
// Dữ liệu tĩnh
// ---------------------------------------------------------------------------

const USERS = [
  { email: "admin@enterprise.vn", name: "Quản trị viên Hệ thống", role: Role.ADMIN, password: "Admin@123" },
  { email: "organizer@enterprise.vn", name: "Nguyễn Minh Tuấn", role: Role.ORGANIZER, password: "Organizer@123" },
  { email: "organizer2@enterprise.vn", name: "Phạm Thu Hà", role: Role.ORGANIZER, password: "Organizer@123" },
  { email: "staff@enterprise.vn", name: "Trần Thị Lan", role: Role.STAFF, password: "Staff@123" },
  { email: "staff2@enterprise.vn", name: "Lê Quốc Bảo", role: Role.STAFF, password: "Staff@123" },
  { email: "staff3@enterprise.vn", name: "Nguyễn Hoàng Nam", role: Role.STAFF, password: "Staff@123" },
  { email: "staff4@enterprise.vn", name: "Phạm Minh Anh", role: Role.STAFF, password: "Staff@123" },
  { email: "staff5@enterprise.vn", name: "Vũ Thị Thu Trang", role: Role.STAFF, password: "Staff@123" },
  { email: "staff6@enterprise.vn", name: "Đặng Quang Huy", role: Role.STAFF, password: "Staff@123" },
  { email: "staff7@enterprise.vn", name: "Bùi Ngọc Linh", role: Role.STAFF, password: "Staff@123" },
  { email: "staff8@enterprise.vn", name: "Hoàng Đức Mạnh", role: Role.STAFF, password: "Staff@123" },
  { email: "staff9@enterprise.vn", name: "Đỗ Thị Phương Thảo", role: Role.STAFF, password: "Staff@123" },
  { email: "staff10@enterprise.vn", name: "Ngô Gia Khánh", role: Role.STAFF, password: "Staff@123" },
  { email: "staff11@enterprise.vn", name: "Lý Hải Yến", role: Role.STAFF, password: "Staff@123" },
  { email: "staff12@enterprise.vn", name: "Trương Công Thành", role: Role.STAFF, password: "Staff@123" },
  { email: "staff13@enterprise.vn", name: "Võ Thị Khánh Vy", role: Role.STAFF, password: "Staff@123" },
  { email: "staff14@enterprise.vn", name: "Phan Anh Tuấn", role: Role.STAFF, password: "Staff@123" },
  { email: "staff15@enterprise.vn", name: "Dương Minh Châu", role: Role.STAFF, password: "Staff@123" },
  { email: "staff16@enterprise.vn", name: "Tạ Hoàng Long", role: Role.STAFF, password: "Staff@123" },
  { email: "staff17@enterprise.vn", name: "Lương Thị Mai Hương", role: Role.STAFF, password: "Staff@123" },
  { email: "staff18@enterprise.vn", name: "Đinh Xuân Trường", role: Role.STAFF, password: "Staff@123" },
  { email: "staff19@enterprise.vn", name: "Cao Thị Hồng Nhung", role: Role.STAFF, password: "Staff@123" },
  { email: "staff20@enterprise.vn", name: "Mai Trọng Nghĩa", role: Role.STAFF, password: "Staff@123" },
];

const VENUES = [
  { id: "venue-hn-ncc", name: "Trung tâm Hội nghị Quốc gia", address: "57 Phạm Hùng, Mễ Trì, Nam Từ Liêm, Hà Nội", capacity: 1000 },
  { id: "venue-hcm-gem", name: "GEM Center – Hội trường Grand", address: "08 Nguyễn Bỉnh Khiêm, P. Đa Kao, Quận 1, TP.HCM", capacity: 800 },
  { id: "venue-hcm-whitepalace", name: "White Palace Phạm Văn Đồng", address: "108 Phạm Văn Đồng, P. Hiệp Bình Chánh, TP. Thủ Đức, TP.HCM", capacity: 900 },
  { id: "venue-hn-jwmarriott", name: "JW Marriott Hotel Hanoi – Grand Ballroom", address: "08 Đỗ Đức Dục, Mễ Trì, Nam Từ Liêm, Hà Nội", capacity: 700 },
  { id: "venue-dn-ariyana", name: "Ariyana Convention Centre", address: "107A Võ Nguyên Giáp, Ngũ Hành Sơn, Đà Nẵng", capacity: 600 },
  { id: "venue-hcm-landmark81", name: "Vinpearl Landmark 81 – Autograph Ballroom", address: "208 Nguyễn Hữu Cảnh, P. 22, Bình Thạnh, TP.HCM", capacity: 500 },
  { id: "venue-hcm-sheraton", name: "Sheraton Saigon – Ballroom", address: "88 Đồng Khởi, P. Bến Nghé, Quận 1, TP.HCM", capacity: 400 },
  { id: "venue-hn-lotte", name: "Lotte Hotel Hanoi – Crystal Ballroom", address: "54 Liễu Giai, Cống Vị, Ba Đình, Hà Nội", capacity: 350 },
  { id: "venue-hp-sheraton", name: "Sheraton Hai Phong – Grand Hall", address: "Khu đô thị Vinhomes Imperia, Hồng Bàng, Hải Phòng", capacity: 250 },
  { id: "venue-ct-muongthanh", name: "Mường Thanh Luxury Cần Thơ – Hội trường Tây Đô", address: "Khu E1, Cồn Cái Khế, Ninh Kiều, Cần Thơ", capacity: 200 },
];

const SPEAKERS = [
  { id: "spk-nguyen-van-hung", name: "Nguyễn Văn Hùng", title: "Tổng Giám đốc (CEO)", company: "VinaTech Group", avatar: "photo-1560250097-0b93528c311a", bio: "Hơn 20 năm kinh nghiệm lãnh đạo doanh nghiệp công nghệ, dẫn dắt VinaTech mở rộng ra 6 thị trường Đông Nam Á." },
  { id: "spk-tran-thi-mai", name: "Trần Thị Mai", title: "Giám đốc Công nghệ (CTO)", company: "FinViet Bank", avatar: "photo-1573496359142-b8d87734a5a2", bio: "Kiến trúc sư trưởng nền tảng ngân hàng lõi số, chuyên gia về điện toán đám mây và bảo mật tài chính." },
  { id: "spk-le-hoang-nam", name: "Lê Hoàng Nam", title: "Giám đốc Dữ liệu & AI (CDO)", company: "Saigon Retail Corp", avatar: "photo-1507003211169-0a1dd7228f2d", bio: "Xây dựng nền tảng dữ liệu phục vụ 12 triệu khách hàng thân thiết, tiên phong ứng dụng AI tạo sinh trong bán lẻ." },
  { id: "spk-pham-ngoc-anh", name: "Phạm Ngọc Ánh", title: "Giám đốc Nhân sự (CHRO)", company: "Đông Á Manufacturing", avatar: "photo-1580489944761-15a19d654956", bio: "Chuyên gia phát triển tổ chức và văn hóa doanh nghiệp, tác giả sách “Lãnh đạo trong kỷ nguyên số”." },
  { id: "spk-vo-minh-khang", name: "Võ Minh Khang", title: "Giám đốc An ninh Thông tin (CISO)", company: "VNG Cloud", avatar: "photo-1472099645785-5658abf4ff4e", bio: "Hơn 15 năm trong lĩnh vực an ninh mạng, thành viên ban cố vấn của Hiệp hội An toàn thông tin Việt Nam." },
  { id: "spk-dang-thu-trang", name: "Đặng Thu Trang", title: "Giám đốc Tài chính (CFO)", company: "Mekong Capital Partners", avatar: "photo-1494790108377-be9c29b29330", bio: "Chuyên gia M&A và quản trị tài chính, từng tư vấn hơn 30 thương vụ đầu tư vào doanh nghiệp Việt." },
  { id: "spk-bui-quang-huy", name: "Bùi Quang Huy", title: "Nhà sáng lập & CEO", company: "GreenLogistics", avatar: "photo-1519085360753-af0119f7cbe7", bio: "Doanh nhân trẻ tiêu biểu 2025, xây dựng mạng lưới logistics xanh phủ 63 tỉnh thành." },
  { id: "spk-hoang-lan-phuong", name: "Hoàng Lan Phương", title: "Giám đốc Marketing (CMO)", company: "Lotus Consumer Goods", avatar: "photo-1438761681033-6461ffad8d80", bio: "Dẫn dắt các chiến dịch thương hiệu đạt giải Effie Vietnam, chuyên gia marketing dựa trên dữ liệu." },
];

const ORGANIZATIONS = [
  { name: "VinaTech Group", website: "https://vinatech.example.vn", logo: "photo-1599305445671-ac291c95aaa9", description: "Tập đoàn công nghệ đa ngành hàng đầu Việt Nam." },
  { name: "FinViet Bank", website: "https://finvietbank.example.vn", logo: "photo-1563986768609-322da13575f3", description: "Ngân hàng số tiên phong với hơn 8 triệu khách hàng." },
  { name: "VNG Cloud", website: "https://vngcloud.example.vn", logo: "photo-1451187580459-43490279c0fa", description: "Nhà cung cấp hạ tầng điện toán đám mây cho doanh nghiệp." },
  { name: "GreenLogistics", website: "https://greenlogistics.example.vn", logo: "photo-1586528116311-ad8dd3c8310d", description: "Giải pháp chuỗi cung ứng và vận tải xanh." },
  { name: "Lotus Consumer Goods", website: "https://lotuscg.example.vn", logo: "photo-1556761175-b413da4baf72", description: "Doanh nghiệp hàng tiêu dùng nhanh với 40 năm lịch sử." },
];

type AgendaItem = { time: string; title: string; speaker?: string; description?: string };

type SeedEvent = {
  slug: string;
  title: string;
  description: string;
  cover: string;
  venueId: string;
  organizerEmail: string;
  staffEmails: string[];
  startOffsetDays: number;
  startHour: number;
  durationHours: number;
  deadlineOffsetDays: number; // so với ngày bắt đầu (âm = trước)
  capacity: number;
  status: EventStatus;
  speakers: string[];
  sponsors: { name: string; tier: SponsorTier }[];
  ticketTypes: { key: string; name: string; description: string; price: number; benefits: string[]; quota: number }[];
  agenda: AgendaItem[];
  registrations: { confirmed: number; waitlist: number; cancelled: number; checkedIn: number };
};

const EVENTS: SeedEvent[] = [
  {
    slug: "vietnam-digital-transformation-summit-2026",
    title: "Vietnam Digital Transformation Summit 2026",
    description:
      "Hội nghị thượng đỉnh thường niên quy tụ hơn 500 lãnh đạo doanh nghiệp, CIO và chuyên gia công nghệ để thảo luận chiến lược chuyển đổi số, AI tạo sinh và hạ tầng dữ liệu cho giai đoạn tăng trưởng mới.",
    cover: "photo-1540575467063-178a50c2df87",
    venueId: "venue-hn-ncc",
    organizerEmail: "organizer@enterprise.vn",
    staffEmails: ["staff@enterprise.vn", "staff2@enterprise.vn"],
    startOffsetDays: 14, startHour: 8, durationHours: 9, deadlineOffsetDays: -2,
    capacity: 500,
    status: EventStatus.PUBLISHED,
    speakers: ["spk-nguyen-van-hung", "spk-tran-thi-mai", "spk-le-hoang-nam", "spk-vo-minh-khang"],
    sponsors: [
      { name: "VinaTech Group", tier: SponsorTier.DIAMOND },
      { name: "FinViet Bank", tier: SponsorTier.GOLD },
      { name: "VNG Cloud", tier: SponsorTier.GOLD },
      { name: "GreenLogistics", tier: SponsorTier.SILVER },
    ],
    ticketTypes: [
      { key: "standard", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự toàn bộ phiên toàn thể và triển lãm.", price: 0, benefits: ["Tham dự phiên toàn thể", "Khu triển lãm công nghệ", "Tiệc trà giữa giờ"], quota: 380 },
      { key: "vip", name: "Vé VIP", description: "Ghế hàng đầu, tiệc trưa networking cùng diễn giả.", price: 2_500_000, benefits: ["Ghế khu vực VIP", "Tiệc trưa cùng diễn giả", "Tài liệu & quà tặng độc quyền", "Lối check-in riêng"], quota: 120 },
    ],
    agenda: [
      { time: "08:00", title: "Đón khách & Check-in" },
      { time: "08:45", title: "Phát biểu khai mạc", speaker: "Nguyễn Văn Hùng" },
      { time: "09:15", title: "Keynote: Doanh nghiệp AI-first – Từ thử nghiệm đến quy mô", speaker: "Lê Hoàng Nam" },
      { time: "10:15", title: "Tọa đàm: Hạ tầng đám mây cho ngành tài chính", speaker: "Trần Thị Mai" },
      { time: "11:30", title: "Tiệc trưa networking" },
      { time: "13:30", title: "Zero Trust trong kỷ nguyên AI", speaker: "Võ Minh Khang" },
      { time: "15:00", title: "Lễ trao giải Doanh nghiệp Chuyển đổi số tiêu biểu" },
      { time: "16:30", title: "Bế mạc" },
    ],
    registrations: { confirmed: 38, waitlist: 0, cancelled: 4, checkedIn: 24 },
  },
  {
    slug: "hoi-nghi-lanh-dao-tai-chinh-cfo-forum-2026",
    title: "CFO Forum 2026 – Quản trị Tài chính trong Biến động",
    description:
      "Diễn đàn dành riêng cho Giám đốc Tài chính và Kế toán trưởng: quản trị dòng tiền, chuẩn mực IFRS, tự động hóa tài chính và chiến lược huy động vốn năm 2027.",
    cover: "photo-1515187029135-18ee286d815b",
    venueId: "venue-hcm-sheraton",
    organizerEmail: "organizer2@enterprise.vn",
    staffEmails: ["staff2@enterprise.vn"],
    startOffsetDays: 25, startHour: 8, durationHours: 8, deadlineOffsetDays: -3,
    capacity: 20,
    status: EventStatus.PUBLISHED,
    speakers: ["spk-dang-thu-trang", "spk-nguyen-van-hung"],
    sponsors: [
      { name: "FinViet Bank", tier: SponsorTier.DIAMOND },
      { name: "VinaTech Group", tier: SponsorTier.SILVER },
    ],
    ticketTypes: [
      { key: "delegate", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí dành cho CFO, Kế toán trưởng doanh nghiệp.", price: 0, benefits: ["Tham dự toàn bộ chương trình", "Bộ tài liệu chuyên đề IFRS", "Tiệc trưa"], quota: 20 },
    ],
    agenda: [
      { time: "08:00", title: "Check-in & cà phê sáng" },
      { time: "08:30", title: "Bức tranh kinh tế vĩ mô 2027", speaker: "Đặng Thu Trang" },
      { time: "10:00", title: "Chuyển đổi sang IFRS: Lộ trình và bài học thực tiễn" },
      { time: "13:30", title: "Tự động hóa quy trình tài chính với RPA & AI" },
      { time: "15:30", title: "Tọa đàm CEO – CFO: Đồng hành trong tăng trưởng", speaker: "Nguyễn Văn Hùng" },
    ],
    registrations: { confirmed: 20, waitlist: 8, cancelled: 2, checkedIn: 14 },
  },
  {
    slug: "workshop-ai-tao-sinh-cho-quan-tri-van-hanh",
    title: "Workshop: Ứng dụng AI tạo sinh trong Quản trị & Vận hành",
    description:
      "Chương trình thực hành chuyên sâu một ngày giúp đội ngũ quản lý làm chủ các công cụ AI tạo sinh, xây dựng trợ lý ảo nội bộ và tối ưu quy trình vận hành.",
    cover: "photo-1552664730-d307ca884978",
    venueId: "venue-hcm-gem",
    organizerEmail: "organizer@enterprise.vn",
    staffEmails: ["staff@enterprise.vn"],
    startOffsetDays: 40, startHour: 9, durationHours: 7, deadlineOffsetDays: -2,
    capacity: 60,
    status: EventStatus.PUBLISHED,
    speakers: ["spk-le-hoang-nam", "spk-hoang-lan-phuong"],
    sponsors: [{ name: "VNG Cloud", tier: SponsorTier.GOLD }],
    ticketTypes: [
      { key: "workshop", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí bao gồm tài khoản thực hành và chứng nhận.", price: 0, benefits: ["Tài khoản thực hành AI 30 ngày", "Chứng nhận hoàn thành", "Bữa trưa"], quota: 60 },
    ],
    agenda: [
      { time: "09:00", title: "Tổng quan AI tạo sinh cho doanh nghiệp", speaker: "Lê Hoàng Nam" },
      { time: "10:30", title: "Thực hành: Prompt engineering cho nghiệp vụ" },
      { time: "13:30", title: "Thực hành: Xây dựng trợ lý ảo trên dữ liệu nội bộ" },
      { time: "15:00", title: "AI trong Marketing & Chăm sóc khách hàng", speaker: "Hoàng Lan Phương" },
    ],
    registrations: { confirmed: 22, waitlist: 0, cancelled: 2, checkedIn: 15 },
  },
  {
    slug: "leadership-summit-mien-trung-2026",
    title: "Leadership Summit Miền Trung 2026",
    description:
      "Hội nghị lãnh đạo khu vực miền Trung với chủ đề “Phát triển bền vững & Kinh tế xanh”, kết nối doanh nghiệp, nhà đầu tư và cơ quan quản lý.",
    cover: "photo-1505373877841-8d25f7d46678",
    venueId: "venue-dn-ariyana",
    organizerEmail: "organizer2@enterprise.vn",
    staffEmails: ["staff@enterprise.vn", "staff2@enterprise.vn"],
    startOffsetDays: -20, startHour: 8, durationHours: 8, deadlineOffsetDays: -3,
    capacity: 300,
    status: EventStatus.ENDED,
    speakers: ["spk-bui-quang-huy", "spk-pham-ngoc-anh", "spk-dang-thu-trang"],
    sponsors: [
      { name: "GreenLogistics", tier: SponsorTier.DIAMOND },
      { name: "Lotus Consumer Goods", tier: SponsorTier.SILVER },
    ],
    ticketTypes: [
      { key: "standard", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự toàn bộ hội nghị.", price: 0, benefits: ["Tham dự hội nghị", "Tiệc trà giữa giờ"], quota: 250 },
      { key: "vip", name: "Vé VIP", description: "Bao gồm ghế hàng đầu và tiệc tối kết nối.", price: 2_000_000, benefits: ["Ghế VIP", "Tiệc tối kết nối", "Quà tặng"], quota: 50 },
    ],
    agenda: [
      { time: "08:00", title: "Đón khách" },
      { time: "08:30", title: "Keynote: Logistics xanh – Động lực tăng trưởng mới", speaker: "Bùi Quang Huy" },
      { time: "10:00", title: "Văn hóa doanh nghiệp bền vững", speaker: "Phạm Ngọc Ánh" },
      { time: "13:30", title: "Tài chính xanh và cơ hội đầu tư", speaker: "Đặng Thu Trang" },
      { time: "16:00", title: "Bế mạc & Tiệc kết nối" },
    ],
    registrations: { confirmed: 32, waitlist: 0, cancelled: 3, checkedIn: 28 },
  },
  {
    slug: "hr-innovation-workshop-2026",
    title: "HR Innovation Workshop – Nhân sự trong Kỷ nguyên Số",
    description:
      "Workshop dành cho lãnh đạo nhân sự: xây dựng khung năng lực số, ứng dụng People Analytics và thiết kế trải nghiệm nhân viên.",
    cover: "photo-1556761175-5973dc0f32e7",
    venueId: "venue-hcm-gem",
    organizerEmail: "organizer@enterprise.vn",
    staffEmails: ["staff@enterprise.vn"],
    startOffsetDays: -45, startHour: 13, durationHours: 4, deadlineOffsetDays: -1,
    capacity: 80,
    status: EventStatus.ENDED,
    speakers: ["spk-pham-ngoc-anh"],
    sponsors: [{ name: "Lotus Consumer Goods", tier: SponsorTier.GOLD }],
    ticketTypes: [
      { key: "standard", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự workshop và nhận tài liệu.", price: 0, benefits: ["Tài liệu workshop", "Chứng nhận tham dự"], quota: 80 },
    ],
    agenda: [
      { time: "13:00", title: "Check-in" },
      { time: "13:30", title: "Khung năng lực số cho doanh nghiệp Việt", speaker: "Phạm Ngọc Ánh" },
      { time: "15:00", title: "Thực hành People Analytics" },
      { time: "16:30", title: "Hỏi đáp & Bế mạc" },
    ],
    registrations: { confirmed: 24, waitlist: 0, cancelled: 2, checkedIn: 21 },
  },
  {
    slug: "gala-tri-an-doi-tac-cuoi-nam-2026",
    title: "Gala Tri ân Đối tác Cuối năm 2026",
    description:
      "Đêm Gala tri ân khách hàng và đối tác chiến lược với chương trình nghệ thuật đặc sắc, lễ vinh danh và tiệc tối sang trọng.",
    cover: "photo-1511795409834-ef04bbd61622",
    venueId: "venue-hcm-sheraton",
    organizerEmail: "organizer@enterprise.vn",
    staffEmails: ["staff2@enterprise.vn"],
    startOffsetDays: 35, startHour: 18, durationHours: 4, deadlineOffsetDays: -5,
    capacity: 350,
    status: EventStatus.PUBLISHED,
    speakers: ["spk-nguyen-van-hung"],
    sponsors: [
      { name: "VinaTech Group", tier: SponsorTier.DIAMOND },
      { name: "Lotus Consumer Goods", tier: SponsorTier.GOLD },
    ],
    ticketTypes: [
      { key: "partner", name: "Vé Tiêu chuẩn", description: "Thư mời miễn phí dành cho đối tác chiến lược.", price: 0, benefits: ["Tiệc tối", "Chương trình nghệ thuật", "Quà tri ân"], quota: 270 },
      { key: "vip", name: "Vé VIP", description: "Bàn tiệc hàng đầu khu vực lãnh đạo và quà tri ân đặc biệt.", price: 3_000_000, benefits: ["Bàn tiệc VIP hàng đầu", "Chụp ảnh thảm đỏ cùng Ban Lãnh đạo", "Quà tri ân cao cấp"], quota: 80 },
    ],
    agenda: [
      { time: "18:00", title: "Đón khách – Thảm đỏ" },
      { time: "19:00", title: "Phát biểu tri ân", speaker: "Nguyễn Văn Hùng" },
      { time: "19:30", title: "Lễ vinh danh đối tác xuất sắc" },
      { time: "20:00", title: "Tiệc tối & Chương trình nghệ thuật" },
    ],
    registrations: { confirmed: 36, waitlist: 0, cancelled: 2, checkedIn: 24 },
  },
  {
    slug: "cybersecurity-zero-trust-conference-2026",
    title: "Hội nghị An ninh Mạng & Zero Trust 2026",
    description:
      "Quy tụ các CISO và chuyên gia bảo mật hàng đầu chia sẻ kinh nghiệm phòng chống ransomware, kiến trúc Zero Trust và tuân thủ Nghị định 13/2023/NĐ-CP.",
    cover: "photo-1550751827-4bd374c3f58b",
    venueId: "venue-hn-ncc",
    organizerEmail: "organizer@enterprise.vn",
    staffEmails: ["staff@enterprise.vn", "staff2@enterprise.vn"],
    startOffsetDays: 10, startHour: 8, durationHours: 8, deadlineOffsetDays: -1,
    capacity: 250,
    status: EventStatus.PUBLISHED,
    speakers: ["spk-vo-minh-khang", "spk-tran-thi-mai"],
    sponsors: [
      { name: "VNG Cloud", tier: SponsorTier.DIAMOND },
      { name: "FinViet Bank", tier: SponsorTier.GOLD },
    ],
    ticketTypes: [
      { key: "standard", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự toàn bộ phiên hội thảo bảo mật.", price: 0, benefits: ["Toàn bộ phiên chuyên đề", "Tài liệu kỹ thuật", "Tiệc trà"], quota: 200 },
      { key: "vip", name: "Vé VIP", description: "Tham gia bàn tròn CISO và tiệc trưa riêng.", price: 2_500_000, benefits: ["Khu vực VIP", "Bàn tròn CISO", "Tiệc trưa networking"], quota: 50 },
    ],
    agenda: [
      { time: "08:00", title: "Đón khách & Check-in QR" },
      { time: "08:45", title: "Xu hướng tấn công mạng 2026–2027", speaker: "Võ Minh Khang" },
      { time: "10:15", title: "Bảo vệ dữ liệu ngân hàng trên đám mây", speaker: "Trần Thị Mai" },
      { time: "13:30", title: "Diễn tập ứng cứu sự cố thực chiến" },
      { time: "15:30", title: "Tổng kết & Trao chứng nhận" },
    ],
    registrations: { confirmed: 30, waitlist: 0, cancelled: 3, checkedIn: 19 },
  },
  {
    slug: "fintech-banking-innovation-day-2026",
    title: "FinTech & Digital Banking Innovation Day 2026",
    description:
      "Ngày hội đổi mới sáng tạo ngành tài chính – ngân hàng số: Open Banking, thanh toán không chạm, chấm điểm tín dụng AI và phòng chống gian lận giao dịch.",
    cover: "photo-1591115765373-5207764f72e7",
    venueId: "venue-hcm-gem",
    organizerEmail: "organizer2@enterprise.vn",
    staffEmails: ["staff2@enterprise.vn"],
    startOffsetDays: 18, startHour: 9, durationHours: 8, deadlineOffsetDays: -2,
    capacity: 200,
    status: EventStatus.PUBLISHED,
    speakers: ["spk-tran-thi-mai", "spk-dang-thu-trang", "spk-le-hoang-nam"],
    sponsors: [
      { name: "FinViet Bank", tier: SponsorTier.DIAMOND },
      { name: "VinaTech Group", tier: SponsorTier.GOLD },
    ],
    ticketTypes: [
      { key: "standard", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự các phiên hội thảo và gian hàng FinTech.", price: 0, benefits: ["Tham dự hội thảo", "Khu trải nghiệm FinTech"], quota: 160 },
      { key: "vip", name: "Vé VIP", description: "Ghế hàng đầu & tiệc networking lãnh đạo ngân hàng.", price: 2_200_000, benefits: ["Ghế VIP", "Tiệc trưa lãnh đạo", "Báo cáo ngành FinTech"], quota: 40 },
    ],
    agenda: [
      { time: "09:00", title: "Check-in & Khai mạc" },
      { time: "09:30", title: "Open Banking & Hệ sinh thái API mở", speaker: "Trần Thị Mai" },
      { time: "11:00", title: "AI trong phòng chống gian lận giao dịch", speaker: "Lê Hoàng Nam" },
      { time: "14:00", title: "Gọi vốn & M&A cho startup FinTech", speaker: "Đặng Thu Trang" },
    ],
    registrations: { confirmed: 26, waitlist: 0, cancelled: 2, checkedIn: 17 },
  },
  {
    slug: "supply-chain-logistics-forum-2026",
    title: "Diễn đàn Chuỗi cung ứng & Logistics Thông minh 2026",
    description:
      "Thảo luận về tối ưu vận tải đa phương thức, kho bãi tự động hóa IoT và giảm phát thải carbon trong chuỗi cung ứng doanh nghiệp sản xuất.",
    cover: "photo-1586528116311-ad8dd3c8310d",
    venueId: "venue-dn-ariyana",
    organizerEmail: "organizer2@enterprise.vn",
    staffEmails: ["staff@enterprise.vn", "staff2@enterprise.vn"],
    startOffsetDays: -10, startHour: 8, durationHours: 8, deadlineOffsetDays: -2,
    capacity: 180,
    status: EventStatus.ENDED,
    speakers: ["spk-bui-quang-huy", "spk-hoang-lan-phuong"],
    sponsors: [
      { name: "GreenLogistics", tier: SponsorTier.DIAMOND },
      { name: "Lotus Consumer Goods", tier: SponsorTier.GOLD },
    ],
    ticketTypes: [
      { key: "standard", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự diễn đàn & triển lãm giải pháp kho vận.", price: 0, benefits: ["Tham dự diễn đàn", "Tài liệu chuyên ngành"], quota: 140 },
      { key: "vip", name: "Vé VIP", description: "Gặp gỡ đối tác logistics & tiệc tối.", price: 2_000_000, benefits: ["Ghế VIP", "Tiệc tối kết nối", "Tham quan cảng thông minh"], quota: 40 },
    ],
    agenda: [
      { time: "08:00", title: "Check-in & Giao lưu" },
      { time: "08:45", title: "Tương lai chuỗi cung ứng xanh Việt Nam", speaker: "Bùi Quang Huy" },
      { time: "10:30", title: "Tối ưu phân phối ngành hàng tiêu dùng nhanh", speaker: "Hoàng Lan Phương" },
      { time: "14:00", title: "Tọa đàm chuyển đổi số kho vận" },
    ],
    registrations: { confirmed: 34, waitlist: 0, cancelled: 2, checkedIn: 30 },
  },
  {
    slug: "cloud-devops-enterprise-summit-2026",
    title: "Cloud & DevOps Enterprise Summit 2026",
    description:
      "Hội nghị kỹ thuật chuyên sâu dành cho kiến trúc sư hệ thống, DevOps và SRE: Kubernetes ở quy mô lớn, FinOps tối ưu chi phí cloud và CI/CD an toàn.",
    cover: "photo-1451187580459-43490279c0fa",
    venueId: "venue-hn-ncc",
    organizerEmail: "organizer@enterprise.vn",
    staffEmails: ["staff@enterprise.vn"],
    startOffsetDays: -28, startHour: 9, durationHours: 8, deadlineOffsetDays: -2,
    capacity: 220,
    status: EventStatus.ENDED,
    speakers: ["spk-vo-minh-khang", "spk-le-hoang-nam", "spk-nguyen-van-hung"],
    sponsors: [
      { name: "VNG Cloud", tier: SponsorTier.DIAMOND },
      { name: "VinaTech Group", tier: SponsorTier.GOLD },
    ],
    ticketTypes: [
      { key: "engineer", name: "Vé Tiêu chuẩn", description: "Vé mời miễn phí tham dự các phiên kỹ thuật & lab thực hành.", price: 0, benefits: ["Toàn bộ phiên kỹ thuật", "Chứng nhận tham dự"], quota: 180 },
      { key: "vip", name: "Vé VIP", description: "Kèm phiên tư vấn kiến trúc 1-1 cùng chuyên gia.", price: 1_800_000, benefits: ["Khu vực VIP", "Tư vấn 1-1", "Tiệc trưa"], quota: 40 },
    ],
    agenda: [
      { time: "09:00", title: "Check-in & Khai mạc", speaker: "Nguyễn Văn Hùng" },
      { time: "09:45", title: "DevSecOps & Bảo mật chuỗi cung ứng phần mềm", speaker: "Võ Minh Khang" },
      { time: "11:15", title: "Vận hành hạ tầng AI/ML trên Kubernetes", speaker: "Lê Hoàng Nam" },
      { time: "14:00", title: "FinOps: Tối ưu 40% chi phí Cloud doanh nghiệp" },
    ],
    registrations: { confirmed: 30, waitlist: 0, cancelled: 2, checkedIn: 26 },
  },
];

const HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương"];
const DEM = ["Văn", "Thị", "Minh", "Thanh", "Quốc", "Ngọc", "Đức", "Thu", "Hữu", "Gia"];
const TEN = ["An", "Bình", "Châu", "Dũng", "Giang", "Hải", "Hạnh", "Khoa", "Linh", "Long", "Nhung", "Phúc", "Quân", "Sơn", "Thảo", "Trung", "Uyên", "Vy", "Yến", "Tâm"];
const COMPANIES = [
  "Công ty CP Công nghệ Sao Việt", "Ngân hàng TMCP Phương Đông", "Tập đoàn Hòa Bình Holdings",
  "Công ty TNHH Giải pháp Số Á Châu", "Công ty CP Bán lẻ Thịnh Phát", "Tổng Công ty Logistics Miền Nam",
  "Công ty CP Dược phẩm An Khang", "Công ty TNHH Sản xuất Đông Dương", "Công ty CP Bất động sản Sông Hồng",
  "Công ty CP Năng lượng Xanh Việt",
];
const JOB_TITLES = [
  "Giám đốc Điều hành", "Giám đốc Công nghệ", "Trưởng phòng CNTT", "Giám đốc Tài chính",
  "Trưởng phòng Nhân sự", "Giám đốc Marketing", "Trưởng nhóm Phân tích Dữ liệu", "Quản lý Dự án",
  "Chuyên viên Chuyển đổi số", "Giám đốc Vận hành",
];

const removeDiacritics = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");

/** Sinh người tham dự xác định (deterministic) theo chỉ số. */
function attendee(i: number) {
  const ho = HO[i % HO.length];
  const dem = DEM[(i * 3) % DEM.length];
  const ten = TEN[(i * 7) % TEN.length];
  const fullName = `${ho} ${dem} ${ten}`;
  const company = COMPANIES[i % COMPANIES.length];
  const email = `${removeDiacritics(ten).toLowerCase()}.${removeDiacritics(ho).toLowerCase()}${i + 1}@example.vn`;
  return {
    fullName,
    email,
    phone: `09${String(10000000 + ((i * 7919) % 90000000)).padStart(8, "0")}`,
    company,
    jobTitle: JOB_TITLES[(i * 5) % JOB_TITLES.length],
  };
}

// ---------------------------------------------------------------------------

async function main() {
  console.log("🌱 Đang khởi tạo dữ liệu mẫu...");

  // Users
  const users: Record<string, { id: string }> = {};
  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    users[u.email] = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash, active: true },
      create: { email: u.email, name: u.name, role: u.role, passwordHash, active: true },
    });
  }

  // Venues
  for (const v of VENUES) {
    await prisma.venue.upsert({ where: { id: v.id }, update: v, create: v });
  }

  // Speakers
  for (const s of SPEAKERS) {
    const data = { name: s.name, title: s.title, company: s.company, avatarUrl: unsplash(s.avatar, 400), bio: s.bio };
    await prisma.speaker.upsert({ where: { id: s.id }, update: data, create: { id: s.id, ...data } });
  }

  // Organizations / Sponsors
  const orgs: Record<string, { id: string }> = {};
  for (const o of ORGANIZATIONS) {
    const data = { website: o.website, logoUrl: unsplash(o.logo, 300), description: o.description };
    orgs[o.name] = await prisma.organization.upsert({
      where: { name: o.name },
      update: data,
      create: { name: o.name, ...data },
    });
  }

  // Events
  let attendeeIdx = 0;
  let totalRegs = 0;
  let totalCheckins = 0;
  const staffForCheckin = users["staff@enterprise.vn"].id;

  // Chỉ phân công sẵn 3 sự kiện đầu, để trống 7 sự kiện còn lại để tự phân công khi demo
  const ASSIGNED_STAFF_FIRST_3: string[][] = [
    ["staff@enterprise.vn", "staff2@enterprise.vn", "staff3@enterprise.vn"],
    ["staff@enterprise.vn", "staff4@enterprise.vn", "staff5@enterprise.vn"],
    ["staff2@enterprise.vn", "staff3@enterprise.vn", "staff6@enterprise.vn"],
  ];

  // Lịch 10 sự kiện rải đều tháng 3, 4, 5, 6 năm 2027 (tất cả đều Đang mở để bảo vệ đồ án)
  const DEFENSE_DATES_2027: Array<[number, number]> = [
    [3, 12],
    [3, 26],
    [4, 9],
    [4, 23],
    [5, 7],
    [5, 21],
    [6, 4],
    [6, 15],
    [6, 22],
    [6, 29],
  ];

  for (let evIdx = 0; evIdx < EVENTS.length; evIdx++) {
    const e = EVENTS[evIdx];
    const [month, day] = DEFENSE_DATES_2027[evIdx % DEFENSE_DATES_2027.length];
    const startAt = new Date(2027, month - 1, day, e.startHour, 0, 0, 0);
    const endAt = new Date(startAt.getTime() + e.durationHours * HOUR);
    const registrationDeadline = new Date(startAt.getTime() - 2 * DAY);

    const base = {
      title: e.title,
      description: e.description,
      coverImageUrl: unsplash(e.cover),
      agenda: e.agenda,
      startAt,
      endAt,
      registrationDeadline,
      capacity: e.capacity,
      status: EventStatus.PUBLISHED,
      venueId: e.venueId,
      organizerId: users["organizer@enterprise.vn"].id,
    };
    const staffEmailSet = evIdx < 3 ? ASSIGNED_STAFF_FIRST_3[evIdx] : [];
    const staffConnect = staffEmailSet.map((m) => ({ id: users[m].id }));
    const speakerConnect = e.speakers.map((id) => ({ id }));

    const event = await prisma.event.upsert({
      where: { slug: e.slug },
      update: { ...base, assignedStaff: { set: staffConnect }, speakers: { set: speakerConnect } },
      create: { slug: e.slug, ...base, assignedStaff: { connect: staffConnect }, speakers: { connect: speakerConnect } },
    });

    // Sponsors
    for (const sp of e.sponsors) {
      const organizationId = orgs[sp.name].id;
      await prisma.eventSponsor.upsert({
        where: { eventId_organizationId: { eventId: event.id, organizationId } },
        update: { tier: sp.tier },
        create: { eventId: event.id, organizationId, tier: sp.tier },
      });
    }

    // Ticket types (id ổn định theo slug + key)
    const ticketIds: string[] = [];
    for (const t of e.ticketTypes) {
      const id = `tt-${e.slug}-${t.key}`.slice(0, 60);
      const data = { name: t.name, description: t.description, price: t.price, currency: "VND", benefits: t.benefits, quota: t.quota };
      await prisma.ticketType.upsert({
        where: { id },
        update: data,
        create: { id, eventId: event.id, ...data },
      });
      ticketIds.push(id);
    }

    // Registrations
    const plan: RegistrationStatus[] = [
      ...Array(e.registrations.confirmed).fill(RegistrationStatus.CONFIRMED),
      ...Array(e.registrations.waitlist).fill(RegistrationStatus.WAITLIST),
      ...Array(e.registrations.cancelled).fill(RegistrationStatus.CANCELLED),
    ];

    for (let i = 0; i < plan.length; i++) {
      const person = attendee(attendeeIdx++);
      const status = plan[i];
      const ticketTypeId = ticketIds[i % ticketIds.length];
      const code = stableCode(e.slug, person.email);
      const createdAt = new Date(Math.min(registrationDeadline.getTime(), Date.now()) - (plan.length - i) * 6 * HOUR);
      const shouldCheckIn = status === RegistrationStatus.CONFIRMED && i < e.registrations.checkedIn;
      const checkInBase =
        startAt.getTime() <= Date.now()
          ? startAt.getTime() - 30 * 60 * 1000
          : dayAt(-1, e.startHour).getTime();
      const checkedInAt = shouldCheckIn ? new Date(checkInBase + i * 3 * 60 * 1000) : null;

      const reg = await prisma.registration.upsert({
        where: { eventId_email: { eventId: event.id, email: person.email } },
        update: { ...person, ticketTypeId, status, checkedInAt },
        create: { eventId: event.id, ticketTypeId, ...person, status, code, createdAt, checkedInAt },
      });
      totalRegs++;

      if (checkedInAt) {
        await prisma.checkIn.upsert({
          where: { registrationId: reg.id },
          update: { checkedAt: checkedInAt, staffId: staffForCheckin },
          create: { registrationId: reg.id, staffId: staffForCheckin, checkedAt: checkedInAt },
        });
        totalCheckins++;
      }
    }
  }

  // Audit log: chỉ ghi một lần
  const seeded = await prisma.auditLog.findFirst({ where: { action: "SEED_DATABASE" } });
  if (!seeded) {
    await prisma.auditLog.create({
      data: {
        userId: users["admin@enterprise.vn"].id,
        action: "SEED_DATABASE",
        entity: "System",
        entityId: "seed",
        meta: JSON.stringify({ message: "Khởi tạo dữ liệu mẫu thành công" }),
      },
    });
  }

  console.log(
    `✅ Seed hoàn tất: ${USERS.length} người dùng, ${VENUES.length} địa điểm, ${EVENTS.length} sự kiện, ` +
      `${SPEAKERS.length} diễn giả, ${ORGANIZATIONS.length} nhà tài trợ, ${totalRegs} đăng ký, ${totalCheckins} check-in.`
  );
}

main()
  .catch((e) => {
    console.error("❌ Lỗi seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
