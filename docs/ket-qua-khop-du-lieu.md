# Kết quả đối chiếu số liệu báo cáo tài chính

Sinh bởi `python -m pipeline.verify_financials`. Mỗi con số trong `pipeline/manual/financials.csv` được tìm trên đúng trang PDF mà link nguồn dẫn tới.

- **Tự động:** tìm số trong chữ của trang. Chỉ tin được với PDF có chữ gốc; phần lớn báo cáo là bản scan, có file kèm chữ OCR sai số.
- **So tay:** với số không tự khớp, đọc ảnh trang và ghi kết quả vào `pipeline/manual/financials_checked.csv`. Kết quả so tay mất hiệu lực khi giá trị trong `financials.csv` đổi.
- So với file gốc lưu ở `data/raw/bctc/` (không đưa lên GitHub). Số trang giả định file gốc giống file ở link nguồn.

Tổng 504 con số: Bản scan, cần so tay 314; Khớp 40; Khớp (so tay 2026-12-10) 138; Khớp (so tay 2026-12-18) 12.

| Công ty | Chỉ tiêu | Trang | Giá trị (đồng) | Kết quả |
| --- | --- | --- | ---: | --- |
| Tập đoàn Xăng dầu Việt Nam | `total_assets` | 7 | 85.855.397.411.812 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `total_liabilities` | 8 | 56.293.654.583.191 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `equity` | 9 | 29.561.742.828.621 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `revenue` | 10 | 309.874.515.169.939 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `net_income` | 10 | 3.026.744.562.818 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `operating_cash_flow` | 12 | 3.990.368.093.758 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `cash` | 6 | 10.675.798.547.805 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `current_assets` | 6 | 59.561.171.811.187 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `current_liabilities` | 8 | 55.354.328.118.906 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `receivables` | 6 | 15.969.900.845.614 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `inventories` | 6 | 13.861.852.856.196 | Bản scan. cần so tay |
| Tập đoàn Xăng dầu Việt Nam | `fixed_assets` | 7 | 14.485.935.784.835 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `total_assets` | 8 | 73.174.881.280.887 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `total_liabilities` | 9 | 66.445.216.324.312 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `equity` | 9 | 6.729.664.956.575 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `revenue` | 10 | 121.206.881.775.022 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `net_income` | 10 | 7.607.322.697.905 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `operating_cash_flow` | 11 | 12.277.545.003.076 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `cash` | 7 | 9.895.757.265.015 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `current_assets` | 7 | 32.050.584.150.286 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `current_liabilities` | 9 | 56.433.407.840.658 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `receivables` | 7 | 9.427.424.000.127 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `inventories` | 7 | 3.795.531.249.840 | Bản scan. cần so tay |
| Tổng Công ty Hàng không Việt Nam - CTCP | `fixed_assets` | 8 | 25.164.358.044.676 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `total_assets` | 9 | 2.322.602.816.583 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `total_liabilities` | 10 | 636.316.564.504 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `equity` | 10 | 1.686.286.252.079 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `revenue` | 11 | 2.657.210.307.728 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `net_income` | 11 | 278.366.102.167 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `operating_cash_flow` | 13 | 282.965.221.133 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `cash` | 8 | 175.952.242.209 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `current_assets` | 8 | 1.745.129.013.587 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `current_liabilities` | 10 | 633.384.596.910 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `receivables` | 8 | 426.796.259.362 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `inventories` | 8 | 562.573.892.788 | Bản scan. cần so tay |
| Công ty Cổ phần Traphaco | `fixed_assets` | 9 | 462.292.550.032 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `total_assets` | 10 | 1.118.622.625.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `total_liabilities` | 11 | 967.133.690.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `equity` | 12 | 151.488.935.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `revenue` | 13 | 331.837.561.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `net_income` | 13 | 11.064.814.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `operating_cash_flow` | 15 | 69.244.889.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `cash` | 9 | 73.542.242.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `current_assets` | 9 | 658.772.464.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `current_liabilities` | 11 | 587.454.564.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `receivables` | 9 | 267.209.963.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `inventories` | 9 | 201.580.276.000.000 | Bản scan. cần so tay |
| Tập đoàn Vingroup – Công ty CP | `fixed_assets` | 10 | 195.394.144.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `total_assets` | 8 | 8.136.142.824.220 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `total_liabilities` | 9 | 4.737.464.283.749 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `equity` | 9 | 3.398.678.540.471 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `revenue` | 10 | 6.359.556.546.795 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `net_income` | 10 | 361.133.223.561 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `operating_cash_flow` | 11 | 1.467.733.699.937 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `cash` | 8 | 1.851.247.945.631 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `current_assets` | 8 | 7.432.677.418.184 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `current_liabilities` | 9 | 4.736.626.797.355 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `receivables` | 8 | 3.146.079.559.848 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `inventories` | 8 | 2.231.886.163.512 | Bản scan. cần so tay |
| Công ty Cổ phần Bóng đèn Phích nước Rạng Đông | `fixed_assets` | 8 | 369.649.784.253 | Bản scan. cần so tay |
| VGI | `total_assets` | 8 | 81.510.550.856.141 | Bản scan. cần so tay |
| VGI | `total_liabilities` | 9 | 38.672.356.541.926 | Bản scan. cần so tay |
| VGI | `equity` | 9 | 42.838.194.314.215 | Bản scan. cần so tay |
| VGI | `revenue` | 10 | 44.271.363.552.131 | Bản scan. cần so tay |
| VGI | `net_income` | 10 | 11.250.623.140.929 | Bản scan. cần so tay |
| VGI | `operating_cash_flow` | 11 | 16.963.695.265.810 | Bản scan. cần so tay |
| VGI | `cash` | 7 | 18.198.061.053.654 | Bản scan. cần so tay |
| VGI | `current_assets` | 7 | 58.015.996.839.126 | Bản scan. cần so tay |
| VGI | `current_liabilities` | 9 | 32.499.159.856.529 | Bản scan. cần so tay |
| VGI | `receivables` | 7 | 6.493.875.504.868 | Bản scan. cần so tay |
| VGI | `inventories` | 7 | 5.161.470.525.873 | Bản scan. cần so tay |
| VGI | `fixed_assets` | 8 | 16.032.868.126.839 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `total_assets` | 15 | 787.857.267.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `total_liabilities` | 16 | 538.640.560.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `equity` | 17 | 249.216.707.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `revenue` | 18 | 153.270.923.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `net_income` | 18 | 43.334.776.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `operating_cash_flow` | 20 | 41.189.141.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `cash` | 14 | 49.961.891.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `current_assets` | 14 | 496.890.087.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `current_liabilities` | 16 | 343.090.159.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `receivables` | 14 | 219.949.950.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `inventories` | 14 | 131.414.569.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinhomes | `fixed_assets` | 15 | 22.356.422.000.000 | Bản scan. cần so tay |
| VTP | `total_assets` | 8 | 7.518.675.499.825 | Bản scan. cần so tay |
| VTP | `total_liabilities` | 9 | 5.750.465.769.030 | Bản scan. cần so tay |
| VTP | `equity` | 9 | 1.768.209.730.795 | Bản scan. cần so tay |
| VTP | `revenue` | 10 | 20.574.073.291.686 | Bản scan. cần so tay |
| VTP | `net_income` | 10 | 404.894.289.496 | Bản scan. cần so tay |
| VTP | `operating_cash_flow` | 11 | 761.724.836.058 | Bản scan. cần so tay |
| VTP | `cash` | 8 | 349.825.537.243 | Bản scan. cần so tay |
| VTP | `current_assets` | 8 | 5.680.154.668.779 | Bản scan. cần so tay |
| VTP | `current_liabilities` | 9 | 5.211.678.981.607 | Bản scan. cần so tay |
| VTP | `receivables` | 8 | 2.643.490.851.490 | Bản scan. cần so tay |
| VTP | `inventories` | 8 | 152.682.505.246 | Bản scan. cần so tay |
| VTP | `fixed_assets` | 8 | 1.062.460.728.659 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `total_assets` | 8 | 61.279.149.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `total_liabilities` | 9 | 12.910.946.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `equity` | 10 | 48.368.203.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `revenue` | 11 | 8.837.380.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `net_income` | 11 | 6.445.924.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `operating_cash_flow` | 12 | -3.262.205.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `cash` | 7 | 4.434.617.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `current_assets` | 7 | 7.961.052.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `current_liabilities` | 9 | 5.173.857.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `receivables` | 7 | 2.885.735.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `inventories` | 7 | 236.158.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vincom Retail | `fixed_assets` | 8 | 273.087.000.000 | Bản scan. cần so tay |
| VSN | `total_assets` | 8 | 1.848.467.326.995 | Bản scan. cần so tay |
| VSN | `total_liabilities` | 9 | 571.577.013.725 | Bản scan. cần so tay |
| VSN | `equity` | 9 | 1.276.890.313.270 | Bản scan. cần so tay |
| VSN | `revenue` | 10 | 2.921.564.330.676 | Bản scan. cần so tay |
| VSN | `net_income` | 10 | 82.056.434.331 | Bản scan. cần so tay |
| VSN | `operating_cash_flow` | 11 | -167.609.353.223 | Bản scan. cần so tay |
| VSN | `cash` | 8 | 379.367.896.793 | Bản scan. cần so tay |
| VSN | `current_assets` | 8 | 1.462.613.936.887 | Bản scan. cần so tay |
| VSN | `current_liabilities` | 9 | 567.348.662.985 | Bản scan. cần so tay |
| VSN | `receivables` | 8 | 155.869.208.970 | Bản scan. cần so tay |
| VSN | `inventories` | 8 | 457.926.674.242 | Bản scan. cần so tay |
| VSN | `fixed_assets` | 8 | 342.837.052.493 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `total_assets` | 9 | 1.131.453.375.892 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `total_liabilities` | 10 | 351.357.516.596 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `equity` | 10 | 780.095.859.296 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `revenue` | 11 | 919.754.155.055 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `net_income` | 11 | 4.867.704.912 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `operating_cash_flow` | 12 | 75.946.224.806 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `cash` | 9 | 38.354.824.229 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `current_assets` | 9 | 727.056.650.656 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `current_liabilities` | 10 | 347.713.131.456 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `receivables` | 9 | 269.943.000.008 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `inventories` | 9 | 296.781.789.775 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Điện Quang | `fixed_assets` | 9 | 284.801.113.710 | Bản scan. cần so tay |
| NVL | `revenue` | 17 | 6.965.748.286.065 | Bản scan. cần so tay |
| NVL | `net_income` | 17 | 1.861.407.508.211 | Bản scan. cần so tay |
| BMP | `total_assets` | 8 | 3.378.833.589.624 | Bản scan. cần so tay |
| BMP | `total_liabilities` | 9 | 501.375.767.445 | Bản scan. cần so tay |
| BMP | `equity` | 9 | 2.877.457.822.179 | Bản scan. cần so tay |
| BMP | `revenue` | 11 | 5.509.577.971.238 | Bản scan. cần so tay |
| BMP | `net_income` | 11 | 1.228.735.173.562 | Bản scan. cần so tay |
| BMP | `operating_cash_flow` | 12 | 1.218.889.664.898 | Bản scan. cần so tay |
| BMP | `cash` | 7 | 297.407.970.324 | Bản scan. cần so tay |
| BMP | `current_assets` | 7 | 2.758.363.782.639 | Bản scan. cần so tay |
| BMP | `current_liabilities` | 9 | 483.661.960.403 | Bản scan. cần so tay |
| BMP | `receivables` | 7 | 129.176.827.955 | Bản scan. cần so tay |
| BMP | `inventories` | 7 | 524.731.511.069 | Bản scan. cần so tay |
| BMP | `fixed_assets` | 8 | 266.433.974.341 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `total_assets` | 8 | 11.259.354.886.919 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `total_liabilities` | 9 | 7.786.988.527.374 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `equity` | 9 | 3.472.366.359.545 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `revenue` | 10 | 26.631.545.770.247 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `net_income` | 10 | 554.897.159.618 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `operating_cash_flow` | 12 | -42.388.528.779 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `cash` | 7 | 1.742.001.985.979 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `current_assets` | 7 | 10.704.379.520.381 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `current_liabilities` | 9 | 7.782.454.897.947 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `receivables` | 7 | 3.516.745.328.931 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `inventories` | 7 | 4.436.217.717.740 | Bản scan. cần so tay |
| Công ty Cổ phần Thế Giới Số | `fixed_assets` | 8 | 126.862.978.181 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `total_assets` | 8 | 38.014.588.960.817 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `total_liabilities` | 9 | 17.132.079.498.590 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `equity` | 9 | 20.882.509.462.227 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `revenue` | 10 | 4.191.885.173.894 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `net_income` | 10 | 594.823.003.482 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `operating_cash_flow` | 11 | 1.389.860.909.258 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `cash` | 7 | 3.391.086.654.285 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `current_assets` | 7 | 33.913.372.104.043 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `current_liabilities` | 9 | 14.290.960.009.735 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `receivables` | 7 | 14.168.957.829.295 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `inventories` | 7 | 15.657.589.363.782 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn Đất Xanh | `fixed_assets` | 8 | 376.791.507.898 | Bản scan. cần so tay |
| DPM | `total_assets` | 8 | 17.776.328.981.155 | Bản scan. cần so tay |
| DPM | `total_liabilities` | 9 | 6.243.792.135.165 | Bản scan. cần so tay |
| DPM | `equity` | 10 | 11.532.536.845.990 | Bản scan. cần so tay |
| DPM | `revenue` | 11 | 16.564.377.832.011 | Bản scan. cần so tay |
| DPM | `net_income` | 11 | 1.095.006.518.479 | Bản scan. cần so tay |
| DPM | `operating_cash_flow` | 12 | -1.781.033.031.794 | Bản scan. cần so tay |
| DPM | `cash` | 7 | 1.168.353.223.865 | Bản scan. cần so tay |
| DPM | `current_assets` | 7 | 14.509.456.783.696 | Bản scan. cần so tay |
| DPM | `current_liabilities` | 9 | 6.028.505.903.383 | Bản scan. cần so tay |
| DPM | `receivables` | 7 | 1.389.626.061.631 | Bản scan. cần so tay |
| DPM | `inventories` | 7 | 3.433.708.262.496 | Bản scan. cần so tay |
| DPM | `fixed_assets` | 8 | 2.462.684.039.239 | Bản scan. cần so tay |
| CTD | `total_assets` | 10 | 29.701.487.775.326 | Bản scan. cần so tay |
| CTD | `total_liabilities` | 11 | 20.736.323.013.125 | Bản scan. cần so tay |
| CTD | `equity` | 12 | 8.965.164.762.201 | Bản scan. cần so tay |
| CTD | `revenue` | 13 | 24.884.531.092.428 | Bản scan. cần so tay |
| CTD | `net_income` | 13 | 456.211.888.815 | Bản scan. cần so tay |
| CTD | `operating_cash_flow` | 15 | -1.153.594.513.044 | Bản scan. cần so tay |
| CTD | `cash` | 9 | 2.712.312.888.753 | Bản scan. cần so tay |
| CTD | `current_assets` | 9 | 27.963.158.562.687 | Bản scan. cần so tay |
| CTD | `current_liabilities` | 11 | 20.683.693.565.533 | Bản scan. cần so tay |
| CTD | `receivables` | 9 | 15.870.362.534.004 | Bản scan. cần so tay |
| CTD | `inventories` | 9 | 5.964.211.881.956 | Bản scan. cần so tay |
| CTD | `fixed_assets` | 10 | 441.710.622.767 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `total_assets` | 8 | 11.352.254.039.576 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `total_liabilities` | 9 | 10.462.019.973.268 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `equity` | 9 | 890.234.066.308 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `revenue` | 10 | 10.894.374.210.277 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `net_income` | 10 | -325.984.545.132 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `operating_cash_flow` | 12 | 1.836.374.589.326 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `cash` | 8 | 4.805.681.306.540 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `current_assets` | 8 | 7.520.370.646.307 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `current_liabilities` | 9 | 8.014.617.533.597 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `receivables` | 8 | 1.192.780.445.850 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `inventories` | 8 | 89.726.910.471 | Bản scan. cần so tay |
| Công ty Cổ phần Tập đoàn VNG | `fixed_assets` | 8 | 2.464.341.061.494 | Bản scan. cần so tay |
| OIL | `total_assets` | 9 | 45.610.229.861.415 | Bản scan. cần so tay |
| OIL | `total_liabilities` | 10 | 34.055.115.033.846 | Bản scan. cần so tay |
| OIL | `equity` | 10 | 11.555.114.827.569 | Bản scan. cần so tay |
| OIL | `revenue` | 11 | 150.556.578.847.385 | Bản scan. cần so tay |
| OIL | `net_income` | 11 | 503.436.261.681 | Bản scan. cần so tay |
| OIL | `operating_cash_flow` | 12 | 910.073.097.498 | Bản scan. cần so tay |
| OIL | `cash` | 8 | 5.500.117.140.764 | Bản scan. cần so tay |
| OIL | `current_assets` | 8 | 38.937.992.400.304 | Bản scan. cần so tay |
| OIL | `current_liabilities` | 10 | 33.687.203.067.665 | Bản scan. cần so tay |
| OIL | `receivables` | 8 | 16.709.167.508.931 | Bản scan. cần so tay |
| OIL | `inventories` | 8 | 2.777.843.137.147 | Bản scan. cần so tay |
| OIL | `fixed_assets` | 9 | 3.701.417.142.785 | Bản scan. cần so tay |
| FRT | `total_assets` | 9 | 23.714.236.170.376 | Bản scan. cần so tay |
| FRT | `total_liabilities` | 10 | 18.575.165.477.143 | Bản scan. cần so tay |
| FRT | `equity` | 10 | 5.139.070.693.233 | Bản scan. cần so tay |
| FRT | `revenue` | 11 | 51.082.868.444.768 | Bản scan. cần so tay |
| FRT | `net_income` | 11 | 984.239.727.074 | Bản scan. cần so tay |
| FRT | `operating_cash_flow` | 12 | 2.747.326.553.034 | Bản scan. cần so tay |
| FRT | `cash` | 9 | 2.869.851.759.629 | Bản scan. cần so tay |
| FRT | `current_assets` | 9 | 21.787.052.185.671 | Bản scan. cần so tay |
| FRT | `current_liabilities` | 10 | 18.574.474.295.299 | Bản scan. cần so tay |
| FRT | `receivables` | 9 | 728.878.339.921 | Bản scan. cần so tay |
| FRT | `inventories` | 9 | 11.926.663.463.990 | Bản scan. cần so tay |
| FRT | `fixed_assets` | 9 | 1.574.317.843.107 | Bản scan. cần so tay |
| ACV | `total_assets` | 10 | 90.947.805.024.312 | Bản scan. cần so tay |
| ACV | `total_liabilities` | 11 | 22.001.615.801.771 | Bản scan. cần so tay |
| ACV | `equity` | 11 | 68.946.189.222.541 | Bản scan. cần so tay |
| ACV | `revenue` | 12 | 25.901.292.494.209 | Bản scan. cần so tay |
| ACV | `net_income` | 12 | 12.267.729.907.885 | Bản scan. cần so tay |
| ACV | `operating_cash_flow` | 13 | 16.734.705.439.484 | Bản scan. cần so tay |
| ACV | `cash` | 10 | 4.233.560.440.456 | Bản scan. cần so tay |
| ACV | `current_assets` | 10 | 26.833.820.090.838 | Bản scan. cần so tay |
| ACV | `current_liabilities` | 11 | 12.330.281.306.974 | Bản scan. cần so tay |
| ACV | `receivables` | 10 | 8.395.738.638.677 | Bản scan. cần so tay |
| ACV | `inventories` | 10 | 345.255.271.124 | Bản scan. cần so tay |
| ACV | `fixed_assets` | 10 | 25.442.350.046.590 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `total_assets` | 11 | 2.782.634.485.220 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `total_liabilities` | 12 | 476.112.306.329 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `equity` | 12 | 2.306.522.178.891 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `revenue` | 13 | 2.441.085.482.086 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `net_income` | 13 | 349.138.023.396 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `operating_cash_flow` | 14 | 54.171.220.017 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `cash` | 10 | 189.193.228.415 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `current_assets` | 10 | 1.507.411.305.624 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `current_liabilities` | 12 | 372.432.306.329 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `receivables` | 10 | 404.234.221.665 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `inventories` | 10 | 677.715.255.584 | Bản scan. cần so tay |
| Công ty Cổ phần Dược phẩm Imexpharm | `fixed_assets` | 11 | 781.042.692.828 | Bản scan. cần so tay |
| DHG | `total_assets` | 8 | 5.173.881.628.997 | Bản scan. cần so tay |
| DHG | `total_liabilities` | 9 | 1.036.616.453.045 | Bản scan. cần so tay |
| DHG | `equity` | 9 | 4.137.265.175.952 | Bản scan. cần so tay |
| DHG | `revenue` | 10 | 5.266.962.684.050 | Bản scan. cần so tay |
| DHG | `net_income` | 10 | 852.354.107.582 | Bản scan. cần so tay |
| DHG | `operating_cash_flow` | 11 | 1.212.967.705.385 | Bản scan. cần so tay |
| DHG | `cash` | 7 | 129.895.664.996 | Bản scan. cần so tay |
| DHG | `current_assets` | 7 | 3.888.768.378.369 | Bản scan. cần so tay |
| DHG | `current_liabilities` | 9 | 965.949.656.404 | Bản scan. cần so tay |
| DHG | `receivables` | 7 | 684.251.160.726 | Bản scan. cần so tay |
| DHG | `inventories` | 7 | 1.024.618.562.192 | Bản scan. cần so tay |
| DHG | `fixed_assets` | 8 | 1.142.828.934.460 | Bản scan. cần so tay |
| GAS | `total_assets` | 9 | 93.568.198.109.790 | Bản scan. cần so tay |
| GAS | `total_liabilities` | 10 | 25.914.808.991.853 | Bản scan. cần so tay |
| GAS | `equity` | 10 | 67.653.389.117.937 | Bản scan. cần so tay |
| GAS | `revenue` | 11 | 135.129.055.328.395 | Bản scan. cần so tay |
| GAS | `net_income` | 11 | 11.571.631.226.008 | Bản scan. cần so tay |
| GAS | `operating_cash_flow` | 12 | 13.040.237.870.138 | Bản scan. cần so tay |
| GAS | `cash` | 9 | 6.876.468.282.085 | Bản scan. cần so tay |
| GAS | `current_assets` | 9 | 69.902.465.635.326 | Bản scan. cần so tay |
| GAS | `current_liabilities` | 10 | 20.573.719.389.418 | Bản scan. cần so tay |
| GAS | `receivables` | 9 | 24.881.281.586.057 | Bản scan. cần so tay |
| GAS | `inventories` | 9 | 4.398.771.281.185 | Bản scan. cần so tay |
| GAS | `fixed_assets` | 9 | 15.950.791.009.155 | Bản scan. cần so tay |
| HSG | `total_assets` | 7 | 18.953.042.840.245 | Bản scan. cần so tay |
| HSG | `total_liabilities` | 8 | 7.614.415.050.988 | Bản scan. cần so tay |
| HSG | `equity` | 8 | 11.338.627.789.257 | Bản scan. cần so tay |
| HSG | `revenue` | 9 | 36.537.815.078.167 | Bản scan. cần so tay |
| HSG | `net_income` | 9 | 735.012.073.744 | Bản scan. cần so tay |
| HSG | `operating_cash_flow` | 10 | 3.685.175.430.885 | Bản scan. cần so tay |
| HSG | `cash` | 7 | 427.830.965.127 | Bản scan. cần so tay |
| HSG | `current_assets` | 7 | 11.715.671.714.140 | Bản scan. cần so tay |
| HSG | `current_liabilities` | 8 | 7.598.266.235.772 | Bản scan. cần so tay |
| HSG | `receivables` | 7 | 2.188.354.879.723 | Bản scan. cần so tay |
| HSG | `inventories` | 7 | 8.203.702.938.983 | Bản scan. cần so tay |
| HSG | `fixed_assets` | 7 | 4.121.684.812.556 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `total_assets` | 8 | 86.845.921.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `total_liabilities` | 9 | 50.248.105.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `equity` | 10 | 36.597.816.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `revenue` | 11 | 15.539.096.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `net_income` | 11 | 1.101.694.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `operating_cash_flow` | 12 | -1.399.892.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `cash` | 7 | 1.702.567.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `current_assets` | 7 | 27.738.615.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `current_liabilities` | 9 | 24.927.696.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `receivables` | 7 | 17.937.314.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `inventories` | 7 | 5.491.448.000.000 | Bản scan. cần so tay |
| Công ty Cổ phần Vinpearl | `fixed_assets` | 8 | 33.153.207.000.000 | Bản scan. cần so tay |
| HAG | `total_assets` | 8 | 26.381.628.496.000 | Bản scan. cần so tay |
| HAG | `total_liabilities` | 9 | 12.199.029.738.000 | Bản scan. cần so tay |
| HAG | `equity` | 9 | 14.182.598.758.000 | Bản scan. cần so tay |
| HAG | `revenue` | 10 | 7.432.274.242.000 | Bản scan. cần so tay |
| HAG | `net_income` | 10 | 2.240.151.385.000 | Bản scan. cần so tay |
| HAG | `operating_cash_flow` | 11 | 940.458.059.000 | Bản scan. cần so tay |
| HAG | `cash` | 8 | 679.528.813.000 | Bản scan. cần so tay |
| HAG | `current_assets` | 8 | 8.291.578.593.000 | Bản scan. cần so tay |
| HAG | `current_liabilities` | 9 | 10.119.380.225.000 | Bản scan. cần so tay |
| HAG | `receivables` | 8 | 6.764.930.046.000 | Bản scan. cần so tay |
| HAG | `inventories` | 8 | 769.272.018.000 | Bản scan. cần so tay |
| HAG | `fixed_assets` | 8 | 8.472.660.629.000 | Bản scan. cần so tay |
