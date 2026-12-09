# Kế Hoạch Nâng Cấp Toàn Diện TodoX

Nâng cấp TodoX từ ứng dụng ghi chú việc cần làm cơ bản thành không gian quản lý công việc cá nhân hoàn chỉnh, có tài khoản đăng nhập riêng tư, đồng bộ đám mây theo người dùng, phân loại ưu tiên/hạn chót/thẻ, tìm kiếm-lọc nâng cao, chuyển đổi giao diện Sáng/Tối, nhắc việc, xuất dữ liệu, kéo thả và phím tắt.

---

## Quyết Định Quan Trọng & Xác Nhận Từ Người Dùng

> [!IMPORTANT]
> Kế hoạch dưới đây tổng hợp đầy đủ các lựa chọn bạn đã xác nhận ở bước trao đổi, kèm một số quyết định mặc định cần lưu ý trước khi triển khai:

- **Quản lý công việc nâng cao (Đã xác nhận)**: Hỗ trợ mức độ ưu tiên (Cao, Trung bình, Thấp), hạn chót kèm ngày/giờ, gắn thẻ phân loại, tìm kiếm tức thì, sắp xếp đa tiêu chí và bộ lọc nâng cao.
- **Tài khoản cá nhân & Dữ liệu riêng biệt (Đã xác nhận)**: Sử dụng **Firebase Authentication** và **Cloud Firestore** để mỗi người dùng có không gian công việc riêng tư được bảo vệ bằng quy tắc bảo mật phía máy chủ. Khi bạn bấm duyệt kế hoạch, hệ thống sẽ mở bước cấp phát Firebase của AI Studio.
- **Trải nghiệm & Tiện ích bổ sung (Đã xác nhận)**: Tích hợp chuyển đổi giao diện Sáng/Tối, nhắc nhở công việc sắp đến hạn/quá hạn, xuất danh sách ra CSV/JSON, kéo thả sắp xếp thứ tự, phím tắt điều hướng nhanh và khắc phục các lỗi logic hiện có (như sai lệch nhãn trạng thái hoàn thành và bộ lọc thời gian).
- **Lựa chọn phương thức đăng nhập (Mặc định đề xuất)**: Sử dụng **Đăng nhập bằng Google (Google Sign-In)** làm phương thức mặc định vì tương thích trực tiếp với cấu hình tự động của Firebase trong môi trường preview. Nếu bạn muốn thêm đăng nhập Email/Mật khẩu sau này, có thể bật bổ sung trong Firebase Console.

---

## 1. Tổng Quan & Giá Trị Cốt Lõi

- **Mục tiêu sản phẩm**: Biến TodoX thành một trình quản lý công việc cá nhân tốc độ cao, an toàn dữ liệu và thuận tiện thao tác hoàn toàn bằng bàn phím hoặc kéo thả.
- **Đối tượng sử dụng**: Cá nhân muốn quản lý đầu việc hằng ngày theo mức độ quan trọng và thời hạn, cần đồng bộ dữ liệu an toàn theo tài khoản trên nhiều thiết bị.
- **Giá trị mang lại**:
  - Không còn mất dữ liệu khi tải lại trang hoặc đổi thiết bị.
  - Nhìn rõ việc nào cần làm ngay nhờ trạng thái hạn chót (sắp đến hạn / quá hạn) và độ ưu tiên.
  - Thao tác nhanh gấp nhiều lần qua thanh tìm kiếm, phím tắt, kéo thả và xuất báo cáo công việc chỉ với một cú nhấp.

---

## 2. Trải Nghiệm Người Dùng & Thiết Kế Giao Diện

### Luồng Sử Dụng Chính

1. **Khởi động & Xác thực**:
   - Khi mở ứng dụng, người dùng thấy màn hình chào gọn gàng giới thiệu TodoX cùng nút **Đăng nhập với Google**.
   - Trong lúc kiểm tra phiên đăng nhập, giao diện hiển thị trạng thái chờ mượt mà (skeleton), không nhấp nháy nội dung.
   - Sau khi đăng nhập, toàn bộ công việc và tùy chọn giao diện (Sáng/Tối) của riêng tài khoản đó được tải lên ngay lập tức.
