# Learning và ngân hàng câu hỏi — nghiệm thu kiểm định độc lập

## Kết luận hiện tại — COMPLETE trong phạm vi kiểm định nội bộ được giao

Đã đọc toàn văn 49 bài và tự giải 245 câu, 98 ví dụ. Kết quả và căn cứ theo ID tại [sổ kiểm định](INDEPENDENT_AUDIT_EVIDENCE.md); năm câu và14 ví dụ đầu có bảng trong hồ sơ bên dưới. Bảng [đối chiếu từng ID](INDEPENDENT_HISTORY_COMPARISON.md) xác nhận không thiếu ID và liệt kê trường khác HEAD. Kiểm tra ID chỉ dùng chống bỏ sót; căn cứ khoa học là các phép giải đã ghi. Các checkpoint phía dưới được giữ làm lịch sử, không mô tả trạng thái hiện tại.

Quyết định vòng độc lập: **187 KEEP, 58 REVISE, 0 REPLACE**. Có22 câu bốn ý được sửa (20 cải thiện nội dung/ý trùng,2 làm rõ điều kiện nguồn và quá trình khí);4 đề được làm rõ về độ lớn gia tốc hoặc lực khác0;1 lời giải dao động sửa căn cứ;33 nhãn mức tư duy sửa theo thao tác thật. Hai câu sửa đề cũng sửa nhãn nên tổng ID riêng là58. Phiên bản3 cho22 câu bốn ý, phiên bản2 cho4 đề mới; lời giải và nhãn không đổi cách chấm nên giữ phiên bản. Không đổi khóa localStorage, không reset tiến độ.

Đã sửa bốn hoạt động không khớp khả năng công cụ hoặc điều kiện biên: lực vuông góc làm trên giấy rồi đối chiếu một trục Newton; cân bằng dùng ma sát nghỉ thật; cơ năng dùng tọa độ/vận tốc ném và tính trên giấy; sóng dừng dùng thiết lập thỏa hai đầu là nút. Ví dụ ném xiên đã bổ sung không cản, g hằng và cùng độ cao đầu–cuối, tự xác minh L=40m; không còn chờ giáo viên giải quyết giả thiết này. Tiêu đề ví dụ gia tốc được sửa về gia tốc trung bình. Không tìm thấy đáp số số học sai trong98 ví dụ; các lỗi xác nhận chủ yếu là điều kiện, cách giải thích, hoạt động và chất lượng đánh giá.

Ví dụ trước/sau: hai trạng thái khí cùng nhiệt độ trước đây được ngầm coi là cả quá trình đẳng nhiệt; nay đề nói rõ biến đổi đẳng nhiệt qua trạng thái cân bằng. Câu tăng dòng trước đây có thể có F=0 khiến “gấp đôi” và “không đổi” cùng phù hợp; nay nêu lực ban đầu khác0. Ý giao thoa trước lặp trung trực; nay kiểm tra ngược pha với biên độ khác nhau, kết quả |A₁−A₂| khác0. Các hồi quy độc lập kiểm tra các điểm này và tương thích phiên bản cũ.

## Đối chiếu báo cáo Copilot

Kiểm kê xác nhận49 bài/245 câu/98 ví dụ. Con số151 KEEP/93 REVISE/1 REPLACE là phân loại của vòng Copilot; không có snapshot riêng của working tree ngay trước/sau Copilot để tái dựng chính xác phạm vi sửa của riêng tác giả đó. Vì vậy không chứng nhận lại các số này như thống kê diff độc lập. Bản HEAD có thể truy cập là `e8ff0171c010cafa74e14f7be2c3742ae6d803b7`; so với mã cuối,99 câu khác trường nội dung,77 chỉ metadata,69 không đổi. Đây là đối chiếu khác mốc, không được đánh đồng với151/93/1 hay187/58/0. Từng ID có bảng trường thay đổi.

Khẳng định98/98 ví dụ trong hồ sơ cũ trước đây thiếu phép giải riêng cho từng ví dụ; vòng này đã bổ sung toàn bộ bằng chứng. 371 tests trước đây là kết quả lịch sử của Copilot, không được dùng thay cho mã cuối; mã cuối hiện có375 tests PASS.

## Kiểm thử cuối và giới hạn

- **PASS** `npm run check:release`, exit0:375/375 Node tests, static checks, production build, browser và online/SW retirement. Log lần chạy: `%TEMP%/physicslab-audit-final.log`.
- **PASS** `node scripts/learning-energy-audit.cjs`: dữ liệu trình duyệt thực tại ba trạng thái cho52J; ảnh320/1440px light/dark vừa viewport; không page error. Kết quả tại `work/learning-independent-audit/results.json`.
- **PASS** chấm52 câu số với rỗng,NaN,Infinity,0,sai dấu,dấu phẩy và biên99%/101% dung sai. Không dùng epsilon tuyệt đối lớn cho photon. Không đổi đáp án để làm test qua.
- **PASS** các luồng Learning lựa chọn,đúng/sai,số,từ khóa,lời giải,nộp bài,lưu/reload,ôn sai; backup cũ,backup hợp nhất,rollback,quota,multi-tab được kiểm trong bộ test hiện có. Phiên bản2 cũ không khớp các câu đã lên3; điểm cũ còn nguyên.
- **PASS** `git diff --check`. Nhánh vẫn `release/2.5-rc-kntt`; giữ thay đổi ngoài phạm vi; không commit,push,merge,deploy.

