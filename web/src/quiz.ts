// Câu hỏi màn Học (luồng C): mỗi câu dạy một khái niệm, đáp án và con số lấy từ báo cáo tài chính thật.
import { type Entity, type Metric, latestFinancials } from "./data";
import { money, pct } from "./text";

export const CONCEPTS = {
  total_assets: "Tổng tài sản",
  total_liabilities: "Nợ phải trả",
  debt_ratio: "Tỷ lệ nợ trên tài sản",
  equity: "Vốn chủ sở hữu",
  net_income: "Lợi nhuận sau thuế",
  operating_cash_flow: "Dòng tiền kinh doanh",
} as const;
export type Concept = keyof typeof CONCEPTS;

export interface Question {
  concept: Concept;
  entities: Entity[];
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
  metrics: Metric[];
}

const v = (e: Entity, k: Metric) => latestFinancials(e)![k].value;
const label = (e: Entity) => e.stock_ticker ?? e.legal_name.value;

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Câu có một đáp án đúng ở vị trí 0 trước khi trộn. */
function mcq(concept: Concept, e: Entity, prompt: string, options: string[], explain: string, metrics: Metric[], rand: () => number): Question {
  const order = shuffle(options.map((_, i) => i), rand);
  return { concept, entities: [e], prompt, options: order.map((i) => options[i]), answer: order.indexOf(0), explain, metrics };
}

export function makeQuestion(concept: Concept, pool: Entity[], rand: () => number = Math.random): Question | null {
  const ok = pool.filter((e) => latestFinancials(e));
  if (!ok.length) return null;
  const e = ok[Math.floor(rand() * ok.length)];
  switch (concept) {
    case "total_assets": {
      const other = shuffle(ok.filter((x) => { const r = v(x, "total_assets") / v(e, "total_assets"); return r > 3 || r < 1 / 3; }), rand)[0];
      if (!other) return null;
      const pair = rand() < 0.5 ? [e, other] : [other, e];
      const bigger = v(pair[0], "total_assets") > v(pair[1], "total_assets") ? 0 : 1;
      return {
        concept, entities: pair, metrics: ["total_assets"], answer: bigger,
        prompt: "Nhà nào đang nắm giữ nhiều tài sản hơn?",
        options: ["Nhà bên trái", "Nhà bên phải"],
        explain: `Chiều cao ngôi nhà là tổng tài sản: tiền, hàng hoá, máy móc, nhà xưởng, khoản người khác còn nợ công ty. Nhà trái là ${label(pair[0])} với ${money(v(pair[0], "total_assets"))}, nhà phải là ${label(pair[1])} với ${money(v(pair[1], "total_assets"))}. Nhà được vẽ theo thang log, nên chênh 10 lần vẫn không cao gấp 10.`,
      };
    }
    case "total_liabilities":
      return mcq(concept, e, "Móng nhà, khối đá dưới chân, là gì?",
        ["Tiền công ty đi vay và tiền chưa trả cho người khác", "Tiền lãi công ty làm ra năm nay", "Tiền mặt công ty đang giữ"],
        `Móng là nợ phải trả: vay ngân hàng, tiền chưa trả nhà cung cấp, cả tiền khách đã trả trước mà công ty chưa làm dịch vụ. Công ty này đang nợ ${money(v(e, "total_liabilities"))}.`,
        ["total_liabilities"], rand);
    case "debt_ratio": {
      const r = v(e, "total_liabilities") / v(e, "total_assets");
      return {
        concept, entities: [e], metrics: ["total_liabilities", "total_assets"], answer: r >= 0.5 ? 1 : 0,
        prompt: "So với thân nhà, móng nhà này dày hay mỏng?",
        options: ["Mỏng: nợ chưa tới một nửa tài sản", "Dày: nợ từ một nửa tài sản trở lên"],
        explain: `Nợ bằng ${pct(r)} tài sản (${money(v(e, "total_liabilities"))} trên ${money(v(e, "total_assets"))}). Nợ nhiều chưa chắc xấu, nhưng khi kinh doanh chậm lại, công ty nợ nhiều dễ thiếu tiền trả hơn. Móng nứt khi nợ quá 70% tài sản.`,
      };
    }
    case "equity":
      return mcq(concept, e, "Phần thân nhà nằm trên móng thuộc về ai?",
        ["Chủ công ty (các cổ đông)", "Ngân hàng cho công ty vay", "Khách hàng đã trả tiền trước"],
        `Vốn chủ sở hữu bằng tài sản trừ nợ: phần thật sự của chủ công ty, ở đây là ${money(v(e, "equity"))}. Tiền khách trả trước không thuộc về chủ: đó là nợ, vì công ty còn phải làm dịch vụ cho khách.`,
        ["equity"], rand);
    case "net_income": {
      const p = v(e, "net_income");
      return {
        concept, entities: [e], metrics: ["net_income", "revenue"], answer: p > 0 ? 0 : 1,
        prompt: "Đèn trên mái nhà này đang sáng hay tắt?",
        options: ["Sáng: năm vừa rồi có lãi", "Tắt: năm vừa rồi bị lỗ"],
        explain: `Đèn mái là lợi nhuận sau thuế, phần còn lại sau khi trừ mọi chi phí và thuế. Công ty này ${p > 0 ? "lãi" : "lỗ"} ${money(Math.abs(p))} trên doanh thu ${money(v(e, "revenue"))}. Đèn càng sáng khi phần lãi trên mỗi đồng doanh thu càng lớn.`,
      };
    }
    case "operating_cash_flow": {
      const c = v(e, "operating_cash_flow");
      return {
        concept, entities: [e], metrics: ["operating_cash_flow", "net_income"], answer: c > 0 ? 0 : 1,
        prompt: "Các dải cửa sổ của nhà này đang sáng hay tối?",
        options: ["Sáng: kinh doanh thu về tiền mặt", "Tối: kinh doanh tiêu nhiều tiền mặt hơn thu về"],
        explain: `Cửa sổ là dòng tiền kinh doanh: tiền mặt thật sự vào ra từ việc bán hàng, làm dịch vụ, ở đây là ${money(c)}. Có lãi trên sổ sách chưa chắc có tiền mặt, ví dụ khi khách còn nợ. Nơi bán gói trả trước thường có tiền mặt nhiều trước, chi phí đến sau.`,
      };
    }
  }
}
