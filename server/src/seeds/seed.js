const mongoose = require('mongoose');
const { validateEnv } = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Question = require('../models/Question');
const Exam = require('../models/Exam');
const ExamAttempt = require('../models/ExamAttempt');

// 18 câu hỏi WEB301 (6 Dễ, 6 Trung bình, 6 Khó)
const WEB301_QUESTIONS = [
  // 6 EASY
  {
    difficulty: 'easy',
    content: 'Trong HTTP, phương thức nào thường được sử dụng để lấy dữ liệu từ máy chủ mà không làm thay đổi tài nguyên?',
    options: ['POST', 'GET', 'PUT', 'DELETE'],
    correctAnswer: 1,
    explanation: 'GET là phương thức an toàn và bất biến (idempotent) dùng để truy vấn dữ liệu.',
  },
  {
    difficulty: 'easy',
    content: 'Mã trạng thái HTTP 404 mang ý nghĩa gì?',
    options: [
      'Yêu cầu thành công',
      'Không có quyền truy cập',
      'Không tìm thấy tài nguyên được yêu cầu',
      'Lỗi nội bộ máy chủ',
    ],
    correctAnswer: 2,
    explanation: '404 Not Found cho biết máy chủ không tìm thấy tài nguyên tương ứng với URL.',
  },
  {
    difficulty: 'easy',
    content: 'Trong HTML5, thẻ nào dùng để nhúng mã JavaScript vào trang web?',
    options: ['<js>', '<script>', '<code>', '<javascript>'],
    correctAnswer: 1,
    explanation: 'Thẻ <script> được dùng để viết trực tiếp hoặc liên kết tệp JavaScript ngoài.',
  },
  {
    difficulty: 'easy',
    content: 'Hook nào trong React được dùng để khai báo và quản lý state bên trong functional component?',
    options: ['useEffect', 'useRef', 'useState', 'useMemo'],
    correctAnswer: 2,
    explanation: 'useState trả về giá trị state hiện tại và hàm cập nhật state đó.',
  },
  {
    difficulty: 'easy',
    content: 'Cơ sở dữ liệu MongoDB lưu trữ các bản ghi (document) dưới định dạng nào?',
    options: ['XML', 'BSON (JSON nhị phân)', 'CSV', 'YAML'],
    correctAnswer: 1,
    explanation: 'MongoDB lưu trữ dữ liệu dưới dạng BSON (Binary JSON) để hỗ trợ nhiều kiểu dữ liệu và truy vấn nhanh.',
  },
  {
    difficulty: 'easy',
    content: 'Thuộc tính CSS Flexbox nào dùng để căn chỉnh các phần tử con theo trục chính (main axis)?',
    options: ['align-items', 'justify-content', 'flex-wrap', 'gap'],
    correctAnswer: 1,
    explanation: 'justify-content căn chỉnh theo trục chính (ngang khi flex-direction: row), còn align-items theo trục phụ.',
  },
  // 6 MEDIUM
  {
    difficulty: 'medium',
    content: 'JWT (JSON Web Token) tiêu chuẩn gồm 3 phần được ngăn cách bởi dấu chấm (.) theo thứ tự nào?',
    options: [
      'Payload . Header . Signature',
      'Header . Payload . Signature',
      'Signature . Header . Payload',
      'Header . Signature . Payload',
    ],
    correctAnswer: 1,
    explanation: 'Cấu trúc chuẩn của JWT là Header.Payload.Signature.',
  },
  {
    difficulty: 'medium',
    content: 'Khi dùng React `useEffect(() => { ... }, [])` với mảng phụ thuộc rỗng `[]`, callback sẽ chạy khi nào?',
    options: [
      'Sau mỗi lần component re-render',
      'Chỉ một lần sau khi component mount (trong chế độ production)',
      'Chỉ khi state bên trong thay đổi',
      'Trước khi component render lần đầu',
    ],
    correctAnswer: 1,
    explanation: 'Dependency array rỗng [] khiến effect chỉ chạy sau lần render đầu tiên (mount) và cleanup khi unmount.',
  },
  {
    difficulty: 'medium',
    content: 'Trong Express.js, middleware xử lý lỗi tập trung bắt buộc phải có bao nhiêu tham số?',
    options: [
      '2 tham số (req, res)',
      '3 tham số (req, res, next)',
      '4 tham số (err, req, res, next)',
      '5 tham số (err, req, res, next, app)',
    ],
    correctAnswer: 2,
    explanation: 'Express nhận diện error-handling middleware thông qua chữ ký 4 tham số (err, req, res, next).',
  },
  {
    difficulty: 'medium',
    content: 'CORS (Cross-Origin Resource Sharing) là cơ chế do thành phần nào thực thi để bảo vệ người dùng?',
    options: [
      'Trình duyệt web (Browser)',
      'Hệ quản trị cơ sở dữ liệu',
      'Trình biên dịch Node.js',
      'Máy chủ DNS',
    ],
    correctAnswer: 0,
    explanation: 'Trình duyệt thực thi Same-Origin Policy và kiểm tra các header CORS do server trả về.',
  },
  {
    difficulty: 'medium',
    content: 'Trong Mongoose, để thiết lập một thuộc tính mặc định không được trả về khi truy vấn (ví dụ trường `password`), ta dùng tùy chọn nào?',
    options: ['hidden: true', 'private: true', 'select: false', 'exclude: true'],
    correctAnswer: 2,
    explanation: 'Thuộc tính select: false trong Schema giúp loại bỏ trường đó khỏi kết quả truy vấn mặc định.',
  },
  {
    difficulty: 'medium',
    content: 'Trong React Router DOM v6, hook nào trả về hàm điều hướng lập trình giữa các trang?',
    options: ['useHistory', 'useNavigate', 'useLocation', 'useParams'],
    correctAnswer: 1,
    explanation: 'useNavigate() thay thế useHistory() ở React Router v6 để thực hiện chuyển trang qua code.',
  },
  // 6 HARD
  {
    difficulty: 'hard',
    content: 'Trong Node.js Event Loop, loại callback nào được thực thi ngay sau pha hiện tại trước khi chuyển sang pha tiếp theo và có độ ưu tiên cao hơn `setTimeout(..., 0)`?',
    options: ['setImmediate()', 'process.nextTick()', 'setInterval()', 'fs.readFile()'],
    correctAnswer: 1,
    explanation: 'process.nextTick() nằm trong nextTickQueue và được xả sạch ngay sau mỗi thao tác hiện tại trước các macrotask.',
  },
  {
    difficulty: 'hard',
    content: 'Để tránh điều kiện tranh chấp (race condition) khi sinh viên bấm nộp bài nhiều lần đồng thời, giải pháp nào trên MongoDB đảm bảo tính nguyên tử (atomic) tốt nhất?',
    options: [
      'Dùng findById rồi kiểm tra if trong JS và gọi save()',
      'Dùng findOneAndUpdate với điều kiện lọc status: "in_progress" để khóa chuyển trạng thái trong một thao tác duy nhất',
      'Tạo setTimeout 1 giây trước khi cập nhật',
      'Khóa bằng biến boolean trên trình duyệt',
    ],
    correctAnswer: 1,
    explanation: 'findOneAndUpdate với bộ lọc trạng thái đảm bảo chỉ duy nhất một request thắng cuộc và chuyển được trạng thái.',
  },
  {
    difficulty: 'hard',
    content: 'Vì sao khi xây dựng hệ thống thi trực tuyến, thời gian kết thúc (`expiresAt`) phải được lưu và kiểm tra tại server thay vì chỉ đếm ngược ở trình duyệt?',
    options: [
      'Vì trình duyệt không hỗ trợ hàm setInterval',
      'Vì đồng hồ hệ thống phía client có thể bị chỉnh sửa hoặc request có thể gửi trực tiếp qua API sau khi hết giờ',
      'Vì server chạy nhanh hơn trình duyệt',
      'Vì Tailwind CSS không hỗ trợ hiển thị đồng hồ',
    ],
    correctAnswer: 1,
    explanation: 'Mọi dữ liệu và logic phía client đều có thể bị giả mạo; server phải là nguồn sự thật duy nhất (single source of truth).',
  },
  {
    difficulty: 'hard',
    content: 'Trong Mongoose, phương thức `findByIdAndUpdate` có kích hoạt middleware `pre("save")` đã khai báo trên Schema hay không?',
    options: [
      'Có, luôn luôn kích hoạt',
      'Chỉ kích hoạt khi truyền { new: true }',
      'Không, pre("save") chỉ chạy khi gọi doc.save() hoặc Model.create()',
      'Chỉ kích hoạt với trường kiểu Number',
    ],
    correctAnswer: 2,
    explanation: 'findByIdAndUpdate là query middleware (findOneAndUpdate), không chạy document middleware pre("save").',
  },
  {
    difficulty: 'hard',
    content: 'Khi kết hợp `visibilitychange` và `window.blur` để phát hiện rời tab thi trên trình duyệt, vì sao cần thêm cơ chế debounce/cooldown?',
    options: [
      'Để giảm dung lượng bộ nhớ RAM của MongoDB',
      'Vì một lần chuyển cửa sổ có thể kích hoạt cả hai sự kiện liên tiếp, dễ đếm trùng 2 lần vi phạm cho 1 hành động',
      'Vì trình duyệt chặn sự kiện blur nếu không có cooldown',
      'Để tự động nộp bài nhanh hơn',
    ],
    correctAnswer: 1,
    explanation: 'Một hành động chuyển tab hoặc Alt+Tab thường làm phát sinh cả blur và visibilitychange gần như cùng lúc.',
  },
  {
    difficulty: 'hard',
    content: 'Khi phát đề thi ngẫu nhiên có xáo trộn thứ tự đáp án A/B/C/D cho từng sinh viên, vì sao server cần lưu mảng `optionOrder` hoặc danh sách đáp án đã trộn vào `ExamAttempt`?',
    options: [
      'Để giảm tải cho CSS khi render',
      'Để khi sinh viên F5 tải lại trang vị trí đáp án không bị đổi và server đối chiếu chấm điểm chính xác 100%',
      'Để MongoDB tự động dịch nội dung câu hỏi',
      'Để sinh viên tự chọn thứ tự câu hỏi',
    ],
    correctAnswer: 1,
    explanation: 'Lưu snapshot thứ tự đáp án trong ExamAttempt đảm bảo nhất quán giao diện sau F5 và chấm điểm đúng theo vị trí đã hiển thị.',
  },
];