2. **Không gian làm việc chính**:
   - **Thanh điều hướng trên cùng (Top Bar)**: Gồm 3 vùng rõ ràng trên một hàng — Tên thương hiệu **TodoX**, các liên kết chuyển nhanh chế độ xem (Tất cả, Hôm nay, Sắp tới, Quá hạn) và khu vực tài khoản (ảnh đại diện, tên người dùng, nút đăng xuất).
   - **Thanh công cụ không gian làm việc**: Nằm ngay dưới thanh điều hướng để giữ Top Bar tối giản, gồm nút chuyển đổi Sáng/Tối, nút xuất danh sách (CSV/JSON), nút mở bảng hướng dẫn phím tắt (`?`) và dải thông báo nhắc việc nếu có đầu việc sắp đến hạn hoặc quá hạn.
   - **Khu vực thêm việc nhanh**: Ô nhập tiêu đề công việc hỗ trợ nhấn `Enter` để lưu nhanh, kèm bộ chọn mở rộng ngay trên dòng gồm **Độ ưu tiên**, **Hạn chót (ngày & giờ)** và **Thẻ gắn kèm**.
   - **Thanh tìm kiếm, lọc & sắp xếp**:
     - Ô tìm kiếm thời gian thực theo tiêu đề hoặc tên thẻ (mở nhanh bằng `/` hoặc `Ctrl+K`).
     - Bộ lọc theo trạng thái (`Tất cả`, `Đang làm`, `Đã xong`), khoảng thời gian (`Hôm nay`, `Tuần này`, `Tháng này`, `Tất cả`), độ ưu tiên và thẻ đang có.
     - Bộ chọn sắp xếp: `Thứ tự tùy chỉnh (Kéo thả)`, `Hạn chót gần nhất`, `Độ ưu tiên cao nhất`, `Mới tạo nhất`.
   - **Danh sách công việc tương tác**:
     - Khi ở chế độ sắp xếp tùy chỉnh, mỗi thẻ việc có tay cầm kéo thả để đổi vị trí mượt mà.
     - Nhấp vòng tròn để đánh dấu hoàn thành / mở lại; nhấp vào tiêu đề hoặc nút sửa để chỉnh sửa trực tiếp (bao gồm đổi tiêu đề, độ ưu tiên, hạn chót, thẻ); nhấp nút xóa để gỡ bỏ kèm thông báo hoàn tác/xác nhận rõ ràng.
     - Phân trang rõ ràng kết hợp bộ đếm số lượng việc đang làm / đã xong / quá hạn theo thời gian thực.

### Ngôn Ngữ Thị Giác & Hệ Thống Chủ Đề (Sáng / Tối)

- **Định hướng thẩm mỹ**: Phong cách bảng điều khiển năng suất hiện đại, phẳng, sắc nét với độ tương phản cao, loại bỏ hoàn toàn các viên nang màu sắc rườm rà và thẻ lồng thẻ.
- **Bảng màu 60-30-10 & Hai chế độ Sáng/Tối**:
  - **Nền chính (60%)**: Chế độ Tối dùng xám đá sâu (`#0F172A`), chế độ Sáng dùng trắng tinh sạch (`#F8FAFC`).
  - **Bề mặt cấu trúc (30%)**: Thẻ phẳng một cấp độ nổi với đường viền mảnh 1px (`--card`, `--border`) giúp tách bạch khối nội dung bằng khoảng trắng thay vì bóng đổ nặng.
  - **Màu nhấn & Trạng thái (10%)**: Tím chàm chủ đạo (`--primary`) dành cho nút hành động chính và tab đang chọn. Màu trạng thái ngữ nghĩa luôn đi kèm nhãn chữ hoặc biểu tượng rõ ràng (không chỉ dựa vào màu sắc):
    - Đỏ thẫm (`Crimson`): Quá hạn / Ưu tiên cao.
    - Hổ phách (`Amber`): Sắp đến hạn (trong 24 giờ) / Ưu tiên trung bình.
    - Xanh lá (`Emerald`): Hoàn thành / Bình thường.
