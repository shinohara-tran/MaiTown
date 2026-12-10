// Chép phiên bản dữ liệu mới nhất từ data/published (pipeline xuất) sang public/data để chạy thử.
// Bản công khai đọc từ nhánh data (docs/decisions/03), không từ thư mục này.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const src = join(root, "data", "published");
const out = join(root, "web", "public", "data");
if (!existsSync(join(src, "latest.json"))) {
  console.warn("Chưa có data/published/latest.json: chạy `python -m pipeline.run` trước.");
  process.exit(0);
}
const latest = JSON.parse(readFileSync(join(src, "latest.json"), "utf8"));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(src, latest.version), join(out, latest.version), { recursive: true });
writeFileSync(join(out, "latest.json"), JSON.stringify(latest));
console.log(`Đã chép ${latest.version} vào web/public/data`);