// 18 câu hỏi CS101 - Cơ sở Dữ liệu (6 Dễ, 6 Trung bình, 6 Khó)
const CS101_QUESTIONS = [
  // 6 EASY
  {
    difficulty: 'easy',
    content: 'Trong SQL, câu lệnh nào dùng để lấy dữ liệu từ một bảng?',
    options: ['INSERT', 'SELECT', 'UPDATE', 'DELETE'],
    correctAnswer: 1,
    explanation: 'SELECT là câu lệnh DML dùng để truy vấn và trích xuất dữ liệu từ bảng.',
  },
  {
    difficulty: 'easy',
    content: 'Khóa chính (Primary Key) trong bảng quan hệ có tính chất nào sau đây?',
    options: [
      'Có thể chứa giá trị NULL',
      'Có thể trùng lặp giữa các dòng',
      'Duy nhất cho mỗi bản ghi và không được NULL',
      'Chỉ áp dụng cho cột kiểu chuỗi',
    ],
    correctAnswer: 2,
    explanation: 'Primary Key định danh duy nhất từng bản ghi trong bảng nên bắt buộc UNIQUE và NOT NULL.',
  },
  {
    difficulty: 'easy',
    content: 'Từ khóa SQL nào dùng để sắp xếp kết quả truy vấn theo thứ tự tăng dần hoặc giảm dần?',
    options: ['GROUP BY', 'ORDER BY', 'SORT BY', 'ALIGN BY'],
    correctAnswer: 1,
    explanation: 'ORDER BY ... ASC/DESC dùng để sắp xếp tập kết quả trả về.',
  },
  {
    difficulty: 'easy',
    content: 'Mệnh đề nào trong SQL dùng để lọc các bản ghi thỏa mãn điều kiện trong câu lệnh SELECT?',
    options: ['WHERE', 'HAVING', 'FROM', 'JOIN'],
    correctAnswer: 0,
    explanation: 'WHERE lọc từng dòng dữ liệu trước khi gom nhóm; HAVING lọc sau GROUP BY.',
  },
  {
    difficulty: 'easy',
    content: 'Hàm tổng hợp (Aggregate Function) nào trong SQL dùng để đếm số lượng bản ghi?',
    options: ['SUM()', 'COUNT()', 'AVG()', 'MAX()'],
    correctAnswer: 1,
    explanation: 'COUNT(*) hoặc COUNT(cột) trả về tổng số dòng thỏa điều kiện.',
  },
  {
    difficulty: 'easy',
    content: 'Khóa ngoại (Foreign Key) được sử dụng để làm gì trong cơ sở dữ liệu quan hệ?',
    options: [
      'Mã hóa mật khẩu người dùng',
      'Liên kết dữ liệu giữa hai bảng và đảm bảo toàn vẹn tham chiếu',
      'Xóa toàn bộ dữ liệu trong bảng',
      'Tăng kích thước ổ đĩa',
    ],
    correctAnswer: 1,
    explanation: 'Foreign Key tham chiếu tới Primary Key/Unique Key của bảng khác để duy trì toàn vẹn quan hệ.',
  },
  // 6 MEDIUM
  {
    difficulty: 'medium',
    content: 'Loại JOIN nào trả về tất cả các dòng từ bảng bên trái và các dòng khớp từ bảng bên phải (nếu không khớp trả về NULL)?',
    options: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'CROSS JOIN'],
    correctAnswer: 1,
    explanation: 'LEFT JOIN (hay LEFT OUTER JOIN) giữ toàn bộ bản ghi ở bảng bên trái.',
  },
  {
    difficulty: 'medium',
    content: 'Trong chuẩn hóa cơ sở dữ liệu, Dạng chuẩn 2 (2NF) yêu cầu bảng phải đạt 1NF và thỏa mãn điều kiện nào?',
    options: [
      'Không còn thuộc tính đa trị',
      'Mọi thuộc tính không khóa phải phụ thuộc hàm đầy đủ vào toàn bộ khóa chính',
      'Không có khóa ngoại nào trỏ tới bảng khác',
      'Chỉ có tối đa 3 cột',
    ],
    correctAnswer: 1,
    explanation: '2NF loại bỏ phụ thuộc hàm bộ phận (partial dependency) vào một phần của khóa chính ghép.',
  },
  {
    difficulty: 'medium',
    content: 'Trong tính chất ACID của giao dịch (Transaction), chữ "A" (Atomicity) mang ý nghĩa gì?',
    options: [
      'Dữ liệu luôn khả dụng 100%',
      'Giao dịch hoặc thực hiện thành công toàn bộ, hoặc hủy bỏ (rollback) toàn bộ',
      'Dữ liệu tự động sao lưu mỗi giờ',
      'Mọi truy vấn đều chạy song song',
    ],
    correctAnswer: 1,
    explanation: 'Atomicity (tính nguyên tử) đảm bảo "all or nothing" cho một giao dịch.',
  },
  {
    difficulty: 'medium',
    content: 'Trong MongoDB, lệnh `db.users.createIndex({ email: 1 }, { unique: true })` tạo loại chỉ mục gì?',
    options: [
      'Chỉ mục giảm dần không duy nhất',
      'Chỉ mục tăng dần và đảm bảo giá trị email không trùng lặp',
      'Chỉ mục toàn văn (Text Index)',
      'Chỉ mục địa lý (2dsphere)',
    ],
    correctAnswer: 1,
    explanation: 'Giá trị 1 biểu thị sắp xếp tăng dần và unique: true ngăn trùng lặp giá trị.',
  },
  {
    difficulty: 'medium',
    content: 'Sự khác biệt chính giữa `DELETE` và `TRUNCATE` trong SQL là gì?',
    options: [
      'DELETE có thể lọc bằng WHERE và ghi log từng dòng; TRUNCATE xóa sạch toàn bảng nhanh hơn và không dùng WHERE',
      'TRUNCATE chỉ xóa cấu trúc cột còn giữ lại dữ liệu',
      'DELETE tự động xóa luôn bảng khỏi schema',
      'Không có sự khác biệt nào',
    ],
    correctAnswer: 0,
    explanation: 'DELETE là DML hỗ trợ điều kiện WHERE, còn TRUNCATE là DDL giải phóng toàn bộ trang dữ liệu của bảng.',
  },
  {
    difficulty: 'medium',
    content: 'Trong MongoDB Aggregation Pipeline, stage `$group` dùng để làm gì?',
    options: [
      'Lọc các document theo điều kiện',
      'Gom nhóm các document theo `_id` và tính toán giá trị tổng hợp như `$sum`, `$avg`',
      'Sắp xếp kết quả theo thứ tự giảm dần',
      'Giới hạn số lượng document trả về',
    ],
    correctAnswer: 1,
    explanation: '$group gom các document có cùng khóa nhóm để thực hiện thống kê tổng hợp.',
  },
  // 6 HARD
  {
    difficulty: 'hard',
    content: 'Vì sao đánh quá nhiều Index trên một bảng có tần suất ghi (INSERT/UPDATE/DELETE) rất cao lại làm giảm hiệu năng?',
    options: [
      'Vì SQL cấm tạo quá 3 index mỗi bảng',
      'Vì mỗi thao tác ghi dữ liệu phải đồng thời cập nhật lại cấu trúc B-Tree của tất cả các index liên quan',
      'Vì index làm tăng tốc độ đọc nhưng xóa dữ liệu cũ',
      'Vì index buộc phải lưu trên RAM hoàn toàn',
    ],
    correctAnswer: 1,
    explanation: 'Index tăng tốc đọc (SELECT) nhưng tạo chi phí bảo trì cấu trúc chỉ mục mỗi khi thêm/sửa/xóa.',
  },
  {
    difficulty: 'hard',
    content: 'Hiện tượng "Dirty Read" trong cơ sở dữ liệu xảy ra khi nào?',
    options: [
      'Một giao dịch đọc được dữ liệu chưa được commit của một giao dịch khác đang chạy',
      'Hai giao dịch cùng đọc một dòng dữ liệu đã commit',
      'Bảng bị thiếu khóa chính',
      'Ổ cứng đầy dung lượng khi backup',
    ],
    correctAnswer: 0,
    explanation: 'Dirty Read xảy ra ở mức cô lập thấp (như Read Uncommitted) khi đọc dữ liệu tạm có thể bị rollback.',
  },
  {
    difficulty: 'hard',
    content: 'Với chỉ mục ghép (Compound Index) `{ subject: 1, difficulty: 1 }` trong MongoDB, truy vấn nào sau đây KHÔNG tận dụng được tiền tố đầu của chỉ mục?',
    options: [
      'db.questions.find({ subject: id1 })',
      'db.questions.find({ subject: id1, difficulty: "easy" })',
      'db.questions.find({ difficulty: "easy" })',
      'db.questions.find({ subject: id1 }).sort({ difficulty: 1 })',
    ],
    correctAnswer: 2,
    explanation: 'Theo quy tắc Index Prefix, truy vấn chỉ lọc theo trường thứ 2 (difficulty) mà bỏ qua subject không dùng được đầu B-Tree.',
  },
  {
    difficulty: 'hard',
    content: 'Dạng chuẩn Boyce-Codd (BCNF) khắc phục triệt để loại phụ thuộc nào còn tồn tại ở 3NF?',
    options: [
      'Phụ thuộc bắc cầu vào thuộc tính không khóa',
      'Trường hợp một phần của khóa ứng viên phụ thuộc hàm vào thuộc tính không phải siêu khóa',
      'Thuộc tính chứa mảng JSON',
      'Bảng có khóa ngoại tự tham chiếu',
    ],
    correctAnswer: 1,
    explanation: 'BCNF yêu cầu với mọi phụ thuộc hàm X -> Y không tầm thường, X bắt buộc phải là siêu khóa.',
  },
  {
    difficulty: 'hard',
    content: 'Hiện tượng "Phantom Read" trong SQL Transaction khác với "Non-Repeatable Read" ở điểm nào?',
    options: [
      'Phantom Read xuất hiện thêm/bớt các dòng mới thỏa điều kiện WHERE khi chạy lại truy vấn; Non-Repeatable Read là giá trị của cùng 1 dòng bị sửa đổi',
      'Phantom Read chỉ xảy ra khi mất điện',
      'Non-Repeatable Read chỉ xảy ra với câu lệnh INSERT',
      'Hai khái niệm hoàn toàn giống nhau',
    ],
    correctAnswer: 0,
    explanation: 'Phantom Read liên quan đến tập hợp dòng mới được chèn/xóa bởi transaction khác trong phạm vi lọc.',
  },
  {
    difficulty: 'hard',
    content: 'Trong định lý CAP cho hệ thống cơ sở dữ liệu phân tán, khi xảy ra phân vùng mạng (Partition Tolerance - P), hệ thống buộc phải đánh đổi giữa hai yếu tố nào?',
    options: [
      'Consistency (Nhất quán) và Availability (Khả dụng)',
      'Atomicity và Durability',
      'Security và Scalability',
      'Normalization và Indexing',
    ],
    correctAnswer: 0,
    explanation: 'Theo định lý CAP, khi có sự cố chia cắt mạng (P), hệ thống chỉ có thể chọn ưu tiên CP hoặc AP.',
  },
];