- **Kiểu chữ & Số liệu**:
  - Kết hợp font hiển thị **Plus Jakarta Sans** cho tiêu đề/điều hướng, **DM Sans** cho nội dung danh sách và **JetBrains Mono** (`tabular-nums`) cho mọi bộ đếm thống kê, ngày giờ hạn chót và phím tắt hiển thị.
- **Siêu dữ liệu tinh gọn (Zero-Pill Metadata)**:
  - Các thông tin phụ trên mỗi đầu việc như mức ưu tiên, hạn chót, thẻ và ngày tạo được trình bày dạng văn bản gọn gàng phân tách bằng dấu chấm giữa (`·`), chỉ dùng dạng nút cho các bộ điều khiển lọc tương tác.
- **Cơ chế chuyển đổi Sáng/Tối an toàn**:
  - Cấu hình biến thể `.dark` chuẩn trong CSS toàn cục để đồng bộ mọi thành phần thẻ, ô nhập, hộp thoại và popover mà không dùng mẹo đảo màu cưỡng bức gây mất tương phản.

### Phím Tắt, Nhắc Nhở & Xuất Dữ Liệu

- **Phím tắt bàn phím**:
  - `N`: Đưa con trỏ vào ô tạo công việc mới.
  - `/` hoặc `Ctrl+K` / `Cmd+K`: Tập trung vào ô tìm kiếm.
  - `1`, `2`, `3`: Chuyển nhanh giữa `Tất cả`, `Đang làm`, `Đã xong`.
  - `T`: Chuyển đổi nhanh chế độ Sáng / Tối.
  - `?`: Mở/đóng bảng tra cứu phím tắt.
  - `Esc`: Hủy chỉnh sửa hoặc đóng hộp thoại đang mở.
  - *(Tự động vô hiệu hóa các phím tắt đơn ký tự khi người dùng đang gõ trong ô nhập liệu).*
- **Nhắc nhở hạn chót**:
  - Tự động tính toán các đầu việc **Quá hạn** và **Sắp đến hạn (trong vòng 24 giờ)** để hiển thị ở dải nhắc việc đầu danh sách với nút lọc nhanh đến các việc đó.
  - Tùy chọn nút **Bật thông báo trình duyệt** (Notification API) chỉ kích hoạt khi người dùng chủ động bấm, gửi thông báo nhắc nhẹ khi có công việc sắp đến giờ hạn.
- **Xuất danh sách**:
  - Cho phép tải xuống danh sách công việc hiện tại (hoặc toàn bộ) dưới định dạng **CSV** (hỗ trợ chuẩn UTF-8 BOM để mở tiếng Việt không lỗi font trên Excel) và **JSON**.

---

## 3. Quyết Định Sản Phẩm & Đánh Đổi Kỹ Thuật

- **Quyết định 1: Kiến trúc lưu trữ dữ liệu cá nhân**
  - *Giải pháp chọn*: **Firebase Authentication (Google Sign-In) + Cloud Firestore** lưu trực tiếp theo từng người dùng tại đường dẫn lồng nhau thuộc quyền sở hữu của người dùng đó.
  - *Lý do*: Đảm bảo tách biệt hoàn toàn dữ liệu giữa các tài khoản ngay từ tầng quy tắc bảo mật của cơ sở dữ liệu, đồng bộ đa thiết bị tức thời và bền vững hơn nhiều so với bộ nhớ tạm hoặc trình duyệt cục bộ.
  - *Phương án đã cân nhắc*: Dùng backend Express kết hợp JWT + cơ sở dữ liệu riêng, nhưng tốn nhiều công đoạn quản lý phiên/mật khẩu và không tận dụng được đồng bộ thời gian thực sẵn có.

