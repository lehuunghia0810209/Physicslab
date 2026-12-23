# Chuẩn biên soạn Learning và câu hỏi PhysicsLab

Trạng thái: chuẩn làm việc; cần giáo viên Vật lí THPT phản biện và đối chiếu chương trình gốc. Không coi nhãn lớp hay tên bài hiện có là bằng chứng đã khớp SGK Kết nối tri thức.

Đọc cùng [hướng dẫn người dùng bổ sung](../../PHYSICSLAB_QUESTION_DESIGN_STANDARD.md): tài liệu đó tổng hợp quan sát từ ba đề tham khảo và có ví dụ tự soạn. Đây là nguồn định hướng thiết kế, không xác nhận độc lập xuất xứ, đáp án đề hay chương trình chính thức.

## Mục tiêu và phạm vi

Viết cho học sinh THPT tự học bằng tiếng Việt, đồng thời giúp giáo viên chọn hoạt động và đánh giá. Với mỗi bài, ghi yêu cầu cần đạt cụ thể, điều kiện áp dụng, kiến thức tiền đề và nguồn đối chiếu có thể kiểm tra. Đối chiếu chương trình giáo dục phổ thông môn Vật lí và đúng tập SGK Kết nối tri thức lớp 10–12 trước khi gán lớp, chương hoặc khẳng định độ bao phủ. Phân biệt nội dung cốt lõi với tự chọn và mở rộng. Nếu chưa có bản gốc, ghi nguồn thứ cấp, giới hạn và chờ giáo viên duyệt; không bịa trang sách.

Chọn tình huống gần thực tế, số liệu và mô hình có thể tái lập. Mỗi bài nên có mục tiêu, tình huống, giải thích hiện tượng, công thức và điều kiện, ví dụ có bước giải, ngộ nhận, luyện tập, hoạt động và tổng kết. Không hứa liên kết thực hành khi thiết bị hoặc mô phỏng không hỗ trợ phép đo đó.

## Mức tư duy

Phân loại theo thao tác người học thực sự phải thực hiện, không dựa vào vị trí hay độ dài câu: nhận biết là nhận ra/nhớ kiến thức; thông hiểu là giải thích hoặc diễn đạt quan hệ; vận dụng là chọn và áp dụng kiến thức trong tình huống phù hợp; vận dụng cao cần phối hợp, phân tích hay đánh giá trong tình huống phức hợp hơn. Ghi mức cho từng câu theo thao tác đó; builder không được suy mức chỉ từ thứ tự câu. Giáo viên cần duyệt ranh giới và yêu cầu cần đạt. Không gán tự động mức cao chỉ vì câu là câu thứ tư hay thứ năm.

## Dạng câu

- **Lựa chọn:** đặt câu hỏi rõ, chỉ một phương án đúng trong các giả thiết đã nêu. Nhiễu phải hợp lí, gắn với ngộ nhận cụ thể và tương đương về hình thức; giải thích tại sao đáp án đúng và vì sao nhiễu quan trọng sai. Tránh yêu cầu nhớ công thức đơn thuần làm chủ đạo. Từ 2026-12-23 mọi câu lựa chọn có đúng bốn phương án A–D; phương án đúng không được thường xuyên là câu dài nhất.
- **Đúng/sai:** ưu tiên một tình huống chung và bốn ý a–d độc lập, bao gồm nhận biết, giải thích, suy luận dữ kiện và áp dụng khi phù hợp; mỗi ý có đáp án và giải thích riêng. Không dùng một mẫu đúng/sai cố định; không thêm ý cho đủ số nếu thiếu dữ kiện. Các câu hai ý cũ vẫn hợp lệ với engine hiện tại và phải được chuyển đổi có kiểm soát.
- **Số:** nêu dữ kiện, yêu cầu đại lượng có dấu hay độ lớn, đơn vị và quy tắc làm tròn. Lời giải phải cho công thức, điều kiện, thay số, đổi đơn vị và kết luận. Thiết lập dung sai phù hợp độ chính xác của kết quả được yêu cầu; kiểm thử ngay trong và ngoài biên. Không giả định engine hiện tại đổi được các đơn vị tương đương: nếu cần chuyển đổi phải thiết kế và kiểm thử riêng.
- **Trả lời ngắn bằng từ:** nêu rõ phạm vi đáp án, tránh nhiều cách diễn đạt đúng chưa được chấp nhận; kiểm thử từ đồng nghĩa, dấu tiếng Việt và phản hồi sai.
- **Tự luận/nhiệm vụ mở:** yêu cầu nêu giả thiết, chọn mô hình, lập hệ thức, tính và giải thích khi phù hợp; rubric nêu các bước, điểm và cách chấp nhận lời giải tương đương. Chỉ phát hành khi có giao diện trả lời, cách đánh giá và lưu kết quả rõ ràng; engine hiện tại chưa hỗ trợ dạng này.