// 18 câu hỏi NET204 - Mạng Máy tính (6 Dễ, 6 Trung bình, 6 Khó)
const NET204_QUESTIONS = [
  // 6 EASY
  {
    difficulty: 'easy',
    content: 'Mô hình tham chiếu OSI gồm bao nhiêu tầng?',
    options: ['4 tầng', '5 tầng', '7 tầng', '8 tầng'],
    correctAnswer: 2,
    explanation: 'Mô hình OSI gồm 7 tầng: Physical, Data Link, Network, Transport, Session, Presentation, Application.',
  },
  {
    difficulty: 'easy',
    content: 'Giao thức DNS (Domain Name System) có chức năng chính là gì?',
    options: [
      'Mã hóa lưu lượng HTTP',
      'Phân giải tên miền (domain) sang địa chỉ IP',
      'Cấp phát địa chỉ IP động cho thiết bị',
      'Truyền tệp tin qua cổng 21',
    ],
    correctAnswer: 1,
    explanation: 'DNS dịch tên miền dễ nhớ (ví dụ google.com) thành địa chỉ IP tương ứng.',
  },
  {
    difficulty: 'easy',
    content: 'Cổng (Port) mặc định của giao thức HTTPS là bao nhiêu?',
    options: ['22', '80', '443', '3306'],
    correctAnswer: 2,
    explanation: 'HTTP dùng cổng 80 còn HTTPS (HTTP over TLS) dùng cổng 443.',
  },
  {
    difficulty: 'easy',
    content: 'Địa chỉ IPv4 có độ dài bao nhiêu bit?',
    options: ['16 bit', '32 bit', '64 bit', '128 bit'],
    correctAnswer: 1,
    explanation: 'IPv4 dài 32 bit (thường viết dạng 4 octet thập phân), trong khi IPv6 dài 128 bit.',
  },
  {
    difficulty: 'easy',
    content: 'Giao thức DHCP được sử dụng trong mạng máy tính để làm gì?',
    options: [
      'Cấp phát tự động địa chỉ IP, Subnet Mask và Default Gateway cho thiết bị',
      'Chặn các gói tin độc hại',
      'Nén dữ liệu hình ảnh trên web',
      'Quản lý phiên đăng nhập người dùng',
    ],
    correctAnswer: 0,
    explanation: 'DHCP tự động cấu hình thông số mạng (IP, subnet, gateway, DNS) cho client khi kết nối mạng.',
  },
  {
    difficulty: 'easy',
    content: 'Lệnh `ping` sử dụng giao thức nào để kiểm tra kết nối tới một địa chỉ IP đích?',
    options: ['ICMP', 'SMTP', 'FTP', 'SSH'],
    correctAnswer: 0,
    explanation: 'Lệnh ping gửi gói ICMP Echo Request và chờ ICMP Echo Reply từ máy đích.',
  },
  // 6 MEDIUM
  {
    difficulty: 'medium',
    content: 'Quá trình bắt tay 3 bước (3-way handshake) của giao thức TCP diễn ra theo thứ tự cờ nào?',
    options: [
      'ACK -> SYN -> FIN',
      'SYN -> SYN-ACK -> ACK',
      'FIN -> ACK -> SYN',
      'SYN -> ACK -> RST',
    ],
    correctAnswer: 1,
    explanation: 'Client gửi SYN, Server đáp SYN-ACK, Client xác nhận lại bằng ACK để thiết lập kết nối TCP.',
  },
  {
    difficulty: 'medium',
    content: 'Thiết bị Switch hoạt động chủ yếu ở tầng nào trong mô hình OSI và dựa vào địa chỉ gì để chuyển tiếp khung dữ liệu?',
    options: [
      'Tầng 1 (Physical) - Tín hiệu điện',
      'Tầng 2 (Data Link) - Địa chỉ MAC',
      'Tầng 3 (Network) - Địa chỉ IP',
      'Tầng 4 (Transport) - Số cổng Port',
    ],
    correctAnswer: 1,
    explanation: 'Switch tầng 2 học và tra bảng địa chỉ MAC để chuyển frame đúng cổng.',
  },
  {
    difficulty: 'medium',
    content: 'Sự khác biệt cốt lõi giữa TCP và UDP là gì?',
    options: [
      'TCP không cần kết nối còn UDP phải bắt tay 3 bước',
      'TCP hướng kết nối, đảm bảo độ tin cậy và thứ tự gói tin; UDP phi kết nối, độ trễ thấp',
      'UDP chỉ dùng cho mạng LAN còn TCP chỉ dùng cho Internet',
      'TCP chỉ truyền văn bản còn UDP chỉ truyền hình ảnh',
    ],
    correctAnswer: 1,
    explanation: 'TCP có kiểm soát lỗi, truyền lại và thứ tự gói; UDP gọn nhẹ, phù hợp streaming/game/DNS.',
  },
  {
    difficulty: 'medium',
    content: 'Với mặt nạ mạng (Subnet Mask) `/26` (`255.255.255.192`), một mạng con có tối đa bao nhiêu địa chỉ IP cấp cho host sử dụng được?',
    options: ['30', '62', '64', '126'],
    correctAnswer: 1,
    explanation: 'Còn 32 - 26 = 6 bit host -> 2^6 - 2 = 62 địa chỉ host khả dụng (trừ Network ID và Broadcast).',
  },
  {
    difficulty: 'medium',
    content: 'Giao thức ARP (Address Resolution Protocol) thực hiện nhiệm vụ gì trong mạng LAN?',
    options: [
      'Phân giải địa chỉ IPv4 thành địa chỉ vật lý MAC',
      'Phân giải tên miền thành địa chỉ IPv6',
      'Mã hóa lưu lượng VPN',
      'Định tuyến giữa các hệ tự trị trên Internet',
    ],
    correctAnswer: 0,
    explanation: 'ARP ánh xạ địa chỉ IP tầng 3 sang địa chỉ MAC tầng 2 trong cùng miền quảng bá.',
  },
  {
    difficulty: 'medium',
    content: 'Trong kết nối HTTPS, TLS Handshake đảm bảo các thuộc tính bảo mật nào?',
    options: [
      'Chỉ nén dữ liệu nhanh hơn',
      'Xác thực danh tính máy chủ (qua chứng chỉ số), mã hóa dữ liệu và bảo toàn tính toàn vẹn',
      'Ẩn hoàn toàn địa chỉ IP người dùng khỏi ISP',
      'Tăng băng thông vật lý của đường truyền',
    ],
    correctAnswer: 1,
    explanation: 'TLS cung cấp Authentication (Certificate), Confidentiality (Encryption) và Integrity (MAC/AEAD).',
  },
  // 6 HARD
  {
    difficulty: 'hard',
    content: 'Trong giao thức HTTP/2, tính năng nào cho phép gửi nhiều request và response song song trên cùng một kết nối TCP duy nhất mà không bị nghẽn đầu hàng ở tầng ứng dụng?',
    options: [
      'ARP Spoofing',
      'Multiplexing (Ghép kênh theo Stream)',
      'Port Forwarding',
      'Subnetting',
    ],
    correctAnswer: 1,
    explanation: 'HTTP/2 chia dữ liệu thành các binary frame gắn Stream ID để ghép kênh trên 1 kết nối TCP.',
  },
  {
    difficulty: 'hard',
    content: 'Giao thức WebSocket nâng cấp từ kết nối HTTP thông qua mã trạng thái phản hồi nào từ máy chủ?',
    options: [
      '101 Switching Protocols',
      '200 OK',
      '301 Moved Permanently',
      '204 No Content',
    ],
    correctAnswer: 0,
    explanation: 'Server trả về HTTP 101 Switching Protocols kèm header Upgrade: websocket để giữ kết nối song công.',
  },
  {
    difficulty: 'hard',
    content: 'Trong cơ chế kiểm soát tắc nghẽn của TCP (Congestion Control), giai đoạn "Slow Start" tăng kích thước cửa sổ tắc nghẽn (cwnd) như thế nào sau mỗi RTT?',
    options: [
      'Tăng tuyến tính +1 MSS mỗi RTT',
      'Tăng theo hàm mũ (gấp đôi) mỗi RTT cho đến khi chạm ngưỡng ssthresh hoặc mất gói',
      'Giảm một nửa mỗi RTT',
      'Giữ nguyên không đổi',
    ],
    correctAnswer: 1,
    explanation: 'Dù tên là Slow Start, cwnd tăng theo lũy thừa (gấp đôi mỗi RTT) nhờ tăng 1 MSS cho mỗi ACK nhận được.',
  },
  {
    difficulty: 'hard',
    content: 'Cơ chế NAT (Network Address Translation) thường gây khó khăn cho kết nối P2P trực tiếp giữa hai máy nằm sau hai Router khác nhau. Kỹ thuật nào thường dùng để thiết lập phiên kết nối vượt NAT?',
    options: [
      'ICMP Ping Sweep',
      'STUN / TURN / ICE (NAT Traversal)',
      'DHCP Lease Renewal',
      'VLAN Trunking',
    ],
    correctAnswer: 1,
    explanation: 'STUN giúp phát hiện IP:Port công cộng, ICE phối hợp thử đường đi và TURN làm relay dự phòng.',
  },
  {
    difficulty: 'hard',
    content: 'Giao thức BGP (Border Gateway Protocol) hoạt động chủ yếu ở đâu và dựa trên thuật toán định tuyến nào?',
    options: [
      'Trong nội bộ mạng LAN, dùng Link-State',
      'Định tuyến giữa các Hệ tự trị (Autonomous Systems) trên Internet, dùng Path-Vector',
      'Tầng Data Link, dùng Spanning Tree',
      'Giữa trình duyệt và trình chủ web, dùng Round-Robin',
    ],
    correctAnswer: 1,
    explanation: 'BGP là giao thức EGP định tuyến liên miền (inter-AS) sử dụng vector đường đi (AS-PATH).',
  },
  {
    difficulty: 'hard',
    content: 'Mục đích của giao thức STP (Spanning Tree Protocol - IEEE 802.1D) trong mạng Switch tầng 2 là gì?',
    options: [
      'Tăng gấp đôi địa chỉ MAC trên mỗi thiết bị',
      'Ngăn chặn vòng lặp chuyển mạch (switching loop) và bão quảng bá (broadcast storm) khi có đường dự phòng',
      'Cấp phát chứng chỉ SSL tự động',
      'Chuyển đổi IPv4 sang IPv6',
    ],
    correctAnswer: 1,
    explanation: 'STP tính toán cây khung không chu trình, khóa tạm các cổng dự phòng để tránh broadcast storm.',
  },
];

