# PhysicsLab Field: kiến trúc

PhysicsLab Field là phòng thực nghiệm điện từ ba chiều của PhysicsLab 4.0. Địa chỉ: `#/field`, mở thẳng một hiện tượng bằng `#/field/<preset>`.

## 1. Luồng dữ liệu

```
src/core/field/*      mô hình vật lí, thuần số học, đơn vị SI, không biết DOM hay Three.js
        ↓
src/field/state.js    một trạng thái duy nhất + preset
        ↓
src/field/stage/*     Three.js: chỉ đọc trạng thái và kết quả của mô hình để vẽ
src/field/*.js        giao diện học tập: điều khiển, số đo, đồ thị, nhiệm vụ
```

Renderer không quyết định kết quả vật lí. Mọi con số trên màn hình lấy từ `src/core/field`.

## 2. Quy ước

- Hệ trục thuận, **z hướng lên**. Tọa độ vật lí trùng tọa độ cảnh; 1 đơn vị cảnh = 0,1 m.
- Vectơ là mảng `[x, y, z]`. Trạng thái và mô hình dùng SI (m, C, kg, T, V/m). Chỉ giao diện đổi sang cm, nC, mT, kV/m.
- Trường là hàm `field(p) → [x, y, z] | null`. `null` nghĩa là mô hình không xác định tại đó.

## 3. Mô hình (`src/core/field/`)

### `sources.js`

| Hàm | Mô hình |
| --- | --- |
| `electricField(charges, p)` | chồng chất E = k Σ qᵢ rᵢ / rᵢ³; `null` khi cách một điện tích khác 0 ít hơn `CORE_RADIUS` = 12 mm |
| `electricPotential(charges, p)` | V = k Σ qᵢ / rᵢ, mốc ở vô cực; `null` như trên |
| `magneticField(source, p)` | theo `source.type`, xem bên dưới |

`charges` là `[{ id, q, p }]`. `source` nằm ở gốc tọa độ, trục theo z, trừ nam châm có trục bắc nam theo x:

| `type` | Tham số | Mô hình |
| --- | --- | --- |
| `wire` | `I` | dây thẳng dài vô hạn theo z, dòng I > 0 theo +z; `null` trong bán kính `WIRE_RADIUS` = 2 mm |
| `loop` | `I, N, R` | N vòng tròn sít nhau, nghiệm chính xác bằng tích phân elliptic (AGM); `null` khi cách dây dưới 2 mm |
| `solenoid` | `I, N, R, L` | tổng của N vòng tròn cách đều trên chiều dài L |
| `helmholtz` | `I, N, R` | hai vòng, mỗi vòng N vòng dây, cách nhau R, cùng chiều dòng |
| `magnet` | `Br, size: [a, b, c]` | khối hộp nhiễm từ đều theo +x; hai mặt tích điện từ bề mặt, nghiệm đóng; `B = μ₀H + Br` bên trong |

Hằng số: `K_E`, `EPS0`, `MU0`, `E_CHARGE`, `U_MASS`, `E_MASS`.

### `lines.js`

- `traceLine(field, start, { sign, step, inside, maxPoints, closeAt })` → `{ points: [[x,y,z], …], end }` với `end` ∈ `'outside' | 'undefined' | 'weak' | 'closed' | 'limit'`. RK4 theo hướng đơn vị của trường, `sign = -1` đi ngược trường. `step` là độ dài cung (m).
- `fibonacciSphere(n)` → n hướng đơn vị trải đều.
- `electricLines(charges, { perCharge, unit, inside, step, maxPoints })` → mảng đường, mọi đường chạy theo chiều E. Số đường của mỗi điện tích tỉ lệ với |q| (`perCharge` đường cho |q| = `unit`, làm tròn, tối thiểu 4). Đi từ mọi điện tích dương; với điện tích âm chỉ giữ đường đi ngược **không** kết thúc ở điện tích dương.
- `magneticLines(source, { count, inside, step, maxPoints })` → mảng đường theo chiều B.

### `particle.js`

- `borisStep(state, { q, m, E, B }, dt)` với `state = { t, r, v }`: nửa bước trôi, phép đẩy Boris tại điểm giữa với góc quay chính xác tan(ωΔt/2), nửa bước trôi.
- `createFlight(setup)` → đối tượng có `samples`, `state`, `ended`, `advance(duration)`, `reset()`.
- `forces(setup, state)` → `{ electric, magnetic, total }`.
- `uniformPrediction(setup)` → bán kính, chu kì, bước xoắn, góc giữa v và B; chỉ có giá trị khi trường đều và E = 0.

## 4. Giới hạn mô hình