Các ý đúng/sai phải tự đánh giá được từ đề, tránh để một ý tiết lộ đáp án ý khác. Viết câu gốc; không sao chép đề hay dùng hình chưa có quyền phù hợp. Kiểm tra trùng lặp theo mục tiêu và nội dung, không chỉ theo chuỗi văn bản.

### Tham khảo hình thức đề

Ba PDF tham khảo do người dùng cung cấp được đọc cục bộ và xem các trang có đồ thị/hình minh họa. Chúng gợi ý các cách trình bày đáng cân nhắc, không phải nguồn chuẩn chương trình hay bằng chứng đáp án:

- Lớp 10: tình huống chuyển động, đồ thị độ dịch chuyển–thời gian và vận tốc–thời gian, sơ đồ lực, đúng/sai gắn cùng bối cảnh, trả lời ngắn có đơn vị/làm tròn và tự luận nhiều bước.
- Lớp 11: đồ thị dao động, ảnh chụp sóng theo vị trí, giao thoa bằng các mặt sóng, câu đúng/sai bốn ý, trả lời ngắn và tự luận.
- Lớp 12: bảng tính chất vật liệu, bố trí thí nghiệm có dụng cụ, bảng số liệu, đồ thị nhiệt lượng–nhiệt độ, bối cảnh nhiệt học và câu trả lời ngắn/tự luận.

Khi mượn một dạng, tự tạo tình huống và dữ liệu mới. Đồ thị/hình phải được đọc như một phần của đề: các trục, đơn vị, nhãn và số liệu phải đủ để giải; không yêu cầu suy ra thông tin chỉ có trong hình bị mờ hoặc không có văn bản thay thế. Có thể phối hợp định tính và tính toán trong cùng tình huống, nhưng mỗi ý đúng/sai phải có kết luận riêng, xác định được từ giả thiết.

Hiện catalog PhysicsLab có 49 câu đúng/sai, mỗi câu gồm bốn ý. Khi sửa câu đã phát hành, giữ ID nếu còn cùng mục tiêu; tăng version khi thay đổi nội dung đánh giá để kết quả lịch sử không bị gán cho phiên bản mới.

## Dữ liệu, đồ thị và kí hiệu

Hình hoặc bảng phải chứa đúng số liệu cần suy luận, có trục, đơn vị, nhãn, tỉ lệ và văn bản thay thế; kiểm tra màn hình nhỏ. Tính độc lập từ đúng dữ liệu hiển thị. Với mô phỏng, ghi tham số, điều kiện ban đầu và trạng thái đánh giá để tái lập; không phụ thuộc vị trí ngẫu nhiên hay thông tin bị cắt.

Với giao thoa và sóng dừng, nêu quan hệ pha, biên độ thành phần và điều kiện biên cần dùng. Giải thích nút bằng sự triệt tiêu tại chỗ, bụng bằng sự tăng cường; phân biệt vị trí nút/bụng cố định với các phần tử giữa nút vẫn dao động tại chỗ.

Nêu hệ quy chiếu, quy ước dấu và điều kiện mô hình. Dùng p, V, T cho khí; T theo K trong tỉ số; nếu dùng ΔU = A + Q, xác định A là công hệ nhận và Q là nhiệt lượng hệ nhận. Phân biệt vectơ và thành phần có dấu, ma sát nghỉ và trượt, tốc độ truyền sóng và vận tốc phần tử, lực và phản lực tác dụng lên hai vật. Với quang học, mạch điện, từ thông và Lenz phải nói rõ quy ước đang dùng. Đối chiếu thêm ma trận kí hiệu của dự án; không thay hàng loạt ngoài ngữ cảnh.

## Ví dụ biên soạn

Yếu: “Tính p₂ biết p₁ = 100 kPa, T₁ = 300 K, T₂ = 450 K.” Thiếu quá trình và lượng khí nên không đủ dữ kiện. Tốt hơn: “Một lượng khí lí tưởng trong bình kín cứng ở cân bằng có p₁ = 100 kPa, T₁ = 300 K. Nung tới trạng thái cân bằng ở 450 K. Tính p₂ theo kPa.” Lời giải: V và lượng khí không đổi nên p₂/p₁ = T₂/T₁; p₂ = 100 × 450/300 = 150 kPa. Một nhiễu 100 kPa có thể phản ánh nhầm bình cứng với áp suất không đổi.