function shuffleWithOrder(options, originalCorrect) {
  const indices = [0, 1, 2, 3];
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const shuffledOptions = indices.map((origIdx) => options[origIdx]);
  const mappedCorrect = indices.indexOf(originalCorrect);
  return {
    options: shuffledOptions,
    optionOrder: indices,
    correctAnswer: mappedCorrect,
  };
}

/**
 * Build a deterministic, realistic completed ExamAttempt with shuffled options and rich violation logs.
 */
function buildFinishedAttempt({
  exam,
  student,
  baseQuestions,
  wrongQuestionIndices,
  violationLogs = [],
  autoSubmitted = false,
  autoSubmitReason = null,
  extendedMinutes = 0,
  minutesAgo = 120,
}) {
  const startedAt = new Date(Date.now() - minutesAgo * 60_000);
  const submittedAt = new Date(startedAt.getTime() + 14 * 60_000);
  const expiresAt = new Date(
    startedAt.getTime() + (exam.durationMinutes + extendedMinutes) * 60_000
  );

  const wrongSet = new Set(wrongQuestionIndices);

  const questionSnapshots = baseQuestions.map((q) => {
    const shuffled = shuffleWithOrder(q.options, q.correctAnswer);
    return {
      questionId: q._id,
      content: q.content,
      options: shuffled.options,
      optionOrder: shuffled.optionOrder,
      difficulty: q.difficulty,
      correctAnswer: shuffled.correctAnswer,
      explanation: q.explanation || '',
    };
  });

  let correctCount = 0;
  const answers = questionSnapshots.map((snap, idx) => {
    const shouldBeWrong = wrongSet.has(idx);
    const chosenOption = shouldBeWrong
      ? (snap.correctAnswer + 1) % 4
      : snap.correctAnswer;
    if (!shouldBeWrong) correctCount += 1;

    return {
      questionId: snap.questionId,
      selectedOption: chosenOption,
      updatedAt: submittedAt,
    };
  });

  const totalQuestions = questionSnapshots.length;
  const score = Math.round((correctCount / totalQuestions) * 10 * 100) / 100;
  const passed = score >= exam.passingScore;

  const normalizedLogs = violationLogs.map((log, i) => ({
    type: log.type,
    message: log.message || '',
    timestamp: new Date(startedAt.getTime() + (i + 1) * 90_000),
  }));

  const penaltyTypes = new Set(['tab_switch', 'window_blur', 'exit_fullscreen', 'disconnected']);
  const violationCount = normalizedLogs.filter((l) => penaltyTypes.has(l.type)).length;
  const tabSwitchCount = normalizedLogs.filter(
    (l) => l.type === 'tab_switch' || l.type === 'window_blur'
  ).length;

  return {
    exam: exam._id,
    student: student._id,
    questions: questionSnapshots,
    answers,
    startedAt,
    expiresAt,
    submittedAt,
    status: autoSubmitReason === 'timeout' ? 'expired' : 'submitted',
    score,
    correctCount,
    totalQuestions,
    passed,
    tabSwitchCount,
    violationCount,
    violationLogs: normalizedLogs,
    autoSubmitted,
    autoSubmitReason,
    extendedMinutes,
  };
}

