"""Mô hình dữ liệu xuất cho web (GIAI-DOAN-1.md mục 6).

Mọi giá trị hiển thị đều bọc trong Sourced: không có nguồn và ngày kiểm tra thì không tạo được.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

T = TypeVar("T")

TAX_ID_RE = re.compile(r"^\d{10}(-\d{3})?$")  # 10 số, hoặc 13 số viết dạng 0101234567-001


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class Sourced(Strict, Generic[T]):
    value: T
    source_url: str
    source_name: str
    published_at: date | None = None
    checked_at: date

    @field_validator("source_url")
    @classmethod
    def _http(cls, v: str) -> str:
        if not v.startswith(("http://", "https://")):
            raise ValueError(f"source_url phải là http/https: {v!r}")
        return v

    @field_validator("source_name")
    @classmethod
    def _named(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("thiếu source_name")
        return v


EntityType = Literal["listed_company", "company", "household_business", "unknown"]
TaxStatus = Literal["active", "suspended", "not_at_address", "closed", "other"]
Category = Literal["gym", "language_center", "beauty_spa", "other_prepaid"]

FINANCIAL_METRICS = (
    "total_assets",
    "total_liabilities",
    "equity",
    "revenue",
    "net_income",
    "operating_cash_flow",
    "cash",
    "current_assets",
    "current_liabilities",
    # các tầng trong thân nhà (mục 10.1); "tài sản khác" = tổng trừ các tầng
    "receivables",
    "inventories",
    "fixed_assets",
)


class Financials(Strict):
    period: str  # "2025", "2026Q3"
    report_type: Literal["annual_audited", "quarterly", "semiannual_reviewed"]
    consolidated: bool
    total_assets: Sourced[int]
    total_liabilities: Sourced[int]
    equity: Sourced[int]
    revenue: Sourced[int]
    net_income: Sourced[int]
    operating_cash_flow: Sourced[int]
    cash: Sourced[int]
    current_assets: Sourced[int]
    current_liabilities: Sourced[int]
    receivables: Sourced[int]
    inventories: Sourced[int]
    fixed_assets: Sourced[int]

    @model_validator(mode="after")
    def _balance(self) -> Financials:
        # GIAI-DOAN-1.md mục 9.1: tổng tài sản ≈ nợ + vốn, lệch tối đa 0,5%
        a, l, e = self.total_assets.value, self.total_liabilities.value, self.equity.value
        if a <= 0 or abs(a - (l + e)) > 0.005 * a:
            raise ValueError(f"{self.period}: tổng tài sản {a:,} ≠ nợ {l:,} + vốn {e:,}")
        # docs/decisions/11: bắt lỗi chép nhầm dòng
        v = lambda m: getattr(self, m).value
        if v("current_liabilities") > l:
            raise ValueError(f"{self.period}: nợ ngắn hạn (310) lớn hơn nợ phải trả (300)")
        if v("current_assets") > a:
            raise ValueError(f"{self.period}: tài sản ngắn hạn (100) lớn hơn tổng tài sản (270)")
        if v("cash") + v("receivables") + v("inventories") > v("current_assets"):
            raise ValueError(f"{self.period}: tiền (110) + phải thu (130) + tồn kho (140) lớn hơn tài sản ngắn hạn (100)")
        return self


class Reason(Strict):
    """Một điều kiện đã kích hoạt, hiện thành một dòng trên thẻ cảnh báo (mục 7.2)."""
    code: str  # tên luật, ví dụ si_debt_listed, entity_not_identified
    level: Literal["red", "yellow"]
    text_vi: str
    on: date | None = None  # ngày của sự kiện (công bố, thành lập, kiểm tra)
    source_url: str | None = None
    source_name: str | None = None


class Alert(Strict):
    level: Literal["red", "yellow", "green"]
    reasons: list[Reason] = []
    data_coverage: float  # 0–1, mục 8.3: quyết định độ dày sương mù


class Entity(Strict):
    id: str
    tax_id: str
    legal_name: Sourced[str]
    entity_type: EntityType
    founded_on: Sourced[date] | None = None
    registered_address: Sourced[str] | None = None
    tax_status: Sourced[TaxStatus] | None = None
    stock_ticker: str | None = None
    financials: list[Financials] = []
    alert: Alert | None = None  # pipeline/alerts.py điền, nhập tay không có

    @field_validator("tax_id")
    @classmethod
    def _tax_id(cls, v: str) -> str:
        if not TAX_ID_RE.match(v):
            raise ValueError(f"mã số thuế sai định dạng: {v!r}")
        return v

    @model_validator(mode="after")
    def _id(self) -> Entity:
        if self.id != f"mst-{self.tax_id}":
            raise ValueError(f"id phải là mst-<mã số thuế>: {self.id!r}")
        return self


class Place(Strict):
    id: str  # osm-<loại>-<id> hoặc manual-<số>
    display_name: str
    category: Category
    address: str | None = None
    ward: str | None = None
    district: str | None = None
    lat: float
    lon: float
    entity_id: str | None = None  # chỉ có khi ghép chắc (manual hoặc auto)
    match: Match | None = None
    alert: Alert | None = None
    osm_attribution: bool = False
    source_url: str | None = None  # cơ sở nhập tay: nguồn chứng minh cơ sở tồn tại


class Match(Strict):
    # manual: Hoàng nhập, luôn thắng · auto: ghép tự động chắc chắn · candidate: chưa chắc, hỏi người dùng (mục 8.2)
    # none: Hoàng xác nhận là không xác định được pháp nhân
    method: Literal["manual", "auto", "candidate", "none"]
    entity_id: str | None = None
    confidence: float
    evidence: list[str] = []


SignalType = Literal["tax_debt_listed", "social_insurance_debt_listed", "tax_status_changed", "branch_closure_news",
                     "wage_arrears_news", "member_dispute_news", "young_entity", "entity_not_identified", "data_stale"]


class Signal(Strict):
    """GIAI-DOAN-1.md mục 6.5. Tín hiệu luôn có nguồn; câu tóm tắt trung tính, không kết luận."""
    id: str
    entity_id: str
    type: SignalType
    severity: Literal["red", "yellow", "info"]
    amount: int | None = None  # đồng
    published_at: date | None = None
    detected_at: date
    expires_at: date | None = None
    source_url: str
    source_name: str
    summary_vi: str

    _http = field_validator("source_url")(Sourced._http.__func__)


Place.model_rebuild()
