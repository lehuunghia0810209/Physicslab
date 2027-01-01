# Kiểm chứng khoa học PhysicsLab 4.2

Bản 4.2 không sửa công thức hay đơn vị nào của engine. Phần cần kiểm là cái mà cảnh 3D vẽ thêm.

## Oracle độc lập

Công thức được viết lại trong bài kiểm, không import từ engine.

| Đại lượng | Kiểm ở đâu | Dung sai |
| --- | --- | --- |
| Newton: a = (F − µmg)/m | trình duyệt | 0,5 % |
| Va chạm: p trước = p sau, kể cả khi chạy chậm | trình duyệt | 10⁻⁶ |
| Con lắc lò xo: x = A cos(ωt + φ) | trình duyệt | 10⁻⁶ m |
| Thấu kính: 1/d + 1/d′ = 1/f | trình duyệt | 10⁻⁶ |
| Khí: pV = nRT | trình duyệt | 10⁻⁴ |
| Ảnh trên màn: nét đúng tại d′, ngược chiều, lớn d′/d | unit test | 10⁻⁹ |
| Độ nhòe = bề rộng chùm sáng do hai tia để lại trên màn | unit test | 10⁻⁹ |
| Vạch nước đứng yên: tổng hai sóng bằng 0 ở mọi thời điểm | unit test | 10⁻⁶ |
| Hai xe không xuyên qua nhau | unit test, 3 bộ tham số × 501 thời điểm | 10⁻⁹ m |

## Lỗi vật lí tìm thấy và đã sửa trong lúc làm

- Ảnh trên màn của thấu kính từng hiện cùng chiều vật dù k = −0,5, vì ảnh dán lên màn bị lật theo chiều dọc.
- Mặt áp kế từng bị lật, nên số không khớp kim.

Hai lỗi này do nhìn ảnh chụp mà phát hiện, chưa từng lên production. Chiều của ảnh dán lên vật thể chưa có test tự động.

## Hiện thực và quy ước vẽ

- Mũi tên lực, vận tốc, tia sáng và đường sức là kí hiệu, vẽ khác chất liệu với dụng cụ.
- Các hạt khí chỉ minh họa, có ghi trên cảnh. Số hạt không phải số phân tử.
- Độ cao sóng nước được phóng to để nhìn rõ; bước sóng và vị trí vân theo đúng tỉ lệ. Bể sóng chưa xét biên độ giảm theo khoảng cách, như mô hình cũ.
- Kích thước xe, thước và máng thay đổi theo tỉ lệ vẽ. Số trên thước là số đo đúng.
- Lực Lorentz có ghi "Phần mở rộng so với sách giáo khoa lớp 12".

## Giới hạn

Bề mặt nước do GPU tính theo cùng công thức u = A sin(kr₁ − ωt) + A sin(kr₂ − ωt + φ). Chưa đọc lại từng điểm ảnh để so. Giáo viên Vật lí chưa duyệt.
