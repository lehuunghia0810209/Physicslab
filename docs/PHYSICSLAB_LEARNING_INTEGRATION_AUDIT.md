# PhysicsLab — Kiểm định tích hợp học liệu và ngân hàng câu hỏi

Ngày kiểm: 2026-12-22 · Nhánh `develop/2.5` · Người kiểm: Claude (rà nội bộ, **chưa có giáo viên duyệt**) · Cập nhật 2026-12-23: mục 6

## 1. Kết luận

- Ngân hàng câu hỏi do các vòng trước (có Copilot) biên soạn **đã nằm trong mã hiện tại và trong nhánh production `origin/main`**. Không cần gộp lại từ nhánh cũ.
- Đã đọc và giải lại **245/245 câu** cùng **98/98 ví dụ** của **49/49 bài**. Không tìm thấy đáp án sai.
- Đã sửa 12 câu về cách viết, lời giải hoặc dung sai. Đã sửa lỗi chấm điểm (mục 4).
- Đã chạy 245/245 câu trên giao diện thật ở 390 px (Chromium giả lập): trả lời đúng được chấm đúng, trả lời sai bị chấm sai, lời giải không hiện trước khi trả lời, không tràn ngang.

## 2. Nguồn gốc trong Git

Mã băm cây `src/data/learning` trước đợt sửa này: `0198f5b`, giống hệt nhau tại `0ab56a6` (2026-12-20), `origin/main` `369773e`, `44abe97`, nhánh backup và `837866e`.

| Cây cũ hơn | Commit | Quan hệ |
| --- | --- | --- |
| `4813130` | `b034071` (v2.4.1) | bản trước đợt biên soạn lại |
| `774f2f1` | `c45cd89`, `e8ff017` | so với bản hiện tại: 99 câu đổi nội dung, 77 câu chỉ đổi siêu dữ liệu, 69 câu giữ nguyên |

Phân loại 187 KEEP / 58 REVISE / 0 REPLACE có trong báo cáo vòng độc lập. Con số 151/93/1 từng được nhắc **không tái lập được** từ Git, nên không dùng.

Nội dung cũ không được chép đè lên bản mới. Bản build 2026-12-22 đã được tìm chuỗi và có chứa các câu vừa sửa.

## 3. Số lượng

| Mục | Số lượng |
| --- | --- |
| Bài học | 49 (lớp 10: 17, 11: 16, 12: 16) |
| Ví dụ giải mẫu | 98 |
| Câu hỏi | 245: chọn một 95, Đúng/Sai 49, trả lời số 52, trả lời ngắn 49 |
| Mức độ | nhận biết 99, thông hiểu 68, vận dụng 78, vận dụng cao 0 |

## 4. Lỗi đã sửa

**Chấm điểm và lưu kết quả**

- Trước đây học sinh xem lời giải rồi sửa đáp án thì điểm luyện tập lên 100%. Nay điểm luyện tập lấy lần kiểm tra **đầu tiên** của mỗi câu.
- Trước đây cách viết đúng vẫn bị chấm sai: `3,313.10^-19`, `3,313×10⁻¹⁹`, `66 800`, `66.800`, `kg.m/s`, `m/s^2`, `300 K`. Nay đều được nhận. Sai đơn vị hoặc sai bậc độ lớn vẫn bị chấm sai.
- Ở câu có đáp số rất nhỏ, điện thoại hiện bàn phím chỉ có số nên không gõ được luỹ thừa. Nay hiện bàn phím đầy đủ.
- Chế độ Kiểm tra: nộp khi còn câu trống sẽ được hỏi lại; nộp xong thì khoá đáp án.

**Nội dung câu hỏi**

