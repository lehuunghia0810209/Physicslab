# Kiến trúc cảnh 3D (`src/scene3d`)

```
engine (src/core) → trang 2D giữ trạng thái → source → scene → stage → phòng dựng hình dùng chung với Field
```

Engine, đồng hồ, dữ liệu lưu và điều khiển vẫn thuộc trang cũ. Cảnh 3D chỉ đọc trạng thái và gạt chính các điều khiển của trang.

| Tệp | Vai trò |
| --- | --- |
| `index.js` | `offerStage({ id, flat, source, before })`: thanh "Bàn 3D / Sơ đồ", dòng "Thử trước", số đo, toàn cảnh. Chỉ `import()` three khi cảnh thật sự hiện |
| `catalog.js` | Bảng 30 trải nghiệm: cảnh, GLB cần tải, câu thử trước, thanh trượt của toàn cảnh |
| `sources.js` | `simulationSource` đọc `context.activeSimulation()` và ghi vào ô nhập của trang; `benchSource` cho bàn Laboratory |
| `stage.js` | Phòng, camera, nhãn, điểm kéo, bàn phím, hộp dụng cụ cho cảnh (đường, mũi tên, thước, lò xo) |
| `read.js` | Hàm thuần: định dạng số, so trạng thái, giữ model |
| `scenes/*.js` | Mỗi cảnh trả `{ group, floor, views, update, label, handles, readings, choices, theme }` |
| `../field/stage/room.js` | Renderer, ánh sáng, bóng tiếp xúc, mức chất lượng, mất ngữ cảnh, giải phóng. Field và 4.2 dùng chung |
| `../styles/stage-marks.css` | Kiểu nhãn và vòng kéo dùng chung với Field |
| `scripts/blender/kit.py`, `build-lab-kit.py` | Dựng `public/scene3d/{mechanics,optics,vessels,electro}.glb` |

## Source

`read()` trả `{ p, t, m, playing, rate, extra }`; `set(key, value)`, `play()`, `rewind()`, `seek(t, duration)`, `control(key)`, `slow()`. Mô phỏng cần thêm dữ liệu hoặc thao tác thì đặt vào `activeSimulation().scene` (`scene.set[key]`).

## Quy tắc

- Cảnh không có vật lí riêng. Nếu cần công thức hình học (kích thước ảnh trên màn, vân đứng yên) thì hàm đó phải được export và có test.
- Tỉ lệ vẽ dùng `steady()`: chỉ đổi theo bậc 1-2-5 và không đổi khi đang kéo.
- Chỉ vẽ khi trạng thái đổi. Khung đứng yên không tốn GPU.
- Trang 2D không import three. `tests/scene3d.test.js` canh điều này.
- Cảnh trong workspace đang đóng chưa mở ngữ cảnh WebGL.
- Không có WebGL hoặc tải GLB lỗi: trang hiện bản vẽ 2D như trước.
- Lựa chọn "Bàn 3D / Sơ đồ" lưu ở `physicslab.stage-view`, chỉ là tùy chọn giao diện, không nằm trong backup.

## Thêm một cảnh

1. Viết `scenes/<tên>.js`. 2. Thêm dòng vào `catalog.js`. 3. Thêm id vào `scripts/scene3d-check.cjs`, kèm oracle nếu có lời giải giải tích. 4. Chạy `npm run check:scene3d`.

Dựng lại GLB: `D:\Blender\blender.exe -b -P scripts/blender/build-lab-kit.py -- public/scene3d`.