- Cơ học cổ điển, không tương đối tính: tốc độ lớn nhất trong giao diện là 1,2·10⁷ m/s (4 % tốc độ ánh sáng, sai khác động năng dưới 0,13 %).
- Trường tĩnh. Không có cảm ứng khi đổi thông số: mỗi lần đổi thông số, hạt được phóng lại từ đầu.
- Nguồn lí tưởng: điện tích điểm, dây mảnh, nam châm nhiễm từ đều, trường đều trong toàn buồng hạt.
- Một hạt trong buồng. Không có trọng lực, va chạm với khí, bức xạ hay điện tích không gian. Trọng lực nhỏ hơn lực từ khoảng 10¹¹ lần ở thông số mặc định.
- Không phải bộ giải phương trình Maxwell tổng quát.

## Trạng thái, cảnh và giao diện (bản 4.1.0)

| File | Việc |
| --- | --- |
| `src/field/presets.js` | 17 hiện tượng: trạng thái đầu, lời dẫn, câu hỏi cho lớp; `SHORT` là tên ngắn trên thanh chọn |
| `src/field/state.js` | `createLab()`: một trạng thái cho cả ba chế độ. `change(part, patch)` sửa, `subscribe(fn)` báo phần vừa đổi, `readings()` trả số đo |
| `src/field/stage/room.js` | Dùng chung với `src/scene3d` từ 4.2. Renderer, ánh sáng, tải GLB, mức chất lượng, camera, vòng vẽ, mất và khôi phục ngữ cảnh, giải phóng |
| `src/field/stage/contact.js` | Bóng tiếp xúc: vẽ trước chiều sâu của dụng cụ (layer `SOLID`), lấy 12 mẫu, làm mờ theo chiều sâu; vật liệu đọc kết quả qua `gl_FragCoord` |
| `src/field/stage/marks.js` | Đường, mũi tên, mặt cắt, nhãn. Bộ đệm cấp một lần rồi ghi lại |
| `src/field/stage/chambers.js` | Ba buồng: chuyển trạng thái thành vị trí, hướng và màu |
| `src/field/stage/index.js` | Kéo thả, bàn phím, đồng hồ kim, góc nhìn |
| `src/field/compare.js` | `snapshot()` chụp một lần chạy, `compareRuns()` tìm thông số đổi, tỉ số và quan hệ cần kiểm tra, `toCsv()` |
| `src/field/notebook.js`, `records.js` | Sổ thí nghiệm ở khoá `physicslab.field.v1`; khung so sánh A/B |
| `src/field/guides.js`, `discover.js` | Lời dẫn một việc, một quan sát cho 17 hiện tượng; điều kiện "đã làm" kiểm tra trên mô hình |
| `src/field/presenter.js`, `src/data/field-tour-notes.js` | Cửa sổ ghi chú người trình bày |
| `src/field/controls.js`, `plot.js`, `missions.js`, `tour.js` | Thanh trượt, đồ thị, nhiệm vụ, chuỗi dẫn chín bước |
| `src/pages/field.js` | Ghép trang, chế độ, bảng số liệu, CSV, phương án khi không có WebGL |

### Địa chỉ

`#/field/<hiện tượng>` mở thẳng một hiện tượng. Thêm `?mode=investigate` hoặc `?mode=present` để vào chế độ tương ứng, `?mission=<id>` để mở nhiệm vụ, `?mode=present&tour` để bắt đầu chuỗi chín bước, `?debug` để `.field-stage.fieldStage` cho phép kiểm tra tự động.

### Mức chất lượng

| Mức | Tỉ lệ điểm ảnh tối đa | Bóng đổ | Bóng tiếp xúc | Mặt cắt |
| --- | --- | --- | --- | --- |
| Cao | 2 | 2048 | có | 200 điểm |
| Vừa | 1,5 | 1024 | có | 140 |
| Nhẹ | 1 | không | không | 100 |
| Rất nhẹ | 0,5 | không | không | 70, chỉ tự động dùng khi máy không có GPU |

Máy bắt đầu ở mức Cao và tự hạ khi các khung hình trễ quá 24 ms cộng dồn hơn 1,3 giây. Người dùng chọn tay được ở chế độ Khảo sát. Cảnh chỉ vẽ khi có thay đổi.

### Vòng đời

Rời trang thì `dispose()` chạy đồng bộ, khi canvas còn trong trang, vì OrbitControls tìm lại listener qua gốc DOM của canvas. Bảng phản xạ `dfgLUT` mà Three.js giữ ở cấp module phải được giải phóng trước renderer; nếu không, mỗi lần vào trang giữ lại một renderer. `npm run check:field` canh cả hai điều này.

### Thêm một hiện tượng

1. Thêm mục vào `PRESETS` và `SHORT`.
2. Nếu là loại nguồn mới, thêm mô hình vào `src/core/field/sources.js` kèm phép thử so với nghiệm độc lập, rồi mới dựng hình trong `chambers.js`.
3. Chạy `node --test tests/field-*.test.js` và `npm run check:field`.