- `10-forces-q1`: viết lại đề và phương án (v2).
- `10-equilibrium-q3`: nêu rõ chỉ có hai lực ngang (v2).
- `10-acceleration-q4`: nhận thêm "gia tốc tức thời".
- `10-acceleration-q5`: lời giải không dùng tích phân.
- `10-kinematics-q2`: lời giải không dùng tích phân.
- `10-acceleration-q2`: lời giải không dùng giới hạn.
- `11-damping-q2`: thay ý b hỏi về website bằng ý vật lí (v3).
- `11-lens-extension-q2`: thay ý c trùng ý a (v3).
- `11-interf-q2`: bỏ cụm từ thừa trong đề.
- `12-nuclear-q4`: viết lại đề (v2).
- `12-temperature-q3`: nhận cả cách đổi với 273 và 273,15.
- `12-quantum-elective-q3`: nhận kết quả làm tròn ba chữ số.

Hai câu cuối và một số câu khác đã đổi số liệu ngày 2026-12-23 (mục 6).

Khi ý nghĩa đề hoặc phương án đổi, `version` được tăng. Điểm cũ của học sinh được giữ và nhận diện là kết quả của phiên bản trước. Mã câu và khoá lưu trữ không đổi.

## 5. Kết quả từng câu

Mọi câu trong bảng: đáp án **đúng** sau khi giải lại; trạng thái nguồn **INTERNAL REVIEW ONLY** trừ khi có ghi "GV". ✎ = đã sửa đợt này. GV = **NEEDS TEACHER REVIEW**.