Giáo viên vẫn cần đối chiếu SGK KNTT gốc về phân lớp/chuyên đề và ký hiệu, duyệt ranh giới mức tư duy theo ma trận đề cụ thể. Nguồn KNTT hiện có là thứ cấp hoặc trích đoạn; trang không mở được được ghi đúng giới hạn, không bịa số trang. Nội dung hoạt độ/liều và bảo vệ bức xạ đã đối chiếu trực tiếp [WHO](https://www.who.int/news-room/questions-and-answers/item/radiation-ionizing-radiation) và [EPA dành cho giáo viên](https://www.epa.gov/radtown/radtown-radiation-protection-teacher-information). Đây là nghiệm thu kiểm định nội bộ, không phải chứng nhận chương trình chính thức hoặc phê duyệt phát hành production.

## Hồ sơ tiến độ và báo cáo trước — giữ để truy vết

Các đoạn dưới bao gồm trạng thái PARTIAL, câu cần sửa và số kiểm thử tại thời điểm cũ; mọi điểm còn treo được giải quyết hoặc ghi giới hạn trong kết luận hiện tại và sổ kiểm định bổ sung.

## Kiểm định độc lập bổ sung — CHƯA HOÀN THÀNH

Checkpoint kiểm thử cuối đang chạy:375/375 unit PASS; browser đã PASS hoạt động Newton/sóngdừng mới và các dạng câu Learning. Đã xem ảnh thực `work/browser-qa-1797744057457/wave-question-320.png`, hình/nhãn nằm trongchiềurộng320px và ôchọn đọcđược. Bảng đối chiếu có quyếtđịnh vòngđộclập **187KEEP/58REVISE/0REPLACE**, ghi rõ khác thống kêchỉCopilot; các sửa gồm22câu bốný,4đề làmrõ,1lờigiải và33nhãn (có2IDgiao nhau). Release đang ở session28026, log `%TEMP%/physicslab-audit-final.log`; cần poll đúngsession,nếu đãxong đọcexit vàonline. Còn kiểm browser hoạtđộng cơ năng52J, lưu ảnh desktop/dark nếu cần,ràdocs vàdiffcheckcuối trước hoànthành.

Checkpoint tổng duyệt mới: đã tạo bảng so sánh245ID vớiHEAD, đủbảng245câu/98vídụ; hiện99nội dungkhác,77chỉmetadata,69khôngđổi. Khôngcó snapshottrướcCopilot nênkhông chứng minh riêng151/93/1 củaCopilot. Đã sửa33nhãn mức theo thao tác thật,khôngđổi chấm/version;test mục tiêuPASS19/19. Còn browser thiếtlậphoạtđộngmới,ảnhSVG,storage/backup vàreleasegatecuối; tổchức lại báo cáo để không lẫncheckpointlịchsử với kếtluậncuối.

Checkpoint tổng duyệt: tất cả52 câu số qua regression đầu vào rỗng/NaN/Infinity/0/sai dấu/dấu phẩy và biên dung sai (PASS10/10 bộversioning). Đã mở WHO và EPA để đốichiếu hoạtđộ/liều vàbảovệbứcxạ; nguồnKNTT gốc vẫn chưa có. Đã sửa hoạt động sóngdừng chọnv2m/s,f1Hz,λ2m trênđoạn10m để haiđầu lànút,không coi mọi tham sốtùyý làcộnghưởng. Cần browser xác nhận thiếtlập mới,so sánh từngID vớiHEAD/Copilot,nhãn mức,ràdocs vàreleasecuối.

Tiến độ tổng duyệt sau giải toàn bộ: đã đối chiếu source và sửa ba hoạt động sai khả năng công cụ ở `10-forces`, `10-equilibrium`, `10-kinetic`; test content/catalog PASS14/14. AC đã thêm U₀>0. Tiếp tục kiểm sóng dừng, nhãn mức tư duy, nguồn KNTT/an toàn, số liệu phân loại Copilot, numeric edge cases, browser và release cuối. Chưa tuyên bố COMPLETE.

Checkpoint: **245 câu, 98 ví dụ** đã có bảng bằng chứng tự giải (sổ và bảng đầu báo cáo, không đếm trùng). Chưa nghiệm thu cuối: cần AC U₀>0, xác minh hoạt động mô phỏng, rà nhãn tư duy/dung sai, đối chiếu nguồn và từng thay đổi so với báo cáo Copilot, browser và release gate mã cuối. Lô cuối thay ba ý lặp ở hoạtđộ/AC/photon version3; test mục tiêu PASS18/18. Các thống kê chưa hoàn thành ở dưới là lịch sử và sẽ được tổ chức lại trong bản nghiệm thu cuối.

Checkpoint mới nhất: **225 câu, 92 ví dụ** có bằng chứng theo ID; còn **20 câu, 6 ví dụ**. Đã kiểm từtrường/cảmứng/lựctừdây/cấutạohạt nhân, sửa hai câu lực ban đầu0 gây mơ hồ (version2), ba ý d lặp/thiếuchiềusâu (version3). Test content/versioning PASS18/18. Tiếp tục bánrã,phóngxạ,AC,photon; sau đó tổng duyệt hoạt động,nguồn,nhãnmức,sốliệu Copilot và gatecuối.

Checkpoint hiện tại: **205 câu, 86 ví dụ** có bằng chứng theo ID; còn **40 câu, 12 ví dụ**. Lô nhiệt dung/cân bằng nhiệt/khí đã tự giải; hai ý d trùng được thay ở `12-calorimetry-q2`, `12-isochoric-q2`, version3; test tập trung PASS18/18. Tiếp tục từ trường, cảm ứng, hạt nhân, AC và photon; ví dụ photon/cảm ứng đã ghi từ checkpoint đầu, tránh đếm lại. Sau đó xử lí các điểm hoạt động, đơn vị/dung sai, mức tư duy, nguồn và so sánh Copilot trước gate cuối.

Checkpoint mới nhất: **181/245 câu, 76/98 ví dụ** có bằng chứng độc lập; còn **64 câu, 22 ví dụ**. Đã kiểm thấu kính, hấp dẫn, nhiệt động lực học, nhiệt độ và chuyển pha; sửa ý d trùng ở hai câu nhiệt độ/chuyển pha version3 và diễn đạt khởi động chuyển pha. Test tập trung PASS18/18. Tiếp tục nhiệt dung riêng, cân bằng nhiệt, khí lí tưởng; sau đó từ trường và hạt nhân. Chưa chạy gate cuối vì còn nội dung và kiểm chứng hoạt động.

Checkpoint tiếp tục: **156 câu, 66 ví dụ** đã có phép giải riêng; còn **89 câu, 32 ví dụ**. Đã đọc toàn văn nhóm điện trường–mạch điện, thay ý lặp ampe kế bằng vôn kế ở `11-current-q2` version3 và làm rõ “dòng điện cấp cho tải tăng” trong khởi động nguồn. Test content+versioning PASS18/18 trước sửa khởi động. Tiếp tục `11-lens-extension`, `11-gravity-elective`, rồi lớp12. Cần xem trực quan SVG và kiểm chứng hoạt động thực tế đã ghi trong sổ trước gate cuối.

Checkpoint hiện tại: **122/245 câu, 54/98 ví dụ** có bằng chứng riêng; còn **123 câu, 44 ví dụ**. Đã kiểm sóng truyền/sóng dừng/giao thoa, đọc dữ liệu SVG sóng; sửa tóm tắt điều kiện triệt tiêu và ý d `11-interf-q2` version3. Test versioning mới PASS9/9. Giải thích dao động chung đã được sửa; tiếp tục nhóm `11-field` đến mạch điện. Hoạt động mô phỏng chưa nghiệm thu nếu còn ghi giới hạn trong sổ; chỉ chạy release gate cuối sau sửa nội dung xong.

Checkpoint mới nhất: **103 câu, 48 ví dụ** có bằng chứng; còn **142 câu, 50 ví dụ**. Đã giải lô dao động lớp11, sửa câu năng lượng tại nửa biên độ (version3), hai câu số Newton hỏi độ lớn (version2). Test versioning mới PASS8/8. Giải thích c ở `11-osc-q2` cần dùng phương trình dao động chung thay vì ngầm gắn cơ năng; tiếp tục `11-wavelength`, `11-standing`, `11-interf` và câu sóng discovery, tránh đếm lại ba câu đã có bằng chứng trước. Release gate cuối chưa chạy vì còn nội dung đang rà.

Checkpoint mới: **88/245 câu, 42/98 ví dụ** có bằng chứng riêng trong sổ; còn **157 câu, 56 ví dụ**. Lô cơ năng–Hooke và năm câu Newton đã được giải; `n3-num-friction` cần nêu độ lớn gia tốc hoặc chiều dương. Cần kiểm tra hoạt động cơ năng yêu cầu thế năng trong work-energy và hai hoạt động lực đã ghi. Tiếp tục từ `11-osc`; các số dưới là checkpoint lịch sử.

Checkpoint mới nhất: sổ theo ID đã ghi đủ phép giải cho **63 câu và 34 ví dụ**, còn **182 câu và 64 ví dụ**. Lô mới đọc toàn văn ném xiên–công suất, sửa ý d trùng lặp ở `10-energy-q2`, `10-power-q2` và tăng version 3, test content/versioning PASS 16/16. Cần kiểm chứng hoạt động hai lực vuông góc/preset cân bằng mà bài lực và cân bằng hướng dẫn trong Newton. Tiếp tục `10-kinetic`, `10-momentum`, `10-circular`, `10-deformation`; các số dưới là checkpoint lịch sử.

Checkpoint tiếp tục mới: [sổ theo ID](INDEPENDENT_AUDIT_EVIDENCE.md) đã có thêm lô `10-freefall`, `10-kinematics`: cộng dồn 34 câu và 26 ví dụ có phép giải riêng; còn 211 câu và 72 ví dụ. Đã xử lí ý trùng `10-intro-q2`, `10-freefall-q2` (version 3), tiêu đề gia tốc trung bình và đủ giả thiết ví dụ ném xiên. Test content+versioning PASS 16/16. Các đoạn số liệu dưới là checkpoint lịch sử, không thay thế tổng mới này. Tiếp tục từ các câu `10-projectile` và các bài lực, cân bằng; ví dụ ném xiên đã có phép giải, không đếm lại.

Tiếp tục theo mục tiêu đang active: đã thêm bằng chứng đọc toàn văn bốn bài đầu, 19 câu mới và 8 ví dụ mới tại [sổ kiểm định theo ID](INDEPENDENT_AUDIT_EVIDENCE.md). Cộng với checkpoint dưới: 24 câu có bằng chứng (không đếm trùng `10-acceleration-q2`) và 22 ví dụ đã tính lại; còn 221 câu và 76 ví dụ chưa có bằng chứng riêng. Các phát hiện cần xử lí trong lô: ý trùng ở `10-intro-q2`, tiêu đề “Tăng tốc đều” trong ví dụ chỉ cho gia tốc trung bình, và giả thiết ví dụ ném xiên đã ghi trước. Đây là tiến độ kiểm định, chưa phải nghiệm thu cuối. Chưa chạy lại release gate vì chưa hoàn tất sửa nội dung.

Đợt kiểm định này tách biệt nhận định của báo cáo nội bộ bên dưới. Kiểm kê tự động xác nhận cấu trúc 49 bài / 245 câu / 98 ví dụ, nhưng không chứng minh đã tự giải. Bảng nội bộ ghi mỗi bài có hai ví dụ đã kiểm, song không có bảng phép giải riêng cho đủ 98 ví dụ để kiểm tra lại từng ví dụ; riêng ba hàng `11-potential`, `12-thermal`, `12-calorimetry` vẫn ghi “2 ví dụ còn lại” cần giáo viên duyệt. Không thể xác minh độc lập toàn bộ 98 chỉ từ các khẳng định này. Bảng 151 KEEP / 93 REVISE / 1 REPLACE là phân loại của đợt trước, chưa được đợt kiểm định này xác nhận theo từng ID. Các thay đổi có trước đang trong working tree, một phần nằm trong file chưa được Git theo dõi; HEAD cho phép đối chiếu với bản đã commit nhưng không chứng minh mọi bước trung gian hoặc ai thực hiện.

Đợt này đã đánh giá đầy đủ năm câu và tính lại 14 ví dụ trong các bảng dưới; 240 câu và 84 ví dụ còn **NEEDS_REVIEW trong vòng kiểm định độc lập này**, không được tính là sai hay bác bỏ kết quả trước. Đã đọc thêm các câu ở nhóm Newton, ném xiên, ma sát, sóng dừng, mạch điện, cảm ứng và photon, nhưng chưa có đủ bằng chứng riêng để nghiệm thu từng câu. Nguồn KNTT trong hồ sơ là nguồn thứ cấp hoặc trích đoạn; chưa đối chiếu SGK gốc, cần giáo viên xác nhận phạm vi lớp và kí hiệu.

| ID | Kết quả độc lập | Quyết định và sửa đổi | Giáo viên cần xác nhận |
|---|---|---|---|
| `10-acceleration-q2` | a đúng: tiếp tuyến v–t; b sai: v=0 không suy ra a=0; c đúng: Δv/Δt; d mới sai với đồ thị cong. | REVISE: d cũ lặp b, thay bằng so sánh gia tốc trung bình và tức thời; version 2→3. | Thuật ngữ đồ thị và mức tư duy. |
| `10-forces-q2` | a đúng; b sai vì √(6²+8²)=10 N; c đúng; d mới sai vì hợp lực có hình chiếu khác 0 theo cả hai lực. | REVISE: d cũ lặp b; version 2→3. | Mức tư duy và hình minh họa. |
| `11-wavelength-q2` | a đúng: λ=v/f giảm; b sai: T=1/f; c đúng: fλ=v; d mới sai với sóng ngang. | REVISE: d cũ lặp b; nêu sóng ngang và phân biệt dao động phần tử/truyền sóng; version 2→3. | Phạm vi mô hình dây lí tưởng. |
| `11-source-q2` | Với r>0 và I>0, U=ℰ−Ir<ℰ; công suất hao phí là I²r; tăng R làm I=ℰ/(R+r) giảm. | REVISE: thêm r>0, R>0 để nhận định a không sai ở nguồn lí tưởng r=0; version 2→3. | Quy ước nguồn phát. |
| `12-isothermal-q2` | Trạng thái cùng T ở đầu và cuối không bảo đảm T không đổi giữa chừng; ví dụ 300→600→300 K ở n,V cố định cho pV ở giữa gấp đôi. Với quá trình đẳng nhiệt, pV không đổi và p(V) là hyperbol. | REVISE: nêu rõ biến đổi đẳng nhiệt qua trạng thái cân bằng; version 2→3. | Quy ước quá trình cân bằng. |

Các ví dụ dùng ID kiểm định `lessonId/example-1` và `lessonId/example-2` vì schema hiện không có ID ví dụ riêng. “KEEP” ở đây chỉ có nghĩa phép giải và kết luận được đối chiếu trong ngữ cảnh bài; không hàm ý đã được duyệt theo SGK gốc.

| ID ví dụ | Quyết định | Kết quả tự tính và giới hạn | Giáo viên duyệt |
|---|---|---|---|
| `11-standing/example-1` | KEEP | 2×1,5/3=1 m; hai nút cách 0,5 m. | Điều kiện hai đầu cố định. |
| `11-standing/example-2` | KEEP | 2×0,25=0,50 m; hai bụng kề cách 0,25 m. | Mô hình sóng dừng hoàn toàn. |
| `10-projectile/example-1` | NEEDS_REVIEW | 20²sin90°/10=40 m nếu cùng độ cao, bỏ cản; các giả thiết nằm trong ngữ cảnh bài nhưng đề ví dụ không nhắc lại. | Đề độc lập nên ghi rõ điều kiện. |
| `10-projectile/example-2` | KEEP | (20sin45°)²/(2×10)=10 m so với điểm phóng; dùng cùng cú ném và mô hình của ví dụ trước. | Mối liên hệ giữa hai ví dụ. |
| `10-friction/example-1` | KEEP | N=50 N, ngưỡng 0,3×50=15 N theo mô hình ma sát nghỉ. | Quy ước tại ngưỡng trượt. |
| `10-friction/example-2` | KEEP | 10(0,5−0,2cos30°)=3,268… m/s² xuống dốc theo mô hình bài. | Giả thiết không có lực pháp tuyến khác. |
| `12-quantum-elective/example-1` | KEEP | 6,626×10⁻³⁴×5×10¹⁴=3,313×10⁻¹⁹ J. | Phạm vi học liệu tự chọn. |
| `12-quantum-elective/example-2` | KEEP | 4−2,5=1,5 eV, vì năng lượng photon vượt công thoát. | Giả thiết mô hình một photon. |
| `12-induction/example-1` | KEEP | 100×0,02/0,5=4 V; dữ kiện từ thông mỗi vòng. | Quy ước thông lượng mỗi vòng. |
| `12-induction/example-2` | KEEP | −50×(0,03−0,01)/1=−1 V với chiều đã chọn. | Liên hệ chiều vòng và pháp tuyến. |
| `11-circuit/example-1` | KEEP | 4+6=10 Ω. | Mô hình dây nối lí tưởng. |
| `11-circuit/example-2` | KEEP | 6×3/(6+3)=2 Ω. | Mô hình điện trở thuần. |
| `newton-discovery/example-1` | KEEP | (18−6)/4=3 m/s² sang phải; các lực đứng cân bằng trong ngữ cảnh mặt ngang. | Nêu rõ điều kiện theo phương đứng. |
| `newton-discovery/example-2` | KEEP | 12/3=4 và 12/6=2 m/s²; tỉ số 1/2. | Hệ quy chiếu quán tính. |

Bộ Learning và engine mục tiêu PASS 40/40 bài test thực thi; test backup hợp nhất thực tế ở `tests/data-integrity-hotfix.test.js`, chạy cùng versioning PASS 17/17. Đã kiểm thử phiên bản 2 được nhận là kết quả cũ khi câu lên phiên bản 3. `npm run check:release` trên mã cuối PASS, exit 0: 372 Node tests, build, browser và online/SW retirement. Browser gate có kiểm tra câu bốn ý, lời giải, lưu tiến độ và ôn sai. `git diff --check`: PASS. Không thay khóa lưu trữ và không reset tiến độ.

**Điểm tiếp tục:** kiểm tra từng câu còn lại và từng ví dụ theo ID, ghi phép giải và quyết định riêng; xem hình và kiểm tra giá trị trục; so sánh từng thay đổi thực sự với bản trước có thể truy cập; sau đó mới kết luận về các số 151/93/1 và 98/98. Lần chạy release bắt đầu trước khi sửa mã không được coi là baseline tĩnh hay release cuối vì mã đã thay đổi trong lúc chạy. Release sau lần sửa đầu FAIL ở browser test đang cố định version 2; đã cập nhật assertion theo version 3 của `11-source-q2` và cần chạy lại.

**HOÀN THÀNH RÀ SOÁT NỘI BỘ; CẦN GIÁO VIÊN DUYỆT CÁC ĐIỂM ĐƯỢC LIỆT KÊ.** Kiểm kê ngày 2026-12-20; HEAD `e8ff0171c010cafa74e14f7be2c3742ae6d803b7`. Không tuyên bố đã được đối chiếu trực tiếp với toàn văn SGK hoặc được chứng nhận độ phủ KNTT.

## Trạng thái có bằng chứng hiện tại

Catalog hiện có 49 bài, 245 câu (5 câu/bài) và 98 ví dụ (2/bài). Kiểm toán toàn văn 49 bài đã ghi nhận 32 FIXED, 15 PASS, 2 NEEDS TEACHER REVIEW và 0 BLOCKED (chi tiết tại [kiểm toán công thức và học liệu KNTT](../standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md)). Trong lô này, 49/49 câu đúng/sai đã được rà nội dung và chuẩn hóa thành tình huống chung với bốn ý a–d, mỗi ý có đáp án và giải thích. Có 46 câu hai ý được mở rộng, giữ ID và tăng version lên 2; ba câu discovery đã có bốn ý từ trước. Câu `w3-short-node` được đổi mục tiêu từ nút sóng sang bước sóng (REPLACE, version 2); `g3-single-kelvin`, hai câu nhiệt `12-thermal-q1/q3`, câu `12-calorimetry-q3` và hai câu số `11-potential-q3`/`11-gravity-elective-q3` là REVISE, version 2. Đã đọc và phân loại toàn bộ 49 câu trả lời ngắn: 16 câu định nghĩa lớp 10 bị gán mặc định `vận dụng cao` nên đã hiệu chỉnh về `nhận biết`; câu `11-field-q4` không còn chấp nhận đáp án quá rộng “điện trường” và được version 2; 31 câu KEEP, còn câu `w3-short-node` đã được tính REPLACE ở trên. Rà soát độc lập 95 câu lựa chọn: 90 KEEP, 5 REVISE (`g3-single-kelvin`, `12-thermal-q1/q5`, `10-intro-q5` điều chỉnh mức, `w3-single-medium` version 2).

Đã tự giải đủ 52/52 câu số bằng dữ kiện độc lập và kiểm tra đáp án, đơn vị, dung sai. Có 30 KEEP, 22 REVISE; ngoài bốn câu số được sửa trước đó, 18 câu đã được làm rõ điều kiện áp dụng (lực không đổi, hệ kín/đẳng nhiệt/đẳng tích, mô hình lí tưởng, trường chỉ có B, suất điện động trung bình...) và version hóa. Các phép tính được kiểm tra độc lập 18 câu lớp 10, 30 câu lớp 11–12 và 6 câu discovery.

Phân loại được chứng minh trong lô này: **KEEP 151, REVISE 93, REPLACE 1, NEEDS_REVIEW 0** cho toàn bộ 245 câu. Đã tự giải độc lập và kiểm tra điều kiện mô hình, phép tính, đơn vị, kết quả và diễn giải của **98/98 ví dụ** trong ngữ cảnh đầy đủ từng bài; không phát hiện đáp số sai. Nội dung nút sóng dừng được bổ sung giải thích triệt tiêu/tăng cường và chuyển động của phần tử. Đây là kiểm tra nội dung nội bộ, không phải xác nhận SGK hay thay thế duyệt của giáo viên. NEEDS_REVIEW=0 chỉ nói các câu đã được phân loại theo nội dung hiện có; không xác nhận độ phủ chính thức KNTT.

| Bài | Câu đã phân loại / 5 | Ví dụ nghiệm thu / 2 | KEEP | REVISE | REPLACE | NEEDS_REVIEW | Phát hiện / cải thiện đã xác nhận trong lô này | Giáo viên cần duyệt |
|---|---:|---:|---:|---:|---:|---:|---|---|
| `10-intro` | 5 | 2 | 2 | 3 | 0 | 0 | Đúng/sai đo lặp; q4 nhận biết, q5 hạ mức; q3 trung bình 2, 4, 6 s = 4 s. | Chuẩn đầu ra KNTT. |
| `10-measure` | 5 | 2 | 3 | 2 | 0 | 0 | Phân biệt sai số hệ thống/độ phân tán; u=d/2 cho độ chia đã nêu. | Chuẩn đầu ra KNTT. |
| `10-speed` | 5 | 2 | 3 | 2 | 0 | 0 | Dữ kiện đi–quay lại; q3 tốc độ = tổng quãng đường/thời gian. | Quy ước dấu trong toàn bộ ví dụ. |
| `10-acceleration` | 5 | 2 | 3 | 2 | 0 | 0 | Tách độ dốc dây cung/tiếp tuyến; q3 gia tốc trung bình = 3 m/s². | Đồ thị trong các câu còn lại. |
| `10-freefall` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu chiều dương, bỏ cản; q3 thời gian/quãng rơi dùng cùng mô hình. | Điều kiện mô hình. |
| `10-kinematics` | 5 | 2 | 3 | 2 | 0 | 0 | Tách dữ kiện x–t khỏi diện tích v–t; q3 nêu rõ a không đổi. | Đồ thị trong các câu còn lại. |
| `10-projectile` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu cùng độ cao đầu/cuối, bỏ cản; q3 tầm xa có đủ giả thiết. | Phạm vi mô hình. |
| `10-forces` | 5 | 2 | 3 | 2 | 0 | 0 | Kiểm tra cộng vectơ vuông góc; q3 hợp lực 6–8–10 N. | Biểu diễn lực. |
| `10-equilibrium` | 5 | 2 | 3 | 2 | 0 | 0 | Tình huống cân bằng động; q3 nêu hợp lực cần bù 11 N. | Điều kiện cân bằng. |
| `10-friction` | 5 | 2 | 3 | 2 | 0 | 0 | Phân biệt ma sát nghỉ/trượt; q3 nêu N=mg và μₙ để tính ngưỡng. | Giới hạn ma sát nghỉ. |
| `10-energy` | 5 | 2 | 2 | 3 | 0 | 0 | Gắn dấu công với định lí động năng; q3 làm rõ lực không đổi. | Quy ước dấu. |
| `10-power` | 5 | 2 | 3 | 2 | 0 | 0 | Cùng công, khác thời gian; q3 dùng P=A/t đúng đơn vị. | Cách mô hình hóa công. |
| `10-kinetic` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu mốc thế năng; q3 động năng 36 J tính đúng. | Quy ước mốc. |
| `10-momentum` | 5 | 2 | 3 | 2 | 0 | 0 | Giới hạn bảo toàn vào hệ cô lập; q3 cộng động lượng có dấu. | Điều kiện hệ. |
| `10-circular` | 5 | 2 | 3 | 2 | 0 | 0 | Phân biệt tốc độ/vận tốc; q3 gia tốc hướng tâm 8 m/s². | Mô hình tròn đều. |
| `10-deformation` | 5 | 2 | 3 | 2 | 0 | 0 | Giới hạn đồ thị trong miền Hooke; q3 nêu rõ miền tuyến tính. | Dấu/độ dốc đồ thị. |
| `11-osc` | 5 | 2 | 3 | 2 | 0 | 0 | Xét x=0 để phân biệt tốc độ/vận tốc có dấu; q3 nêu rõ con lắc lí tưởng và bỏ cản. | Ký hiệu dao động. |
| `11-osc-energy` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu lò xo lí tưởng/mốc thế năng; q3 yêu cầu bỏ qua lực cản. | Hệ năng lượng. |
| `11-damping` | 5 | 2 | 4 | 1 | 0 | 0 | Tách tắt dần khỏi cộng hưởng; q3 so sánh năng lượng với cùng k. | Phạm vi thiết bị. |
| `11-wavelength` | 5 | 2 | 4 | 1 | 0 | 0 | So sánh f, λ khi v cố định; q3 λ=v/f. | Điều kiện truyền sóng. |
| `11-standing` | 5 | 2 | 4 | 1 | 0 | 0 | Giải thích nút do triệt tiêu, bụng do tăng cường; phân biệt phần tử đứng yên/dao động tại chỗ và khoảng nút–bụng λ/4. | Điều kiện biên, thuật ngữ SGK. |
| `11-interf` | 5 | 2 | 4 | 1 | 0 | 0 | Hai nguồn cùng pha/ổn định; q3 hiệu đường đi bằng 2λ. | Điều kiện giao thoa. |
| `11-field` | 5 | 2 | 2 | 3 | 0 | 0 | q4 chỉ chấp nhận “cường độ điện trường”, version 2; q3 nêu điện tích điểm trong chân không. | Ký hiệu/đơn vị. |
| `11-potential` | 5 | 2 | 3 | 2 | 0 | 0 | Ghi quy ước UAB=VA−VB, chiều A→B; các câu khái niệm và tính toán đã đối chiếu. | 2 ví dụ còn lại; quy ước hiệu điện thế. |
| `11-capacitor` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu tụ lí tưởng, C cố định; q3 nêu tụ tuyến tính và năng lượng. | Giới hạn mô hình. |
| `11-current` | 5 | 2 | 3 | 2 | 0 | 0 | Ampe kế nối tiếp; q3 nêu điện trở thuần và nguồn một chiều. | Cách mắc dụng cụ. |
| `11-electric-power` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu điều kiện công suất; q3 giới hạn thiết bị thuần trở/dòng một chiều. | Điều kiện công suất. |
| `11-source` | 5 | 2 | 4 | 1 | 0 | 0 | Nêu nguồn phát; U=ℰ−Ir và độ dốc đường U(I) giữ. | Quy ước nguồn. |
| `11-circuit` | 5 | 2 | 4 | 1 | 0 | 0 | So sánh nối tiếp/song song; dòng mạch và điện trở tương đương giữ. | Cấu trúc mạch. |
| `11-lens-extension` | 5 | 2 | 3 | 2 | 0 | 0 | Vật trong tiêu cự/d=f; q3 nêu thấu kính mỏng và vật thật. | Giáo viên xác nhận phạm vi mở rộng. |
| `11-gravity-elective` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu khối lượng điểm, r giữa hai tâm; hai câu dùng quy luật nghịch đảo bình phương. | Giáo viên xác nhận chuyên đề tự chọn. |
| `12-thermal` | 5 | 2 | 1 | 4 | 0 | 0 | Nêu quy ước dấu trong q1/q3/q5; cả câu nội năng và giải phóng công đã ghi rõ quy ước. | 2 ví dụ còn lại; ký hiệu theo SGK. |
| `12-temperature` | 5 | 2 | 4 | 1 | 0 | 0 | Phân biệt độ chênh Celsius và tỉ số nhiệt độ tuyệt đối; phép đổi mốc Kelvin giữ. | Thang nhiệt độ. |
| `12-phase` | 5 | 2 | 3 | 2 | 0 | 0 | Chất tinh khiết nóng chảy đẳng nhiệt; q3 nêu băng ở 0 °C và nóng chảy hoàn toàn. | Điều kiện chuyển pha. |
| `12-specific-heat` | 5 | 2 | 3 | 2 | 0 | 0 | Giữ m,c không đổi; q3 nêu nước lỏng, không thất thoát nhiệt. | Điều kiện áp dụng. |
| `12-calorimetry` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu cách nhiệt, bỏ qua nhiệt dung bình; phương trình cân bằng và trọng số khối lượng giữ. | 2 ví dụ còn lại; bảo toàn năng lượng. |
| `12-isothermal` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu lượng khí cố định; q3 xác định rõ khí kín/đẳng nhiệt. | Giả thiết khí lí tưởng. |
| `12-isochoric` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu bình cứng kín; q3 cố định lượng khí, q5 áp dụng định luật đẳng áp. | Điều kiện biến đổi. |
| `12-magnet` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu hạt chỉ chịu Lorentz; q3 tách lực từ khỏi lực điện. | Hướng vectơ. |
| `12-induction` | 5 | 2 | 3 | 2 | 0 | 0 | Gắn emf với tốc độ biến thiên từ thông; q3 hỏi suất điện động trung bình qua mỗi vòng. | Quy ước từ thông. |
| `12-magnetic-force` | 5 | 2 | 3 | 2 | 0 | 0 | Nêu góc giữa dòng và B; q3 giới hạn dây thẳng trong từ trường đều. | Chiều lực. |
| `12-atom` | 5 | 2 | 4 | 1 | 0 | 0 | Đồng vị cùng Z, khác N; q3 N=A−Z cho carbon-14. | Ký hiệu hạt nhân. |
| `12-half-life` | 5 | 2 | 4 | 1 | 0 | 0 | Giá trị kì vọng mẫu lớn; tỉ lệ sau hai chu kì và đặc trưng đồng vị giữ. | Diễn giải xác suất. |
| `12-nuclear` | 5 | 2 | 3 | 2 | 0 | 0 | Tách hoạt độ Bq khỏi liều hấp thụ; q3 nêu rõ hằng số phân rã. | Nguồn/che chắn cần duyệt. |
| `12-ac-elective` | 5 | 2 | 4 | 1 | 0 | 0 | Giới hạn U₀=√2U cho sin thuần; RMS và chu kì giữ. | Giáo viên xác nhận phần mở rộng. |
| `12-quantum-elective` | 5 | 2 | 4 | 1 | 0 | 0 | Nêu mô hình photon một-photon; năng lượng và ngưỡng quang điện giữ. | Giáo viên xác nhận phần mở rộng. |
| `newton-discovery` | 5 | 2 | 4 | 1 | 0 | 0 | Đúng/sai bốn ý, hợp lực/định luật I; hai phép tính số độc lập đúng. | Đối chiếu chuẩn lớp 10. |
| `wave-discovery` | 5 | 2 | 2 | 2 | 1 | 0 | Câu truyền sóng làm rõ dao động/năng lượng; câu bước sóng thay nút; hai phép tính đúng. | Đảm bảo bài nút riêng ở `11-standing`. |
| `ideal-gas-discovery` | 5 | 2 | 1 | 4 | 0 | 0 | Bốn ý trạng thái khí; Kelvin đúng; hai câu số nêu lượng khí cố định. | Đối chiếu chuẩn lớp 12. |

Mỗi bài có 5 câu và 2 ví dụ theo kiểm kê catalog. “Ví dụ nghiệm thu” đếm ví dụ đã tự giải, so với dữ kiện/đơn vị và kiểm tra điều kiện áp dụng trong ngữ cảnh bài học. Tổng phân loại câu trong bảng bằng 245; bảng ghi nhận **98/98 ví dụ** đã kiểm tra. Không phát hiện đáp số sai; kết quả này không xác nhận riêng tính đúng của mọi khẳng định lí thuyết hoặc độ phủ chương trình.

### Nguồn và mức xác minh

- Ba PDF người dùng cung cấp được trích xuất và xem trang có đồ thị/hình cục bộ: đề lớp 10 (6 trang, trong đó có hai mã đề, thời gian in trên đề 45 phút), lớp 11 (8 trang, có hai đề tham khảo, mỗi đề ghi 50 phút), và file tên “15 phút” lớp 12 (5 trang, phần đề ghi 50 phút). Chỉ dùng để tham khảo hình thức: trắc nghiệm một đáp án, đúng/sai bốn ý theo tình huống, đọc đồ thị/bảng, thí nghiệm, trả lời ngắn và tự luận. Không dùng làm căn cứ khoa học/chương trình, không sao chép hàng loạt.
- Đã xác nhận bản ghi chính thức của Chính phủ về Thông tư 13/2022/TT-BGDĐT và nội dung trang ghi rõ văn bản sửa đổi Chương trình GDPT ban hành kèm Thông tư 32/2018/TT-BGDĐT: https://vanban.chinhphu.vn/default.aspx?pageid=27160&docid=206343. Đây mới là xác minh metadata/phả hệ văn bản, **không phải** đối chiếu yêu cầu cần đạt môn Vật lí theo từng lớp.
- Bản chương trình môn Vật lí và các SGK Kết nối tri thức lớp 10–12 chưa được đọc đối chiếu trực tiếp; tài liệu công thức/ký hiệu sẵn có của dự án dựa trên nguồn thứ cấp. Vì vậy không ghi số trang SGK, không kết luận độ phủ chương trình và mọi nội dung/cách dùng ký hiệu cần giáo viên duyệt trước khi tuyên bố phù hợp KNTT.

### Kết quả kiểm thử và điểm đã xử lý

Sau cập nhật bốn ý, regression tập trung ban đầu **PASS 23/23** (`learning-content`, `learning-question-versions`, `learning-grade11-12`, `question-engine`). Sau khi phân loại toàn bộ ngân hàng và bổ sung điều kiện/phiên bản, regression cuối **PASS 26/26**. Kiểm tra cấu trúc xác nhận 245 câu, 49 câu đúng/sai đều có bốn ý, không có ID trùng. Browser QA cũng đã chạy các câu đúng/sai bốn ý ở câu discovery và ba bài lớp 10/11/12.

Các lỗi/điểm đã sửa có test liên quan: `12-thermal-q1` nêu quy ước dấu; sai lệch chấp nhận kết quả làm tròn lực hấp dẫn; chấm năng lượng photon không được chấp nhận đáp số 0; Kelvin nêu đúng mốc tuyệt đối; câu sóng dừng không hỏi nút khi bài chưa dạy nút; một ý câu thấu kính, dòng điện, nguồn điện và đẳng tích được sửa để không lạc khỏi tình huống. Các test này không chứng minh toàn bộ nội dung đúng.

**Release gate cuối: PASS** trên code cuối: `npm run check:release` exit 0; **371/371 Node tests**, static checks (235 JS modules, 517 relative imports, 680 named exports), production build, browser QA và online/Service Worker retirement checks đều PASS. Browser QA bao gồm Learning readers, bốn ý đúng/sai, ôn tập, lưu/mở lại tiến độ, mobile/desktop và các route chính; online checks xác nhận retire worker không mất dữ liệu. Git branch `release/2.5-rc-kntt`, HEAD `e8ff0171c010cafa74e14f7be2c3742ae6d803b7`; giữ nguyên mọi thay đổi có trước, không commit/push/deploy.

## Các checkpoint lịch sử

Đã đọc nội dung kết xuất của toàn bộ 49 bài (17 lớp 10, 16 lớp 11, 16 lớp 12), 245 câu và 98 ví dụ. Đây là mốc **đọc toàn văn**, không phải nghiệm thu từng câu/ví dụ: việc tự giải độc lập, phân loại KEEP/REVISE/REPLACE/NEEDS_REVIEW và đối chiếu chương trình cho toàn bộ ngân hàng vẫn chưa hoàn tất. Không có nguồn SGK gốc được kiểm chứng trong phiên này; ma trận ký hiệu và kiểm toán công thức hiện có dựa trên nguồn thứ cấp, chưa thay thế xác nhận của giáo viên.

Các sửa đổi mới trong lượt tiếp tục:

| Phạm vi | Sửa đổi | Dữ liệu/phiên bản |
|---|---|---|
| `wave-discovery` | Thay câu hỏi nút sóng đặt lệch nội dung bằng câu hỏi định nghĩa bước sóng phù hợp mục tiêu bài. | Giữ ID `w3-short-node`; tăng version lên 2 để attempt cũ không bị nhận là cùng bộ câu. Bài `11-standing` vẫn dạy và hỏi riêng về nút sóng. |
| `ideal-gas-discovery` | Sửa phương án đúng về Kelvin: lí do là mốc 0 tuyệt đối, không phải nhiệt độ Kelvin không thể âm. | Giữ ID; tăng version lên 2. |
| `12-thermal` | Đưa quy ước dấu của A và Q vào ngay đề câu định luật I. | Giữ ID; tăng version lên 2. |
| Builder Learning 11–12 | Bỏ gán q4/q5 “vận dụng cao” chỉ theo số thứ tự; câu từ khóa q4 được xếp nhận biết, câu so sánh một bước q5 xếp vận dụng. | Không đổi ID, nội dung, đáp án hoặc cách chấm của các câu này. |

Test mới kiểm tra các phiên bản và nhãn mức trên toàn bộ câu do builder sinh. Test mục tiêu: **PASS 19/19** (`learning-content`, `learning-question-versions`, `learning-grade11-12`, `question-engine`). Sau các sửa đổi code cuối, **`npm run check:release` PASS**: 364/364 Node tests, syntax/import/export checks, production build, browser QA và online/Service Worker retirement checks; exit code 0. Có kiểm thử backup v1 và đánh dấu phiên bản cũ trong bộ test Learning; không xóa hoặc reset dữ liệu người học.

**Phân loại toàn ngân hàng: CHƯA HOÀN TẤT.** Không gán KEEP cho các câu chỉ vì chưa sửa; chưa có bảng đếm KEEP/REVISE/REPLACE/NEEDS_REVIEW đáng tin cậy theo từng bài. Kiểm kê hiện tại có 49 câu đúng/sai, trong đó 46 câu chỉ có hai ý; chỉ ba câu discovery đã chuyển sang bốn ý. Đây là phần nâng cấp nội dung còn rõ ràng, chưa hoàn tất. Có sáu câu số không có metadata `verification` trên chính câu hỏi; chúng có phép tính độc lập ở test nội dung, nhưng cần hoàn tất rà lời giải, đơn vị và dung sai từng câu. Các nội dung mở rộng cần giáo viên xác nhận theo hồ sơ hiện có gồm phạm vi thấu kính hội tụ lớp 11, lực Lorentz lớp 12, cách dùng ký hiệu theo sách in và vị trí các chuyên đề tự chọn.

## Checkpoint tiếp tục: thấu kính và hấp dẫn

Đã đọc bước đầu toàn văn `11-lens-extension` và `11-gravity-elective`, gồm 10 câu và 4 ví dụ; chưa nghiệm thu học thuật, chưa đối chiếu trực tiếp SGK và cần giáo viên duyệt vị trí nội dung mở rộng/tự chọn. Thấu kính: với f=10 cm, d=30 cm thì d′=15 cm; d=5 cm thì d′=−10 cm; tại d=f tia ló song song trong mô hình lí tưởng. Hai câu lựa chọn, câu hai ý, câu số và câu từ khóa đã đọc; hoạt động dùng màn di động thực sự có trong mô phỏng quang học. Hấp dẫn: 6,67×10⁻¹¹×2×3=4,002×10⁻¹⁰ N, làm tròn ba chữ số có nghĩa thành 4,00×10⁻¹⁰ N; tăng r gấp đôi/gấp ba làm lực còn 1/4 và 1/9. Hai câu lựa chọn, câu hai ý, câu số và câu từ khóa đã đọc.

Câu `11-gravity-elective-q3` trước đây từ chối 4,00×10⁻¹⁰ N dù đây là kết quả làm tròn nêu trong ví dụ cùng bài. Tăng dung sai tuyệt đối từ 10⁻¹³ lên 5×10⁻¹³ N, giữ ID, phiên bản và đáp số chưa làm tròn. Test độc lập chấp nhận kết quả làm tròn, từ chối 0 và 4,02×10⁻¹⁰ N. Lệnh `node --test tests/learning-grade11-12.test.js tests/question-engine.test.js` PASS 9/9. Nguồn đối chiếu hiện là quy ước vật lí và kiểm toán công thức/ma trận kí hiệu dự án dựa trên nguồn thứ cấp, không phải bản SGK gốc.

Cũng đã đọc bước đầu `wave-discovery`: hai ví dụ cho 2,5×1,2=3,0 m/s và 6/4=1,5 m; hai câu số cho 6 m/s và 0,5 m; câu bốn ý cho λ=0,60 m, T=0,20 s, khoảng đỉnh–đáy 0,30 m và v=3 m/s. Câu `w3-short-node` hỏi nút sóng dừng nhưng bài này chưa giải thích khái niệm nút: cần bổ sung kiến thức phù hợp hoặc thay câu có kiểm soát phiên bản và kiểm tra lại liên kết ôn tập. Chưa xử lý điểm này.

Đã đọc bước đầu `12-thermal`: ví dụ cho ΔU=500−200=300 J và ΔU=100 J khi nhận công 100 J, đoạn nhiệt. Năm câu cho lựa chọn a, đúng/sai Đ/S, 300 J, nội năng, lựa chọn b. Câu `12-thermal-q1` cần nêu quy ước dấu ngay trong đề, thay vì chỉ nói “theo SGK”; các nhãn vận dụng cao của q4–q5 cần được đánh giá lại theo thao tác thực tế. Chưa sửa các điểm này và chưa đối chiếu trực tiếp SGK.

Cộng dồn 33/49 bài, 165/245 câu và 66/98 ví dụ đã đọc bước đầu; chưa có phân loại KEEP/REVISE/REPLACE đầy đủ. Tiếp tục xử lý khoảng trống về nút sóng và câu nhiệt, các bài lớp 12 còn lại và `newton-discovery`, rồi quay lại nghiệm thu từng bài. Chưa kiểm tra độc lập từng mục đã đọc bước đầu trong các checkpoint cũ. Kết quả release gate phải được ghi theo lần chạy trên mã cuối, không suy từ checkpoint lịch sử.

`npm run check:release` PASS, exit 0, sau thay đổi dung sai: core, build, browser và online/SW retirement. Kiểm thử tự động không thay thế việc tự giải và giáo viên duyệt; release này không có nghĩa toàn bộ nâng cấp Learning đã hoàn thành.

## Checkpoint tiếp theo: tụ điện đến mạch điện

Đã đọc bước đầu năm bài `11-capacitor`, `11-current`, `11-electric-power`, `11-source`, `11-circuit`: 25 câu và 10 ví dụ. Đáp số câu số lần lượt 0,01 J; 2 A; 24 W; 10 V; 10 Ω. Ví dụ đã tính lại: ½×200×10⁻⁶×10²=0,01 J và 4 μF×12 V=48 μC; 12/6=2 A và 9/0,5=18 Ω; 12×2=24 W và 60×1800=108000 J; 12−2×1=10 V và 9/(8+1)=1 A; 4+6=10 Ω và 6×3/(6+3)=2 Ω. Chưa đối chiếu SGK và giáo viên chưa duyệt.

Đã làm rõ I=Δq/Δt là dòng trung bình; bổ sung điều kiện nguồn đang phát điện cho `11-source-q3` và ví dụ, cùng điều kiện công suất không đổi cho ý nghĩa ví dụ. Giữ ID, đáp án và phiên bản. Test tập trung `node --test tests/learning-grade11-12.test.js tests/learning-content.test.js tests/question-engine.test.js` PASS 12/12. Release gate cuối NOT RUN trên mã hiện tại.

Cộng dồn 29/49 bài, 145/245 câu, 58/98 ví dụ đã đọc bước đầu; 22 câu chỉnh diễn đạt, 3 câu thay nội dung có phiên bản, 220 câu chưa sửa. Chưa đủ bằng chứng nghiệm thu toàn bộ. Bài kế tiếp `11-lens-extension`; còn `newton-discovery`, các bài lớp 11 còn lại và lớp 12 cần rà đầy đủ.

## Checkpoint mới: từ dao động tắt dần đến điện thế

Đã đọc bước đầu `11-damping`, `11-wavelength`, `11-standing`, `11-interf`, `11-field`, `11-potential`: 30 câu và 12 ví dụ. Đáp số tính lại theo thứ tự: 25%, 3 m, 1 m, 2λ, 18 V/m, 0,0001 J. Các cặp ví dụ lần lượt: 25% và xu hướng biên độ giảm; 3 m và f=4 Hz, T=0,25 s; 1 m và 0,50 m; 8/4=2 và 3/6=0,5 bước sóng; 18 V/m và 20 V/m sang phải; 0,0001 J và 7 V. Nội dung định tính và các nhiễu đã đọc, chưa được giáo viên duyệt độc lập hay đối chiếu toàn văn SGK.

Đã làm rõ giả thiết cùng độ cứng và xét năng lượng tại biên cho câu `11-damping-q3` (giữ ID, đáp án, phiên bản); phân biệt cùng/ngược pha với triệt tiêu hoàn toàn trong giao thoa; làm rõ ví dụ số dao động toàn phần và điện tích thử. Test `node --test tests/learning-grade11-12.test.js tests/learning-content.test.js tests/question-engine.test.js` PASS 12/12. Release gate trên mã mới nhất NOT RUN.

Tổng đã đọc bước đầu 24/49 bài, 120/245 câu, 48/98 ví dụ; 21 câu sửa diễn đạt, 3 câu thay nội dung có phiên bản, 221 câu chưa sửa. Các số này không chứng minh nghiệm thu học thuật. Tiếp tục từ `11-capacitor`; còn `newton-discovery` và toàn bộ lớp 12 chưa rà đầy đủ trong vòng này.

## Checkpoint tiếp theo: dao động lớp 11

Đã đọc bước đầu hai bài `11-osc`, `11-osc-energy` cùng 10 câu và 4 ví dụ. Tính lại ví dụ: ω=2π rad/s cho f=1 Hz, A=0,04 m=4 cm; m=1 kg và k=4π² N/m cho T=1 s; k=200 N/m, A=0,1 m cho W=1 J; 0,8−0,3=0,5 J. Hai câu số có đáp án lần lượt 1 s và 1 J. Câu đúng/sai về tốc độ ở biên đã làm rõ phân biệt tốc độ với vận tốc có dấu; lí thuyết năng lượng được giới hạn vào con lắc lò xo nằm ngang, mốc thế năng ở cân bằng. Cách nói về hình chiếu chuyển động tròn cũng đã được làm rõ. Câu giữ nguyên ID, đáp án và phiên bản; nội dung đánh giá không đổi. Chưa nghiệm thu toàn bài hoặc đối chiếu trực tiếp SGK.

Cộng dồn đã đọc bước đầu 18/49 bài, 90/245 câu, 36/98 ví dụ; 20 câu chỉnh diễn đạt, 3 câu thay nội dung có phiên bản, 222 câu chưa sửa. Các con số chưa sửa không đồng nghĩa KEEP. Bài tiếp theo `11-damping`; vẫn phải rà `newton-discovery` và các bài chưa kiểm. Test `node --test tests/learning-grade11-12.test.js tests/learning-content.test.js tests/question-engine.test.js`: PASS 12/12 sau thay đổi. Release gate trên mã mới nhất: NOT RUN; kết quả PASS dưới đây thuộc checkpoint trước.

## Checkpoint mới nhất: câu bốn ý và phiên bản

Phạm vi đọc học thuật toàn văn vẫn chỉ được chứng minh cho 16 bài từ các checkpoint trước; chưa xác nhận 49/49 bài, 245/245 câu hoặc 98/98 ví dụ. Không dùng các đoạn mã lớp 11–12 đã đọc một phần để tăng số bài đã hoàn thành.

Đã biên soạn lại ba câu giữ ID và tăng `version:2`: `n3-tf-forces`, `w3-tf-phase`, `g3-tf-model`. Mỗi câu có tình huống chung, bốn ý và giải thích riêng. Newton: m=2 kg, F=6 N, lực cản 2 N, v₀=4 m/s, Δt=2 s; tính độc lập hợp lực 4 N, a=2 m/s² và v=8 m/s, khóa Đ/S/S/Đ. Sóng: hai đỉnh tại 0,20 và 0,80 m, f=5 Hz; λ=0,60 m, T=0,20 s, v=3 m/s, khóa Đ/Đ/S/Đ. Khí: p₁=100 kPa,V₁=3 L,T₁=300 K,V₂=2 L,T₂=400 K; p₂=200 kPa, khóa Đ/S/Đ/S. Câu sóng dùng SVG tự biên soạn, hình chụp không gian có trục vị trí và dữ kiện thay thế cho người dùng trình đọc màn hình.

Baseline vẫn 49 bài/245 câu/98 ví dụ; 95 lựa chọn, 49 đúng/sai (3 câu bốn ý, 46 câu hai ý), 52 số, 49 từ khóa. Cộng dồn 19 câu chỉnh diễn đạt từ các vòng trước, 3 câu thay nội dung có phiên bản, 223 câu còn lại chưa chỉnh; con số 223 chưa phải KEEP đã nghiệm thu. Các câu chưa kiểm định đầy đủ phải ghi NEEDS_REVIEW, không tự chuyển thành KEEP. Chưa hoàn thành bảng quyết định độc lập cho từng câu hoặc bảng nghiệm thu cuối từng bài.

Sửa lỗi chấm độc lập: trước đây ngưỡng tối thiểu `Number.EPSILON` khiến câu năng lượng photon 3,313×10⁻¹⁹ J có thể nhận đáp án 0. Nay sai số máy được tính theo độ lớn đại lượng; test kiểm tra đúng, 0, trong và ngoài dung sai. Đây là lỗi engine, không sửa khóa đáp án photon.

Storage thêm tùy chọn `attempt.questionVersions` trong schema v1, lưu phiên bản từng câu khi nộp bài đầy đủ. Backup cũ không có trường này vẫn đọc được. Khi mở phiên bản mới, điểm cũ còn nguyên và UI nhận diện là điểm bộ câu/phiên bản trước. Danh sách câu sai giữ ID để gợi ý ôn. Không xóa dữ liệu khi mở bài. Lần nộp đầy đủ mới cập nhật kết quả gần nhất theo hành vi hiện có.

Đã xem tổng quan trực quan các trang đề lớp 11–12 bằng ảnh render, gồm đồ thị năng lượng–li độ, sóng theo vị trí, bảng p–V, đồ thị nhiệt độ–nhiệt lượng và thiết lập thí nghiệm. Chưa kiểm định đáp án từng câu của PDF; không khẳng định xuất xứ chính thức. Tra SciSpace: [Brassil và Couch, 2019](https://scispace.com/papers/multiple-true-false-questions-reveal-more-thoroughly-the-4s4s2yo8t6?utm_source=chatgpt&utm_medium=tool) cung cấp bối cảnh về định dạng nhiều nhận định trong khoa học bậc đại học; không phải bằng chứng đối chiếu chương trình THPT KNTT hoặc hiệu quả trực tiếp ở PhysicsLab.

Kiểm thử: test mục tiêu versions/store/content/revision đạt 15/15 trước khi thêm regression photon; bộ engine+versions gồm regression photon đạt 9/9. Release lần đầu FAIL ở assertion chuỗi lịch sử Revision đã thay hợp lệ; đã cập nhật assertion sang nhãn lịch sử mới và thêm browser test chấm 100%/75%, nộp bài, kiểm tra phiên bản, reload và ôn sai ở cả ba lớp. Kiểm tra ảnh trên điện thoại cho thấy chữ nhỏ; đã tăng cỡ nhãn và bỏ lề mặc định. Một lần browser test bắt bố cục ngay khi resize bị FAIL; test nay đợi đúng điều kiện bố cục ổn định, vẫn kiểm tra ảnh tải thành công và nằm trong viewport. **PASS `npm run check:release` trên mã cuối**: unit, build, browser và online/SW retirement, exit code 0. Ảnh kiểm tra cuối: `work/browser-qa-1797736716563/wave-question-320.png` (đã xem trực quan); bản thân release PASS không chứng minh học thuật toàn ngân hàng.

Bước tiếp theo bắt buộc: rà toàn văn `newton-discovery`, 16 bài lớp 11, 16 bài lớp 12 và trở lại đối chiếu 16 bài đã đọc; tự giải tất cả câu/ví dụ còn thiếu; hoàn thiện phân loại từng câu, tình huống nhiệt và bảng/đồ thị cho các chương, kiểm tra liên kết hoạt động, đối chiếu KNTT, rồi nghiệm thu. Không cần xin lại quyền để làm các bước này.

## Trước và hiện tại

### Checkpoint tiếp tục từ 10-freefall

Đã đọc thêm 12 bài, 60 câu và 24 ví dụ: từ `10-freefall` đến `10-deformation` theo thứ tự catalog. Cộng với checkpoint trước là 16 bài, 80 câu, 32 ví dụ đã đọc bước đầu. Chưa nghiệm thu học thuật hoặc hoàn thành nâng cấp sư phạm toàn bộ các bài này.

Chi tiết phép giải và thay đổi của 8 bài đầu nằm tại [bảng kiểm lô rơi tự do–công suất](BATCH_GRADE10_FREEFALL_POWER.md). Bốn bài cuối: cơ năng q1=b, q2=Đ/S, q3=36 J, q4=cơ năng, q5=b; động lượng q1=b, q2=Đ/S, q3=5 kg·m/s, q4=xung lượng, q5=a; tròn đều q1=b, q2=Đ/S, q3=8 m/s², q4=chu kì, q5=b; Hooke q1=b, q2=Đ/S, q3=0,20 m, q4=độ cứng, q5=b. Ví dụ lần lượt: 36 J và √(2×10×5)=10 m/s; 2×3+1×(−1)=5 kg·m/s và (2×4)/(2+2)=2 m/s; 4²/2=8 m/s² và f=5/10=0,5 Hz, T=2 s; 6/30=0,20 m và (5−2)/(0,10−0,04)=50 N/m.

Đã sửa thêm 14 câu về diễn đạt hoặc giả thiết; cộng dồn 19 câu sửa, 226 câu chưa sửa, 0 thay mới. “Chưa sửa” không đồng nghĩa đã xác nhận tốt. ID, loại và đáp án giữ nguyên. Đã sửa chỗ nhầm tiềm ẩn độ dốc k của đồ thị độ lớn lực–độ dãn với độ dốc −k của thành phần lực đàn hồi–độ biến dạng có dấu; làm rõ lực không đổi trong định nghĩa xung lượng và khối lượng không đổi khi so sánh động năng.

PASS sau mỗi lô: 13 test Learning content/question engine/store. Release gate ở mục dưới là kết quả của checkpoint trước; **chưa chạy release gate cho các thay đổi trong lô mới này**. Chưa có QA trực quan riêng cho nội dung mới, chưa thêm đúng/sai bốn ý hoặc câu đọc đồ thị mới, chưa xử lí phiên bản cho câu thay bản chất. Bài tiếp theo: `newton-discovery` để kết thúc lượt đọc lớp 10, sau đó lớp 11. Các đoạn thống kê lịch sử bên dưới mô tả checkpoint trước và được giữ để truy vết.

Tại checkpoint lịch sử này: 49 bài (lớp 10/11/12: 17/16/16), 245 câu, 245 liên kết bài tập, 98 ví dụ và 49 đối tượng hoạt động thực hành. Có 95 câu lựa chọn, 49 đúng/sai, 52 câu số, 49 trả lời ngắn theo từ khóa. Khi đó cả 49 câu đúng/sai còn hai ý; trạng thái hiện tại đã được cập nhật ở phần trên (49 câu đều có bốn ý). Nhãn hiện có: 49 nhận biết, 52 thông hiểu, 67 vận dụng, 77 vận dụng cao; chưa xác minh tính hợp lí của nhãn.

Bộ ôn lọc ngân hàng chính theo bài và chủ đề: về cấu trúc có thể dùng lại cả 245 câu, không phải 245 bản sao. Chưa xác minh mọi tham chiếu hoặc bộ khác. Đã đọc bốn bài đầu `10-intro`, `10-measure`, `10-speed`, `10-acceleration`, cùng 20 câu và 8 ví dụ; đây là lượt đọc ban đầu, chưa phải nghiệm thu học thuật. Đã chỉnh 5 câu: `10-intro-q3`, `10-intro-q5`, `10-acceleration-q2`, `10-acceleration-q3`, `10-acceleration-q4`; giữ nguyên bản chất câu, ID, đáp án và cách chấm. 240 câu còn lại chưa chỉnh; 0 câu thay mới. Các bài còn lại chưa được rà soát đầy đủ trong vòng này.

- `10-intro`: làm rõ hai đoạn lí thuyết; câu q3 có bối cảnh và giải thích giá trị trung bình; q5 làm rõ giới hạn kết luận.
- `10-measure`: phân biệt độ chia với khả năng đọc và nêu nửa độ chia là quy ước cho ví dụ, không bao gồm mọi nguồn sai số. Ví dụ 0,10/2 = 0,05 cm và 0,1/5,0 × 100% = 2% đã tính lại.
- `10-speed`: làm rõ giả thiết chuyển động thẳng, đổi chiều một lần trong ví dụ; độc lập tính s = 50 m, Δx = 10 m, v̄ = 1 m/s và 72/3,6 = 20 m/s. Làm rõ trường hợp trung bình cộng hai tốc độ.
- `10-acceleration`: phân biệt gia tốc trung bình từ hai số đo với gia tốc tức thời là độ dốc tiếp tuyến; q2–q4 và ví dụ được làm rõ. Tính lại (14 − 2)/4 = 3 m/s², thời điểm dừng 20/5 = 4 s. Đây là chỗ diễn đạt chưa đủ điều kiện trong bản cũ; không thay khóa đáp án.

Chưa hoàn tất đối chiếu chương trình gốc hay giáo viên duyệt; không coi các bài trên đã được nghiệm thu toàn diện.

Builder lớp 11/12 mặc định ý a đúng, b sai và gán mức theo vị trí; cần biên soạn từng tình huống và phân loại lại theo thao tác thực tế. Engine hỗ trợ lựa chọn, đúng/sai, số và từ khóa; chưa có tự luận với rubric. Số chấp nhận dấu phẩy/chấm và đơn vị tùy chọn khi trùng kí hiệu chuẩn hóa; chưa chuyển đổi đơn vị tương đương. Store v1 lưu điểm theo bài và ID câu sai: phải thiết kế phiên bản hoặc ánh xạ bảo toàn lịch sử trước khi thay đổi bản chất câu. Chưa kết luận lỗi khoa học hoặc ghi ví dụ trước/sau vì chưa kiểm định và sửa câu.

## Nguồn và kiểm thử

Người dùng bổ sung [hướng dẫn gốc](../../PHYSICSLAB_QUESTION_DESIGN_STANDARD.md), đã đọc. Ba PDF người dùng cung cấp nằm ngoài repository và đã mở được: 6 trang lớp 10, 8 trang lớp 11, 5 trang lớp 12; đã render và xem tổng quan sáu trang lớp 10, bao gồm các đồ thị, nhưng chưa kiểm tra chi tiết tất cả hình và chưa xem trực quan đề lớp 11–12. Chúng là mẫu tham khảo, không xác nhận độc lập xuất xứ hoặc đáp án. [Tài liệu bồi dưỡng của Bộ GDĐT](https://moet.gov.vn/content/vanban/Lists/VBDH/Attachments/3491/6--mon-vat-ly--lop-10-ban-chinh-thuc-ngay-06-9-2023signed-2909869.pdf#page=133) liệt kê các bài Kết nối tri thức lớp 10 về phép đo, độ dịch chuyển, tốc độ và gia tốc; đây là đối chiếu tên và trình tự chủ đề, chưa thay cho đọc toàn văn SGK hoặc kiểm tra từng yêu cầu. Cần giáo viên duyệt phân lớp, chương và nội dung tự chọn/mở rộng. [Lichtenberger và cộng sự](https://scispace.com/papers/enhanced-conceptual-understanding-through-formative-g9dqpqbq1uxv?utm_source=chatgpt&utm_medium=tool), tra qua SciSpace, là bối cảnh đánh giá thường xuyên, không phải nguồn chương trình Việt Nam.

- PASS baseline `npm run check:core`: 356 test, kiểm tra syntax/import/export.
- PASS `node --test tests/learning-content.test.js tests/question-engine.test.js tests/learning-store.test.js`: 13 test, gồm kiểm tra độc lập trung bình `(2+4+6)/3 = 4 s` và tương thích store.
- PASS `npm run check:release` sau lô mới: 356 test, build, browser và online/SW retirement. Không chứng minh tính đúng đắn học thuật.
- NOT RUN: đối chiếu từng bài và câu với nguồn gốc, kiểm định độc lập toàn ngân hàng, kiểm tra giao diện riêng cho nội dung đã sửa.

## Tiếp tục

Đối chiếu nguồn gốc KNTT; đọc từng bài và ví dụ, tự giải từng câu, ghi kết quả vào bảng. Thiết kế phiên bản câu và kiểm thử dữ liệu cũ trước khi thay nội dung. Sau đó hoàn thiện lần lượt lớp 10, 11, 12; kiểm định lời giải, liên kết hoạt động, hình và trải nghiệm; chạy `npm run check:release`. Bổ sung bằng chứng, ví dụ trước/sau và danh sách giáo viên cần duyệt. Không đánh dấu hoàn thành khi còn mục chưa kiểm tra.

## Bảng kiểm toán theo bài

Ngoại trừ bốn bài đầu đã đọc và sửa một phần như trên, các dòng còn lại **chưa rà soát đầy đủ** nội dung, ví dụ, câu và lời giải. Số câu là thống kê theo `lessonId`, không phải số đã kiểm. Bài cuối đã đọc bước đầu: `10-acceleration`; tiếp tục từ `10-freefall`, sau đó quay lại hoàn tất đối chiếu và kiểm định bốn bài đầu.

| Lớp | ID | Bài | Câu |
| --- | --- | --- | ---: |
| 10 | 10-intro | Đối tượng và phương pháp nghiên cứu Vật lí | 5 |
| 10 | 10-measure | Phép đo và sai số | 5 |
| 10 | 10-speed | Độ dịch chuyển và tốc độ | 5 |
| 10 | 10-acceleration | Gia tốc và biến đổi vận tốc | 5 |
| 10 | 10-freefall | Sự rơi tự do và ném ngang | 5 |
| 10 | 10-kinematics | Chuyển động thẳng và đồ thị | 5 |
| 10 | 10-projectile | Chuyển động ném xiên | 5 |
| 10 | 10-forces | Tổng hợp và phân tích lực | 5 |
| 10 | 10-equilibrium | Điều kiện cân bằng của chất điểm | 5 |
| 10 | 10-friction | Lực ma sát và mặt phẳng nghiêng | 5 |
| 10 | 10-energy | Công và định lí động năng | 5 |
| 10 | 10-power | Công suất và tốc độ thực hiện công | 5 |
| 10 | 10-kinetic | Động năng, thế năng và cơ năng | 5 |
| 10 | 10-momentum | Bảo toàn động lượng và va chạm | 5 |
| 10 | 10-circular | Chuyển động tròn đều | 5 |
| 10 | 10-deformation | Định luật Hooke và đàn hồi | 5 |
| 11 | 11-osc | Dao động điều hòa | 5 |
| 11 | 11-osc-energy | Năng lượng trong dao động điều hòa | 5 |
| 11 | 11-damping | Dao động tắt dần và cộng hưởng | 5 |
| 11 | 11-wavelength | Bước sóng, tần số, chu kì | 5 |
| 11 | 11-standing | Sóng dừng và phản xạ | 5 |
| 11 | 11-interf | Giao thoa và sóng dừng | 5 |
| 11 | 11-field | Điện tích, điện trường, điện thế | 5 |
| 11 | 11-potential | Điện thế và hiệu điện thế | 5 |
| 11 | 11-capacitor | Tụ điện và điện dung | 5 |
| 11 | 11-current | Dòng điện, định luật Ohm | 5 |
| 11 | 11-electric-power | Năng lượng và công suất điện | 5 |
| 11 | 11-source | Nguồn điện và điện trở trong | 5 |
| 11 | 11-circuit | Mạch nối tiếp, song song và định luật Kirchhoff | 5 |
| 11 | 11-lens-extension | Ảnh qua thấu kính hội tụ | 5 |
| 11 | 11-gravity-elective | Trường hấp dẫn | 5 |
| 12 | 12-thermal | Nội năng và nguyên lí I nhiệt động lực học | 5 |
| 12 | 12-temperature | Thang nhiệt độ và nhiệt kế | 5 |
| 12 | 12-phase | Chuyển thể và nhiệt nóng chảy | 5 |
| 12 | 12-specific-heat | Nhiệt dung riêng | 5 |
| 12 | 12-calorimetry | Truyền nhiệt và cân bằng nhiệt | 5 |
| 12 | 12-isothermal | Định luật Boyle – quá trình đẳng nhiệt | 5 |
| 12 | 12-isochoric | Quá trình đẳng tích và đẳng áp | 5 |
| 12 | 12-magnet | Từ trường và lực Lorentz | 5 |
| 12 | 12-induction | Cảm ứng điện từ và định luật Faraday–Lenz | 5 |
| 12 | 12-magnetic-force | Lực từ và dòng điện trong từ trường | 5 |
| 12 | 12-atom | Cấu tạo và năng lượng liên kết hạt nhân | 5 |
| 12 | 12-half-life | Chu kì bán rã | 5 |
| 12 | 12-nuclear | Hạt nhân, phóng xạ và an toàn bức xạ | 5 |
| 12 | 12-ac-elective | Dòng điện xoay chiều | 5 |
| 12 | 12-quantum-elective | Vật lí lượng tử | 5 |
| 10 | newton-discovery | Ba định luật Newton và hợp lực | 5 |
| 11 | wave-discovery | Sóng cơ và tốc độ truyền sóng | 5 |
| 12 | ideal-gas-discovery | Khí lí tưởng và phương trình trạng thái | 5 |