- **Quyết định 2: Chiến lược tối ưu hạn mức đọc/ghi Firestore cho Kéo thả**
  - *Giải pháp chọn*: Lưu vị trí kéo thả trong trạng thái giao diện (React state) khi đang kéo và **chỉ gửi cập nhật hàng loạt (batch update) cho những mục thực sự đổi chỉ số `order` sau khi người dùng thả chuột**. Truy vấn đọc dữ liệu dùng giới hạn `limit` kết hợp cập nhật cục bộ lạc quan (optimistic state) thay vì ghi đè liên tục.
  - *Lý do*: Tránh tiêu tốn lượt ghi Firestore trong lúc di chuyển chuột và giữ trải nghiệm kéo thả mượt dưới 16ms.

- **Quyết định 3: Xử lý tìm kiếm và lọc nâng cao**
  - *Giải pháp chọn*: Tải danh sách công việc theo người dùng (giới hạn hợp lý theo truy vấn có cấu trúc) và thực hiện tìm kiếm văn bản, lọc kết hợp (ưu tiên + thẻ + hạn chót + từ khóa) tức thì phía client.
  - *Lý do*: Firestore không hỗ trợ tìm kiếm chuỗi con toàn văn tự nhiên; lọc kết hợp trên tập dữ liệu cá nhân mang lại độ trễ gần bằng 0 khi gõ tìm kiếm mà không cần tạo hàng chục chỉ mục phức tạp.

- **Quyết định 4: Khắc phục các lỗi logic kế thừa từ mã nguồn gốc**
  - *Giải pháp chọn*: Chuẩn hóa thống nhất giá trị trạng thái `"completed"` (khắc phục chỗ kiểm tra nhầm `"complete"` ở màn hình trống), đồng bộ lựa chọn khoảng thời gian `"all"` thay cho `"year"` bị lệch giữa frontend và bộ lọc, và loại bỏ cảnh báo gọi cập nhật trạng thái trong lúc render phân trang.

---

## 4. Kiến Trúc Kỹ Thuật & Chiến Lược Dữ Liệu

### Sơ Đồ Kiến Trúc Hệ Thống

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         TodoX Client (React + Vite)                     │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐   ┌───────────────────┐   ┌────────────────────┐  │
│  │  Auth & Theme    │   │ Workspace Toolbar │   │  Keyboard & Alert  │  │
│  │  Gate Provider   │   │ Theme/Export/Help │   │  Engine (Shortcut) │  │
│  └────────┬─────────┘   └─────────┬─────────┘   └─────────┬──────────┘  │
│           │                       │                       │             │
│           ▼                       ▼                       ▼             │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                     TodoX Workspace View                          │  │
│  │  ┌──────────────┐  ┌────────────────────┐  ┌───────────────────┐  │  │
│  │  │ Top Bar      │  │ Quick Add & Meta   │  │ Search / Filter / │  │  │
│  │  │ (3 Zones)    │  │ Priority/Due/Tags  │  │ Sort Controls     │  │  │
│  │  └──────────────┘  └────────────────────┘  └───────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────────────────────┐  │  │
│  │  │ Drag-and-Drop Task List + Inline Edit + Deadline Reminder   │  │  │
│  │  └─────────────────────────────────────────────────────────────┘  │  │
│  └────────────────────────────────┬──────────────────────────────────┘  │
└───────────────────────────────────┼─────────────────────────────────────┘
                                    │ Firebase SDK (Authenticated User)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   Firebase Auth & Cloud Firestore                       │