async function seed() {
  validateEnv();
  await connectDB();

  console.log('[Seed] Clearing existing collections...');
  await Promise.all([
    ExamAttempt.deleteMany({}),
    Exam.deleteMany({}),
    Question.deleteMany({}),
    Subject.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('[Seed] Creating accounts (Admin, Teachers, 8 Students)...');
  const admin = await User.create({
    fullName: 'Quản trị viên Hệ thống',
    email: 'admin@quizguard.vn',
    password: 'Admin@123',
    role: 'admin',
  });

  const teacher1 = await User.create({
    fullName: 'TS. Lê Minh Hoàng',
    email: 'teacher@quizguard.vn',
    password: 'Teacher@123',
    role: 'teacher',
  });

  const teacher2 = await User.create({
    fullName: 'ThS. Phạm Thu Hà',
    email: 'teacher2@quizguard.vn',
    password: 'Teacher@123',
    role: 'teacher',
  });

  const studentProfiles = [
    { fullName: 'Nguyễn Văn An', email: 'student1@quizguard.vn' },
    { fullName: 'Trần Thị Bình', email: 'student2@quizguard.vn' },
    { fullName: 'Lê Quốc Cường', email: 'student3@quizguard.vn' },
    { fullName: 'Phạm Minh Dung', email: 'student4@quizguard.vn' },
    { fullName: 'Hoàng Gia Huy', email: 'student5@quizguard.vn' },
    { fullName: 'Vũ Ngọc Khánh', email: 'student6@quizguard.vn' },
    { fullName: 'Đỗ Tuấn Kiệt', email: 'student7@quizguard.vn' },
    { fullName: 'Bùi Thảo Linh', email: 'student8@quizguard.vn' },
  ];

  const students = [];
  for (const profile of studentProfiles) {
    const created = await User.create({
      ...profile,
      password: 'Student@123',
      role: 'student',
    });
    students.push(created);
  }

  console.log('[Seed] Creating 3 subjects (WEB301, CS101, NET204)...');
  const [webSubject, csSubject, netSubject] = await Subject.insertMany([
    {
      code: 'WEB301',
      name: 'Phát triển Ứng dụng Web',
      description: 'React.js, Node.js, Express, MongoDB, JWT và kiến trúc Web hiện đại.',
      createdBy: admin._id,
    },
    {
      code: 'CS101',
      name: 'Cơ sở Dữ liệu',
      description: 'SQL, chuẩn hóa dữ liệu, giao dịch ACID, đánh chỉ mục và hệ quản trị NoSQL.',
      createdBy: admin._id,
    },
    {
      code: 'NET204',
      name: 'Mạng Máy tính',
      description: 'Mô hình OSI/TCP-IP, định tuyến, DNS, HTTP/2, WebSocket và NAT.',
      createdBy: admin._id,
    },
  ]);

  console.log('[Seed] Inserting 54 questions (18 per subject: 6 Easy, 6 Medium, 6 Hard)...');
  const mapQs = (list, subjectId, creatorId) =>
    list.map((q) => ({ ...q, subject: subjectId, createdBy: creatorId }));

  const insertedWeb = await Question.insertMany(mapQs(WEB301_QUESTIONS, webSubject._id, teacher1._id));
  const insertedCs = await Question.insertMany(mapQs(CS101_QUESTIONS, csSubject._id, teacher1._id));
  const insertedNet = await Question.insertMany(mapQs(NET204_QUESTIONS, netSubject._id, teacher1._id));

  console.log('[Seed] Creating 4 exam rooms...');
  const exams = await Exam.create([
    {
      title: 'Kiểm tra giữa kỳ Phát triển Ứng dụng Web',
      subject: webSubject._id,
      createdBy: teacher1._id,
      roomCode: 'QG-2025',
      durationMinutes: 15,
      questionConfig: { easy: 3, medium: 3, hard: 3 },
      passingScore: 5,
      maxTabSwitches: 3,
      maxViolations: 3,
      shuffleOptions: true,
      isOpen: true,
    },
    {
      title: 'Đánh giá thường kỳ Mạng Máy tính',
      subject: netSubject._id,
      createdBy: teacher1._id,
      roomCode: 'QG-NET1',
      durationMinutes: 20,
      questionConfig: { easy: 4, medium: 3, hard: 3 },
      passingScore: 5,
      maxTabSwitches: 3,
      maxViolations: 3,
      shuffleOptions: true,
      isOpen: true,
    },
    {
      title: 'Thi kết thúc học phần Cơ sở Dữ liệu (Đã tổng kết)',
      subject: csSubject._id,
      createdBy: teacher1._id,
      roomCode: 'QG-CS99',
      durationMinutes: 20,
      questionConfig: { easy: 4, medium: 3, hard: 3 },
      passingScore: 5,
      maxTabSwitches: 3,
      maxViolations: 3,
      shuffleOptions: true,
      isOpen: false,
    },
    {
      title: 'Luyện tập Cơ sở Dữ liệu (Không giới hạn cảnh báo)',
      subject: csSubject._id,
      createdBy: teacher2._id,
      roomCode: 'QG-CS01',
      durationMinutes: 15,
      questionConfig: { easy: 3, medium: 3, hard: 3 },
      passingScore: 5,
      maxTabSwitches: 0,
      maxViolations: 0,
      shuffleOptions: true,
      isOpen: true,
    },
  ]);

  // Chọn cố định 10 câu CS101 cho phòng thi đã kết thúc QG-CS99 để thống kê Top 5 câu sai & phổ điểm
  const finishedExam = exams.find((e) => e.roomCode === 'QG-CS99');
  const csExamQuestions = [
    ...insertedCs.filter((q) => q.difficulty === 'easy').slice(0, 4),   // index 0..3
    ...insertedCs.filter((q) => q.difficulty === 'medium').slice(0, 3), // index 4..6
    ...insertedCs.filter((q) => q.difficulty === 'hard').slice(0, 3),   // index 7..9
  ];

  // Phân bố phổ điểm cho 8 sinh viên: 2 (<5), 2 (5-6.5), 2 (6.5-8), 2 (8-10)
  // Cố tình cho các câu khó (index 7, 8, 9) và index 5, 6 có tỷ lệ sai cao hơn để Top 5 rõ ràng
  const attemptSpecs = [
    {
      student: students[0], // 10.0 điểm
      wrongQuestionIndices: [],
      violationLogs: [],
      minutesAgo: 200,
    },
    {
      student: students[1], // 9.0 điểm
      wrongQuestionIndices: [9],
      violationLogs: [],
      minutesAgo: 190,
    },
    {
      student: students[2], // 7.0 điểm (hết giờ tự thu bài)
      wrongQuestionIndices: [7, 8, 9],
      violationLogs: [{ type: 'tab_switch', message: 'Sinh viên rời tab thi' }],
      autoSubmitted: true,
      autoSubmitReason: 'timeout',
      minutesAgo: 180,
    },
    {
      student: students[3], // 7.0 điểm (được cộng thêm 5 phút)
      wrongQuestionIndices: [5, 7, 9],
      violationLogs: [
        { type: 'disconnected', message: 'Mất kết nối tạm thời' },
        { type: 'time_extended', message: 'Giảng viên cộng thêm 5 phút' },
      ],
      extendedMinutes: 5,
      minutesAgo: 170,
    },
    {
      student: students[4], // 6.0 điểm
      wrongQuestionIndices: [4, 6, 8, 9],
      violationLogs: [
        { type: 'exit_fullscreen', message: 'Thoát chế độ toàn màn hình' },
        { type: 'teacher_warning', message: 'Vui lòng tập trung vào màn hình thi' },
      ],
      minutesAgo: 160,
    },
    {
      student: students[5], // 5.0 điểm
      wrongQuestionIndices: [3, 5, 6, 8, 9],
      violationLogs: [
        { type: 'tab_switch', message: 'Chuyển tab trình duyệt lần 1' },
        { type: 'window_blur', message: 'Mất tiêu điểm cửa sổ' },
      ],
      minutesAgo: 150,
    },
    {
      student: students[6], // 4.0 điểm (vượt ngưỡng vi phạm -> tự thu bài)
      wrongQuestionIndices: [1, 4, 5, 7, 8, 9],
      violationLogs: [
        { type: 'tab_switch', message: 'Chuyển tab trình duyệt lần 1' },
        { type: 'exit_fullscreen', message: 'Thoát toàn màn hình lần 2' },
        { type: 'tab_switch', message: 'Chuyển tab trình duyệt lần 3 (vượt ngưỡng)' },
      ],
      autoSubmitted: true,
      autoSubmitReason: 'max_violations',
      minutesAgo: 140,
    },
    {
      student: students[7], // 3.0 điểm (giảng viên buộc nộp)
      wrongQuestionIndices: [0, 2, 5, 6, 7, 8, 9],
      violationLogs: [
        { type: 'teacher_warning', message: 'Cảnh báo sử dụng tài liệu ngoài' },
        { type: 'tab_switch', message: 'Chuyển tab trình duyệt' },
        { type: 'force_submitted', message: 'Giảng viên buộc nộp bài' },
      ],
      autoSubmitted: true,
      autoSubmitReason: 'teacher_force_submit',
      minutesAgo: 130,
    },
  ];

  console.log('[Seed] Creating 8 finished demo attempts on QG-CS99...');
  const attemptDocs = attemptSpecs.map((spec) =>
    buildFinishedAttempt({
      exam: finishedExam,
      baseQuestions: csExamQuestions,
      ...spec,
    })
  );
  await ExamAttempt.insertMany(attemptDocs);

  const totalQuestions = insertedWeb.length + insertedCs.length + insertedNet.length;

  console.log('\n================ QUIZGUARD PHASE 2 SEED COMPLETED ================');
  console.log(`Admin    : ${admin.email} / Admin@123`);
  console.log(`Teacher1 : ${teacher1.email} / Teacher@123`);
  console.log(`Teacher2 : ${teacher2.email} / Teacher@123`);
  console.log(`Students : student1@quizguard.vn .. student8@quizguard.vn / Student@123`);
  console.log(`Subjects : 3 môn (WEB301, CS101, NET204)`);
  console.log(`Questions: ${totalQuestions} câu (18 câu/môn = 6 Dễ / 6 Trung bình / 6 Khó)`);
  console.log('Rooms    :');
  console.log('  - QG-2025 (WEB301, đang mở, maxViolations=3, shuffleOptions=true)');
  console.log('  - QG-NET1 (NET204, đang mở, maxViolations=3, shuffleOptions=true)');
  console.log('  - QG-CS01 (CS101, đang mở, teacher2, maxViolations=0)');
  console.log('  - QG-CS99 (CS101, đã tổng kết, có sẵn 8 bài thi demo cho biểu đồ & timeline)');
  console.log('==================================================================\n');

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch(async (err) => {
  console.error('[Seed] Failed:', err);
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  process.exit(1);
});