| Lớp | Bài | Ví dụ | Câu hỏi |
| --- | --- | --- | --- |
| 10 | `10-intro` Đối tượng và phương pháp nghiên cứu Vật lí | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-measure` Phép đo và sai số | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-speed` Độ dịch chuyển và tốc độ | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-acceleration` Gia tốc và biến đổi vận tốc | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý ✎; `q3` số; `q4` ngắn ✎; `q5` chọn 1 ✎ |
| 10 | `10-freefall` Sự rơi tự do và ném ngang | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-kinematics` Chuyển động thẳng và đồ thị | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý ✎; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-projectile` Chuyển động ném xiên | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-forces` Tổng hợp và phân tích lực | 2/2 đạt | `q1` chọn 1 ✎ GV; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-equilibrium` Điều kiện cân bằng của chất điểm | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số ✎; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-friction` Lực ma sát và mặt phẳng nghiêng | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-energy` Công và định lí động năng | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-power` Công suất và tốc độ thực hiện công | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-kinetic` Động năng, thế năng và cơ năng | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-momentum` Bảo toàn động lượng và va chạm | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-circular` Chuyển động tròn đều | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 10 | `10-deformation` Định luật Hooke và đàn hồi | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-osc` Dao động điều hòa | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-osc-energy` Năng lượng trong dao động điều hòa | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-damping` Dao động tắt dần và cộng hưởng | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý ✎ GV; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-wavelength` Bước sóng, tần số, chu kì | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-standing` Sóng dừng và phản xạ | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-interf` Giao thoa và sóng dừng | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý ✎; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-field` Điện tích, điện trường, điện thế | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-potential` Điện thế và hiệu điện thế | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-capacitor` Tụ điện và điện dung | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-current` Dòng điện, định luật Ohm | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-electric-power` Năng lượng và công suất điện | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-source` Nguồn điện và điện trở trong | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý GV; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-circuit` Mạch nối tiếp, song song và định luật Kirchhoff | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn GV; `q5` chọn 1 |
| 11 | `11-lens-extension` Ảnh qua thấu kính hội tụ | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý ✎ GV; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 11 | `11-gravity-elective` Trường hấp dẫn | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-thermal` Nội năng và nguyên lí I nhiệt động lực học | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-temperature` Thang nhiệt độ và nhiệt kế | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số ✎; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-phase` Chuyển thể và nhiệt nóng chảy | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý GV; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-specific-heat` Nhiệt dung riêng | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-calorimetry` Truyền nhiệt và cân bằng nhiệt | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-isothermal` Định luật Boyle – quá trình đẳng nhiệt | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-isochoric` Quá trình đẳng tích và đẳng áp | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-magnet` Từ trường và lực Lorentz | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-induction` Cảm ứng điện từ và định luật Faraday–Lenz | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-magnetic-force` Lực từ và dòng điện trong từ trường | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-atom` Cấu tạo và năng lượng liên kết hạt nhân | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-half-life` Chu kì bán rã | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-nuclear` Hạt nhân, phóng xạ và an toàn bức xạ | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn ✎; `q5` chọn 1 |
| 12 | `12-ac-elective` Dòng điện xoay chiều | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số; `q4` ngắn; `q5` chọn 1 |
| 12 | `12-quantum-elective` Vật lí lượng tử | 2/2 đạt | `q1` chọn 1; `q2` Đ/S 4 ý; `q3` số ✎; `q4` ngắn; `q5` chọn 1 |
| 10 | `newton-discovery` Ba định luật Newton và hợp lực | 2/2 đạt | `n3-single-inertia` chọn 1; `n3-tf-forces` Đ/S 4 ý; `n3-num-basic` số; `n3-num-friction` số; `n3-short-resultant` ngắn |
| 11 | `wave-discovery` Sóng cơ và tốc độ truyền sóng | 2/2 đạt | `w3-single-medium` chọn 1; `w3-num-speed` số; `w3-tf-phase` Đ/S 4 ý; `w3-num-wavelength` số; `w3-short-node` ngắn |
| 12 | `ideal-gas-discovery` Khí lí tưởng và phương trình trạng thái | 2/2 đạt | `g3-single-kelvin` chọn 1; `g3-num-isochoric` số; `g3-tf-model` Đ/S 4 ý; `g3-num-boyle` số; `g3-short-temperature` ngắn |

### Nhãn nguồn

| Nhãn | Số câu | Ghi chú |
| --- | --- | --- |
| VERIFIED AGAINST ORIGINAL | 0 | Không có sách giáo khoa gốc trong dự án để đối chiếu |
| VERIFIED AGAINST CURRICULUM | 0 | Mới đối chiếu ở mức chủ đề của bài với `docs/THPT_2018_CURRICULUM_MAP.md`, chưa đối chiếu từng câu |
| INTERNAL REVIEW ONLY | 242 | Gồm 40 câu đổi ngày 2026-12-23 |
| NEEDS TEACHER REVIEW | 3 | Mục 6, vấn đề 7. Vấn đề 1 áp dụng chung cho 95 câu chọn một |

## 6. Bảy vấn đề mở và kết quả xử lý (2026-12-23)

Trạng thái: VERIFIED (đã có căn cứ), CORRECTED (đã sửa và có test), NEEDS TEACHER REVIEW (cần giáo viên quyết định).

| # | Vấn đề | Trạng thái | Kết quả | Căn cứ |
| --- | --- | --- | --- | --- |
| 1 | Câu chọn một chỉ có 3 phương án | NEEDS TEACHER REVIEW | Giữ nguyên. Cả 95 câu đều có đúng 3 phương án nên đây là cách soạn thống nhất, không phải lỗi dữ liệu. Phù hợp để luyện tập, nhưng **không giống** Phần I của đề thi tốt nghiệp THPT (4 phương án). Trang web không quảng cáo là mô phỏng đề thi. Thêm phương án thứ tư cho 95 câu là quyết định chuyên môn | Đếm trong `question-bank.js`; Quyết định 764/QĐ-BGDĐT [1] |
| 2 | Câu `q3` lặp lại số liệu của ví dụ | CORRECTED | 34 câu có số liệu mới (danh sách trong `src/data/learning/reviewed-questions.js`). `10-kinematics-q3` giữ nguyên vì hỏi vận tốc, còn ví dụ hỏi tọa độ. Câu thay số một bước có xứng mức "vận dụng" hay không: giáo viên quyết định | Test tính lại mọi đáp số; test mới chặn câu trùng số liệu với ví dụ |
| 3 | `11-circuit-q4` hỏi tên định luật Kirchhoff | CORRECTED | Chương trình 2018 không có chữ "Kirchhoff". Câu mới hỏi đại lượng bằng nhau trên các nhánh song song. Phần đọc thêm trong bài vẫn nhắc tên định luật | Thông tư 32/2018/TT-BGDĐT, môn Vật lí [2] |
| 4 | `11-source-q2` và `12-phase-q2`: ý a và c kiểm cùng một điều | CORRECTED | Thay ý c. `11-source-q2`: mạch hở thì U = ℰ (đúng). `12-phase-q2`: nội năng không đổi khi nóng chảy (sai) | U = ℰ − Ir với I = 0; nhiệt lượng nhận vào làm tăng thế năng phân tử. Có test |
| 5 | Các cặp câu gần trùng | CORRECTED | `10-acceleration-q5` hỏi đọc đồ thị v–t nằm ngang; `10-circular-q2` ý d hỏi aₕₜ khi tốc độ gấp đôi (gấp 4); `10-forces-q2` ý b hỏi hợp lực khi góc giảm (tăng dần) | Tính lại trong test |
| 6 | Bài thấu kính có nhãn mở rộng | VERIFIED | Giữ nhãn. Chương trình Vật lí 2018 không có nội dung thấu kính | Thông tư 32/2018/TT-BGDĐT, môn Vật lí [2] |
| 7 | Cách viết mới của `10-forces-q1`, `11-damping-q2`, `11-lens-extension-q2` | NEEDS TEACHER REVIEW | Phần vật lí đã giải lại và đúng. Duyệt câu chữ là việc của giáo viên | Rà nội bộ 2026-12-22 và 2026-12-23 |

Tổng cộng 40 câu đổi nội dung. Mã câu giữ nguyên, `version` tăng 1, nên điểm cũ của học sinh vẫn còn và được ghi là kết quả của phiên bản trước. Số lượng 49 bài, 245 câu và 98 ví dụ không đổi.

Nguồn:

1. Quyết định 764/QĐ-BGDĐT ngày 8/3/2024. Đọc qua bài tường thuật trên luatvietnam.vn và hoatieu.vn, chưa đọc bản gốc: môn Vật lí có Phần I 18 câu 4 phương án, Phần II 4 câu Đúng/Sai 4 ý, Phần III 6 câu trả lời ngắn.
2. Bản chép Thông tư 32/2018/TT-BGDĐT do [một trường THPT đăng](https://locthanhbaoloc.lamdong.edu.vn/home/uploads/news/2024_08/thong-tu-32.docx). Đã tìm trong phần môn Vật lí. Chưa đối chiếu sách giáo khoa.

## 6a. Bản cuối (2026-12-23)

Số liệu ở mục 3 là của đợt trước. Hiện có 321 câu: 110 câu bốn phương án, 60 đúng/sai, 102 số, 49 trả lời ngắn; nhận biết 96, thông hiểu 132, vận dụng 73, vận dụng cao 20.

- 95 câu lựa chọn cũ được bổ sung đủ bốn phương án, giữ nguyên `id` và tăng `version`. Vấn đề "câu ba phương án" đã đóng.
- 76 câu mới tự soạn (15 lựa chọn, 11 đúng/sai, 50 số), đáp án được tính lại trong `tests/new-questions.test.js`.
- Cả 321 câu đã được trả lời sai rồi trả lời đúng trên giao diện thật ở 390 px: bộ chấm phản hồi đúng, điểm và ghi chú cũ còn nguyên.
- Anti Balanced soát độc lập các câu mới và chỉ ra một đề có hai cách hiểu (`11-wavelength-q6`, "nhấp nhô 10 lần"); đã sửa thành "10 dao động toàn phần".
- `10-forces-q1`, `11-damping-q2`, `11-lens-extension-q2`: INTERNAL VERIFIED — TEACHER REVIEW PENDING.

## 7. Giới hạn

- Người rà là một mô hình AI, đọc và giải lại từng câu; không thay thế việc duyệt của giáo viên bộ môn.
- Kiểm trên trình duyệt giả lập, chưa kiểm trên điện thoại thật, trình đọc màn hình thật hoặc với học sinh.
- 52 đáp số được kiểm bằng phép tính trong `tests/learning-content.test.js` và `tests/learning-question-versions.test.js`.