## Kiểm định và dữ liệu cũ

Kiểm định độc lập bổ sung: mỗi ý đúng/sai cần kiểm tra thao tác riêng; không kéo từ hai lên bốn ý bằng cách nhắc lại phủ định/khẳng định cùng một mệnh đề. Với lực hoặc vectơ, kiểm tra trường hợp độ lớn bằng 0 trước khi hỏi đảo chiều hoặc tăng gấp đôi. Hai trạng thái khí cùng nhiệt độ không chứng minh toàn bộ đường biến đổi đẳng nhiệt. Với giao thoa, cực tiểu có biên độ |A₁−A₂| và chỉ triệt tiêu hoàn toàn khi hai biên độ bằng nhau, ngược pha.

Hoạt động phải khớp điều khiển và số đọc thật: Newton hiện có một lực kéo ngang; không yêu cầu đặt hai lực kéo vuông góc. Không yêu cầu đọc thế năng trong work-energy mặt ngang. Có thể dùng dữ liệu tọa độ và vận tốc từ ném để tự tính năng lượng trên giấy, nhưng phải nêu đây là phép tính của học sinh. Mô phỏng sóng dừng dạng lí tưởng không tự ép mọi tham số thành mode dây hai đầu cố định; chọn thiết lập thỏa L=nλ/2 khi dùng điều kiện đó.

Engine hiện hỗ trợ `question.version` là số nguyên dương (mặc định 1). Khi thay bản chất hoặc mở rộng số ý, tăng phiên bản; kết quả mới lưu `attempt.questionVersions`, backup v1 vẫn đọc được dữ liệu không có trường này. Assessment đánh dấu kết quả bộ câu/phiên bản cũ, không coi điểm cũ là điểm của nội dung mới. Danh sách câu sai theo ID tiếp tục dùng để gợi ý ôn chủ đề. Không xóa kết quả cũ khi chỉ mở bài; lần nộp đầy đủ tiếp theo cập nhật kết quả gần nhất như hành vi hiện có.

Hình câu hỏi có thể dùng `figure: {src, alt}`; src là SVG cục bộ dưới `/learning/`. Văn bản thay thế phải chứa dữ kiện tương đương hình và không tiết lộ suy luận đáp án. Đồ thị phải ghi rõ đại lượng trên trục và đơn vị dùng cho phép tính; đồ thị dạng sóng định tính có thể để trục li độ không có thang số nếu không yêu cầu đọc biên độ.

Với đại lượng rất nhỏ (ví dụ năng lượng photon), kiểm thử đáp án 0: không dùng Number.EPSILON làm ngưỡng sai số tuyệt đối vì nó lớn hơn nhiều kết quả vật lí. Sai số làm tròn máy phải được tính theo độ lớn đại lượng, cùng dung sai khoa học đã khai báo.

1. Tự giải độc lập từng câu mới hoặc sửa; kiểm tra chiều, đơn vị, dấu, miền áp dụng và mọi phương án/ý, kể cả trường hợp biên. Có người thứ hai hoặc giáo viên kiểm tra các điểm còn tranh luận.
2. Kiểm tra schema, ID duy nhất, liên kết bài, đáp án, giải thích, số hữu hạn và dung sai; dùng test tính toán độc lập và xác minh hình/đồ thị theo dữ liệu. Test tự động không chứng minh tính sư phạm hay chỉ có một đáp án đúng về mặt khoa học.
3. Thử làm đúng, sai, bỏ trống, xem phản hồi và ôn lại bằng bàn phím, màn hình nhỏ và hai theme. Kiểm tra liên kết mô phỏng và cleanup.
4. Giữ ID khi chỉ chỉnh diễn đạt mà không đổi danh tính/nội dung đánh giá. Nếu bản chất đổi, thiết kế ID hoặc phiên bản và ánh xạ lịch sử rõ ràng; không xóa dữ liệu, không gán sai kết quả cũ cho câu mới. Kiểm thử backup cũ, tiến độ, danh sách câu sai và nhiều tab trước khi phát hành.
5. Ghi nguồn đã thực sự đọc, trạng thái từng bài/câu, kết quả test và các điểm cần giáo viên duyệt. Không tuyên bố đối chiếu SGK hoặc hoàn thành khi chưa có bằng chứng.
