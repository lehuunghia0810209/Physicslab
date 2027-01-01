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
