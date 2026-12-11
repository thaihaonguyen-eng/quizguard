# QuizGuard — Hệ thống thi trắc nghiệm trực tuyến tích hợp giám sát phòng thi thời gian thực

## 1. Cấu trúc dự án

```text
├── .gitignore              # Đã loại trừ .env, node_modules/, dist/, logs
├── server/                 # Backend (Node.js + Express + Mongoose + Socket.io)
│   ├── .env.example
│   └── src/
└── client/                 # Frontend (React.js + Vite + Tailwind CSS + Socket.io-client)
    ├── .env.example
    └── src/
```

---

## 2. Cấu hình biến môi trường (`.env`)

> **Lưu ý:** File `.env` đã được khai báo trong `.gitignore` để không bao giờ đẩy thông tin nhạy cảm lên Git.

### Backend (`server/.env`)
Sao chép từ `server/.env.example`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/quizguard?retryWrites=true&w=majority
JWT_SECRET=change_this_to_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Frontend (`client/.env`)
Sao chép từ `client/.env.example` (không bắt buộc nếu chạy đúng cổng mặc định `5000`):
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## 3. Hướng dẫn nhanh lấy `MONGODB_URI` từ MongoDB Atlas

1. **Tạo Cluster:** Đăng nhập [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) -> chọn **Create** -> chọn gói miễn phí **M0** -> bấm **Create Deployment**.
2. **Tạo Database User:** Vào mục **Database Access** -> **Add New Database User** -> tạo username và password (nên lưu lại, tránh ký tự đặc biệt hoặc mã hóa URL nếu có `@`, `#`, `:`).
3. **Mở IP truy cập:** Vào mục **Network Access** -> **Add IP Address** -> chọn **Allow Access from Anywhere** (`0.0.0.0/0` khi phát triển/demo) hoặc IP máy hiện tại -> **Confirm**.
4. **Lấy chuỗi kết nối:** Quay lại **Database** -> bấm **Connect** trên cluster -> chọn **Drivers** (Node.js) -> sao chép chuỗi dạng:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`
5. **Điền vào `server/.env`:** Thay `<username>`, `<password>` và thêm tên database `/quizguard` trước dấu `?`:
   `mongodb+srv://quizuser:MatKhau123@cluster0.abcde.mongodb.net/quizguard?retryWrites=true&w=majority`

---

## 4. Cài đặt, nạp dữ liệu mẫu (`seed.js`) và chạy dự án

### Bước A — Cài đặt thư viện
```powershell
cd server
npm install
cd ..\client
npm install
```

### Bước B — Tạo dữ liệu mẫu (`seed.js`)
Đảm bảo đã cấu hình `server/.env`, sau đó chạy:
```powershell
cd server
npm run seed
```

Dữ liệu mẫu được tạo sẵn gồm:
- **Admin:** `admin@quizguard.vn` / `Admin@123`
- **Teacher:** `teacher@quizguard.vn` / `Teacher@123`
- **Student 1:** `student1@quizguard.vn` / `Student@123` (Nguyễn Văn An)
- **Student 2:** `student2@quizguard.vn` / `Student@123` (Trần Thị Bình)
- **Môn học:** `WEB301` (*Phát triển Ứng dụng Web*) và `CS101` (*Cơ sở Dữ liệu & Mạng máy tính*)
- **Ngân hàng câu hỏi:** 15 câu hỏi mẫu thuộc `WEB301` (5 Dễ, 5 Trung bình, 5 Khó)
- **Phòng thi mở sẵn:** Mã phòng **`QG-2025`** (15 phút, 8 câu: 3 Dễ / 3 Trung bình / 2 Khó, điểm đạt `5`, ngưỡng chuyển tab `3`)

### Bước C — Khởi chạy Backend & Frontend
Mở 2 terminal riêng biệt:
```powershell
# Terminal 1 - Backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2 - Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## 5. Kịch bản kiểm thử đầy đủ các luồng (E2E Checklist)

### Kịch bản 1: Đăng nhập, Đăng ký & Phân quyền (Protected Routes)
1. Truy cập `http://localhost:5173/register`, tạo thử tài khoản Sinh viên mới -> tự động chuyển hướng vào `/student/join`.
2. Đăng xuất, thử truy cập trực tiếp `/admin/users` hoặc `/teacher/exams` -> bị chặn về `/login`.
3. Đăng nhập với tài khoản Sinh viên rồi thử vào `/teacher/exams` -> tự động điều hướng về `/student/join`.

