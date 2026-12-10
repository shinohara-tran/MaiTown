// Mọi câu chữ người dùng thấy. Câu ngắn, lời thường, không doạ.
import type { Category, Level, Metric } from "./data";

export const LEVEL: Record<Level, { label: string; tree: string; summary: string }> = {
  green: {
    label: "Chưa thấy tín hiệu xấu",
    tree: "Hoa nở",
    summary: "Trong các nguồn công khai đã đọc, chưa thấy dấu hiệu đáng lo. Vẫn nên đọc kỹ hợp đồng trước khi trả.",
  },
  yellow: {
    label: "Cẩn thận",
    tree: "Còn nụ, có sương",
    summary: "Có điều chưa rõ hoặc còn thiếu thông tin. Nếu trả trước, chọn gói ngắn.",
  },
  red: {
    label: "Đừng trả trước lúc này",
    tree: "Rụng cánh",
    summary: "Có tín hiệu xấu từ nguồn chính thức. Chưa nên trả trước cho nơi này.",
  },
};

export const CATEGORY: Record<Category | "listed", string> = {
  gym: "Phòng gym",
  language_center: "Trung tâm ngoại ngữ",
  beauty_spa: "Spa, thẩm mỹ",
  other_prepaid: "Dịch vụ trả trước",
  listed: "Công ty niêm yết",
};

export const ADVICE: Record<Level, string[]> = {
  red: [
    "Chưa trả trước. Nếu vẫn muốn dùng, trả theo buổi hoặc theo tháng.",
    "Nếu đã trả: giữ hợp đồng, hoá đơn, tin nhắn xác nhận gói và số buổi còn lại.",
    "Hỏi thẳng cơ sở về tín hiệu ở trên và xin câu trả lời bằng văn bản.",
    "Nếu cơ sở đóng cửa, gửi đơn tới cơ quan bảo vệ người tiêu dùng kèm các giấy tờ đã giữ.",
  ],
  yellow: [
    "Chọn gói ngắn nhất có thể, tránh gói nhiều năm dù được giảm giá sâu.",
    "Đối chiếu tên công ty và mã số thuế trên hợp đồng với thông tin ở đây.",
    "Đọc kỹ điều khoản hoàn tiền và bảo lưu trước khi ký.",
  ],
  green: [
    "Chưa thấy tín hiệu xấu không có nghĩa là chắc chắn an toàn.",
    "Vẫn nên đối chiếu tên công ty trên hợp đồng và hỏi điều khoản hoàn tiền.",
    "Bấm Theo dõi để biết ngay khi nơi này có tín hiệu mới.",
  ],
};

export const QUESTIONS = [
  "Hợp đồng ký với công ty nào, mã số thuế bao nhiêu?",
  "Nếu cơ sở đóng cửa hoặc chuyển đi, phần tiền chưa dùng được hoàn thế nào?",
  "Gói có được bảo lưu, chuyển nhượng cho người khác không?",
];

export const METRIC_TEXT: Partial<Record<Metric, { name: string; plain: string; part: string }>> = {
  total_assets: { name: "Tổng tài sản", plain: "Công ty đang nắm giữ bao nhiêu thứ có giá trị.", part: "Chiều cao ngôi nhà" },
  total_liabilities: { name: "Nợ phải trả", plain: "Tiền đi vay và tiền chưa trả cho người khác.", part: "Móng nhà" },
  equity: { name: "Vốn chủ sở hữu", plain: "Phần thật sự thuộc về chủ công ty.", part: "Thân nhà trên móng" },
  net_income: { name: "Lợi nhuận sau thuế", plain: "Năm vừa rồi công ty lãi hay lỗ.", part: "Đèn mái" },
  operating_cash_flow: { name: "Dòng tiền kinh doanh", plain: "Tiền mặt thật sự chảy vào từ việc bán hàng, làm dịch vụ.", part: "Cửa sổ" },
  revenue: { name: "Doanh thu thuần", plain: "Tổng tiền bán hàng và dịch vụ trong năm.", part: "" },
};

export const LAYERS = [
  { key: "fixed_assets", name: "Tài sản cố định", color: "#CDBB98" },
  { key: "inventories", name: "Hàng tồn kho", color: "#FFB48C" },
  { key: "receivables", name: "Phải thu", color: "#B7A4F5" },
  { key: "cash", name: "Tiền", color: "#7ADBC3" },
  { key: "other", name: "Tài sản khác", color: "#FBEBCB" },
] as const;

export const TAX_STATUS: Record<string, string> = {
  active: "Đang hoạt động",
  suspended: "Tạm ngừng kinh doanh",
  closed: "Ngừng hoạt động",
  not_at_address: "Không hoạt động tại địa chỉ đã đăng ký",
};

const vnd = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
const vnd1 = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export function money(v: number): string {
  const a = Math.abs(v), sign = v < 0 ? "âm " : "";
  if (a >= 1e9) return `${sign}${(a >= 1e11 ? vnd : vnd1).format(a / 1e9)} tỷ đồng`;
  if (a >= 1e6) return `${sign}${vnd.format(a / 1e6)} triệu đồng`;
  return `${sign}${vnd.format(a)} đồng`;
}

export function day(iso?: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