├─────────────────────────────────────────────────────────────────────────┤
│  • Auth: Google Sign-In (email_verified bắt buộc cho ghi dữ liệu)       │
│  • Security Rules: Chỉ chủ sở hữu (uid == userId) được đọc/ghi          │
│                                                                         │
│  /users/{userId}/tasks/{taskId}         -> Công việc cá nhân            │
│  /users/{userId}/preferences/settings   -> Tùy chọn Sáng/Tối & nhắc hẹn │
└─────────────────────────────────────────────────────────────────────────┘
```

### Mô Hình Dữ Liệu & Bảo Mật

- **Thực thể Công việc (`Task`)** lưu tại `/users/{userId}/tasks/{taskId}`:
  - `ownerId`: Mã định danh người dùng (`uid`), bất biến sau khi tạo.
  - `title`: Tiêu đề công việc (chuỗi ký tự, bắt buộc, giới hạn độ dài hợp lý để tránh phình dữ liệu).
  - `status`: Trạng thái (`"active"` | `"completed"`).
  - `priority`: Mức ưu tiên (`"high"` | `"medium"` | `"low"`).
  - `dueAt`: Thời điểm hạn chót (Timestamp hoặc `null`).
  - `tags`: Danh sách thẻ phân loại (mảng chuỗi tối đa 5 phần tử, mỗi thẻ giới hạn độ dài).
  - `order`: Chỉ số thứ tự số nguyên dùng cho kéo thả sắp xếp thủ công.
  - `completedAt`: Thời điểm hoàn thành (Timestamp hoặc `null`).
  - `createdAt` / `updatedAt`: Dấu thời gian máy chủ (`serverTimestamp()`), bất biến `createdAt` khi cập nhật.
- **Thực thể Tùy chọn (`UserPreferences`)** lưu tại `/users/{userId}/preferences/settings`:
  - `theme`: `"dark"` | `"light"`.
  - `notificationsEnabled`: `boolean`.
  - `updatedAt`: Dấu thời gian máy chủ.
- **Quy tắc bảo mật Firestore (`firestore.rules`)**:
  - Chặn mặc định toàn bộ đường dẫn chưa khai báo.
  - Mọi thao tác đọc, liệt kê, tạo, sửa, xóa trên nhánh `/users/{userId}/...` chỉ hợp lệ khi `request.auth.uid == userId` và tài khoản đã xác thực email.
  - Kiểm tra nghiêm ngặt danh sách trường hợp lệ (`hasOnly`), kiểu dữ liệu, giới hạn độ dài chuỗi/mảng thẻ và tính bất biến của `ownerId`, `createdAt`.
  - Định nghĩa đầy đủ trong `firebase-blueprint.json`, kiểm tra qua ESLint bảo mật Firebase và triển khai quy tắc tự động.

### Ánh Xạ Tương Tác & Trạng Thái

- **Khởi tạo & Xác thực**:
  - Theo dõi trạng thái xác thực và chỉ mở kết nối lắng nghe danh sách công việc khi phiên đăng nhập đã sẵn sàng.
  - Kiểm tra kết nối ban đầu tới Firestore và bọc toàn bộ thao tác đọc/ghi trong trình xử lý lỗi có cấu trúc kèm thông tin ngữ cảnh người dùng và đường dẫn.
- **Tạo & Sửa công việc**:
  - Xác thực dữ liệu đầu vào phía giao diện (cắt khoảng trắng tiêu đề, chuẩn hóa tối đa 5 thẻ, kiểm tra định dạng ngày giờ hợp lệ) khớp hoàn toàn với ràng buộc trong `firebase-blueprint.json` và `firestore.rules`.
- **Kéo thả sắp xếp**:
  - Hỗ trợ cả kéo thả bằng con trỏ (HTML5 Drag & Drop / Pointer events có chỉ báo vị trí thả rõ ràng) và nút lên/xuống cho khả năng truy cập bằng bàn phím; ghi cập nhật theo lô chỉ khi kết thúc thả.
- **Xuất dữ liệu**:
  - Tạo tệp CSV/JSON trực tiếp trên trình duyệt từ tập công việc đang lọc (hoặc toàn bộ) và kích hoạt tải xuống tức thì không cần qua máy chủ trung gian.