### Kịch bản 2: Quản trị viên (`Admin`)
1. Đăng nhập `admin@quizguard.vn` / `Admin@123`.
2. Tại **Quản lý tài khoản**: thử tạo tài khoản Giảng viên mới, lọc theo vai trò, tìm kiếm, khóa/mở khóa tài khoản.
3. Tại **Quản lý môn học**: tạo môn học mới, sửa tên, thử xóa môn `WEB301` đang có câu hỏi -> hệ thống báo lỗi ràng buộc (HTTP 409) bảo vệ dữ liệu.

### Kịch bản 3: Giảng viên (`Teacher`) — Ngân hàng câu hỏi & Phòng thi
1. Đăng nhập `teacher@quizguard.vn` / `Teacher@123`.
2. Tại **Ngân hàng câu hỏi**: lọc theo môn `WEB301`, kiểm tra đủ 15 câu (5 Dễ / 5 Trung bình / 5 Khó), thử thêm/sửa/xóa 1 câu hỏi.
3. Tại **Phòng thi & Giám sát**: tạo một phòng thi mới cho môn `WEB301` -> kiểm tra hệ thống sinh mã phòng duy nhất `QG-XXXX` và kiểm tra nút bật/tắt trạng thái mở phòng.

### Kịch bản 4: Thi trực tuyến, Bảo mật đề, Auto-save & Khôi phục F5 (`Student`)
1. Mở một cửa sổ trình duyệt ẩn danh (Incognito), đăng nhập `student1@quizguard.vn` / `Student@123`.
2. Nhập mã phòng **`QG-2025`** và bấm **Bắt đầu làm bài**.
3. **Kiểm tra bảo mật đề thi:** Mở DevTools (`F12`) -> tab **Network** -> xem response của `POST /api/attempts/start` -> xác nhận mảng `questions` **hoàn toàn không chứa** `correctAnswer` hay `explanation`.
4. Chọn đáp án cho 3 câu hỏi đầu -> quan sát chỉ báo chuyển sang **Đã tự động lưu**.
5. Bấm **F5** tải lại trang -> xác nhận đúng bộ 8 câu hỏi cũ, 3 đáp án vừa chọn vẫn còn nguyên, và đồng hồ tiếp tục đếm ngược đúng theo `expiresAt` của server.

### Kịch bản 5: Giám sát thời gian thực (Socket.io Live Monitoring)
1. Trên trình duyệt thường (tài khoản Giảng viên), mở phòng `QG-2025` -> bấm **Giám sát trực tiếp**.
2. Kiểm tra sinh viên `Nguyễn Văn An` hiển thị trạng thái **Online** (chấm xanh nhấp nháy) và tiến độ `3/8 câu`.
3. Ở cửa sổ ẩn danh (Sinh viên), chọn thêm 2 câu -> bảng giám sát bên Giảng viên tự cập nhật `5/8 câu` ngay lập tức (không cần F5).
4. Ở cửa sổ Sinh viên, chuyển sang tab khác 3 lần (mỗi lần cách nhau > 1.5 giây):
   - Màn hình Sinh viên hiện banner cảnh báo rời tab.
   - Màn hình Giảng viên nhận cảnh báo tức thì ở khung **Nhật ký cảnh báo tức thì**, cột chuyển tab tăng lên `3 / 3 (Vượt ngưỡng!)` và **highlight đỏ cả dòng** của sinh viên.
5. Thử đóng tab thi của Sinh viên -> trạng thái bên Giảng viên chuyển sang **Offline**; mở lại đường dẫn thi -> chuyển lại **Online**.

### Kịch bản 6: Nộp bài, Chấm điểm Server, Lịch sử & Xuất CSV
1. Sinh viên bấm **Hoàn tất & Nộp bài** -> xác nhận hộp thoại.
2. Hệ thống chuyển sang trang Kết quả chi tiết: hiển thị điểm thang 10, trạng thái Đạt/Chưa đạt, số câu đúng và giải thích chi tiết từng câu.
3. Vào mục **Lịch sử thi** kiểm tra bài vừa nộp đã được lưu.
4. Quay lại màn hình **Giám sát trực tiếp** của Giảng viên -> dòng của sinh viên chuyển sang **Đã nộp bài** kèm điểm số; bấm **Xem kết quả & Xuất CSV** -> kiểm tra thống kê điểm TB, tỷ lệ đạt và bấm **Xuất bảng điểm CSV** để tải file `.csv` (mở bằng Excel hiển thị chuẩn tiếng Việt nhờ UTF-8 BOM).
