# Phòng Kinh Doanh · VinFast SAMCO Bình Tân (trước đây: App Sale)

https://kinhdoanh.vinfastsamcobinhtan.com · bản **v1.18** (link cũ sale.vinfastsamcobinhtan.com tự chuyển sang)

## Kiến trúc
Giao diện (GitHub Pages) → Apps Script (link `/exec` trong `config.js`) → Google Sheet + Drive.
Code Apps Script (`.gs`) **không** để ở repo này; bản lưu nằm ở repo riêng tư `samco-apps-script`.
Dùng bộ chung `samco-core/v1`.

## Đường dẫn
| Link | Ai dùng | Nội dung |
|---|---|---|
| `/` | Sale (điện thoại) | Đăng nhập PIN 4 số · Bảo hiểm (từ v1.14 cavet cập nhật trên Sheet cavet) |
| `/quanly` | Giang (máy tính) | Bảo hiểm: tick xác nhận (v1.18) · Tái tục · Theo dõi cavet (đồng bộ Sheet cavet) · Nhập xe từ hóa đơn · Tờ trình |
| `/taituc` | Bên bảo hiểm (v1.15) | Tên người gọi + mã 4 số `PIN_TAI_TUC` · danh sách tái tục (chưa hết hạn) · gọi 1 chạm · bấm Gọi phải ghi kết quả (v1.16) |
| `/laithu` | link cũ | Tự chuyển sang Xe Demo |

## File
| File | Vai trò |
|---|---|
| `index.html`, `quanly.html`, `taituc.html` | Giao diện |
| `totrinh.js` | Tab Tờ trình của trang Quản lý |
| `config.js` | Link `/exec` của Apps Script |
| `version.json` | Số phiên bản hiện tại (app so sánh để báo "Đã có bản mới") |
| `icon.svg`, `icon-180.png` | Biểu tượng (trình duyệt, màn hình iPhone) |
| `laithu/index.html` | Trang chuyển hướng |
| `CNAME` | Tên miền |

## Google Sheet "PHÒNG KINH DOANH – DỮ LIỆU" (trước: APP SALE – DỮ LIỆU · không chia sẻ: có PIN, SĐT)
`XE` · `LOG_CAVET` · `BAO_HIEM` · `BH_CU` · `TAI_TUC` · `TAI_TUC_LOG` (nhật ký gọi, v1.16) · `_BangPhiBH` · `_DanhMuc` (nhân viên, PIN, SĐT cột G) · `_CauHinh` · báo cáo tháng `BC_BaoHiem_…` (`BC_Cavet_…` cũ, từ v1.14 không tạo nữa)

## Cập nhật
1. Sửa Apps Script → Lưu → Triển khai → Quản lý các bản triển khai → bút chì → **Phiên bản mới** → Triển khai. Link `/exec` giữ nguyên.
2. Tải file giao diện lên repo này (nhánh `main`). GitHub Pages cập nhật sau 1–2 phút.
3. Đổi link Apps Script: chỉ sửa `config.js`.

## Phiên bản
- v1.18 (11/12/2026): bảo hiểm chỉ còn 1 ô tick **Đã xác nhận** (Chờ xác nhận → Đã xác nhận). Bỏ bước Thu tiền, Thanh toán, ô "đã thu tiền khách" và danh sách việc cần làm. Thanh toán Giang tick cột THANH TOÁN trên file "BÁO CÁO BẢO HIỂM"; app ghi lại báo cáo vẫn giữ tick (khóa theo mã hồ sơ ở cột G ẩn). Dữ liệu cột "VCX/TNDS đã thu", "Việc đã làm" trên Sheet giữ nguyên. Hồ sơ cũ ở bước Thu tiền/Thanh toán tính là đã xác nhận. Đổi cả Apps Script (1.18).
- v1.17.3 (08/12/2026): trang `/taituc` hết hiện mãi dòng "Đã có bản mới" (số phiên bản trong trang còn ghi 1.16 từ khi lên 1.17). Chỉ đổi giao diện.
- v1.17.2 (07/12/2026): ô gợi ý mã SP không tự đóng khi cuộn.
- v1.17.1 (07/12/2026): sửa ô chọn mã SP tự đóng.
- v1.17 (07/12/2026): tab **Kho PK** (Quản lý): tồn kho theo 4 chỗ (sửa số ngay trên bảng, chuyển chỗ), yêu cầu (sale gửi / Zalo / tờ trình Marketing), nhập hàng, xuất (tặng khách in BBBG + Giấy đề nghị xuất hóa đơn, Marketing, nội bộ; món mua ngoài tự ghi nhập), đề xuất mua (gom nhập PK ngoài theo tháng), kiểm kho tháng 6, 12, lịch sử. Trang sale: tab **Quà tặng** gửi yêu cầu lắp đặt / quà tặng kèm đề xuất. CCCD khách chỉ dùng để in, không lưu.
- v1.16 (05/12/2026): kiểm soát gọi tái tục. Trang `/taituc`: bấm Gọi ghi nhật ký (gửi kèm `keepalive`, gửi lại không trùng), khung ghi kết quả tự mở, chưa ghi thì khóa nút Gọi khách khác (thanh cam nhắc, nhớ trên máy), nút "Bấm nhầm, chưa gọi"; mỗi khách hiện số lần bấm gọi, người và giờ gần nhất. Tab Tái tục (Quản lý): lọc **Cần nhắc** (chưa ai gọi / gọi chưa ghi kết quả / quá hẹn), chip đỏ, thẻ **Người gọi** (hôm nay · 7 · 30 ngày, theo ngày, nhật ký gần đây). App chỉ biết đã bấm Gọi, không biết cuộc gọi có kết nối.
- v1.15.1 (04/12/2026): trang `/taituc` không hiện hồ sơ đã hết hạn; ô KPI thứ 2 đổi thành "Còn ≤ 15 ngày".
- v1.12 (12/2026): lưu trữ năm cũ giữ hồ sơ bảo hiểm còn trong vòng tái tục (đến khi kỳ mới nhất hết hạn quá 60 ngày); bỏ SĐT sale viết sẵn trong code; chân trang hiện phiên bản máy chủ (samco-core v1.2); bộ đọc Excel SheetJS 0.20.3, chỉ tải khi nạp file; báo cáo bảo hiểm tháng ghi nhanh hơn (định dạng gộp); dọn menu Sheet.
- v1.6 (17/11/2026): trang Quản lý thêm tab Tờ trình (`totrinh.js`): soạn 5 loại tờ trình và giấy đề nghị xuất kho, xem trước khổ A4, sổ tờ trình, tạo file Word. Sửa nút "Đăng ký thay sale" không mở được.
- v1.5 (17/11/2026): đăng nhập bàn phím số 4 số tự vào; tab Bảo hiểm lên đầu; mở nhanh hơn; báo cáo bảo hiểm thêm cột Nhân viên bán hàng; bỏ phần lái thử cũ (LaiThu.gs, tab cũ); mã quản lý 4 số; sao lưu hằng tuần, sheet _Log.
- v1.4.1: đọc giá hóa đơn chắc hơn; gửi lại hóa đơn tự điền giá cho xe chưa có giá.
- v1.4: bảo hiểm 5 bước (Sale gửi → Xác nhận → Thu tiền → Thanh toán → Hoàn tất), tin đăng ký mới, đối chiếu bảng phí `_BangPhiBH`.
- v1.3: chuyển phần lái thử sang app Xe Demo.
- v1.0–v1.2 (11/2026): Cavet, Nhập xe, Bảo hiểm.
