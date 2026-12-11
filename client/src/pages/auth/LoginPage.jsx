import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Shield, Radio, BarChart3, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRouteForRole } from '../../components/common/ProtectedRoute';
import QuizGuardLogo from '../../components/common/QuizGuardLogo';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@quizguard.vn', pass: 'Admin@123' },
  { label: 'Giảng viên', email: 'teacher@quizguard.vn', pass: 'Teacher@123' },
  { label: 'Sinh viên', email: 'student1@quizguard.vn', pass: 'Student@123' },
];

export default function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const loggedInUser = await login({ email, password });
      navigate(getDefaultRouteForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-qg-canvas">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white p-12 flex-col justify-between">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 -right-20 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <QuizGuardLogo size="lg" variant="dark" showTagline />
        </div>

        <div className="relative z-10 space-y-6 my-auto py-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-cyan-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Nền tảng Khảo thí Thế hệ mới
          </span>
          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-white">
            Thi trực tuyến an toàn,{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-indigo-200 to-violet-300 bg-clip-text text-transparent">
              giám sát thời gian thực
            </span>
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md">
            Phát đề ngẫu nhiên trộn đáp án, tự động lưu nháp mỗi thao tác, chống gian lận đa tầng
            và tương tác hai chiều tức thì giữa giảng viên và thí sinh.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: Radio,
                title: 'Giám sát phòng thi hai chiều',
                desc: 'Theo dõi Online/Offline, gửi cảnh báo, cộng giờ và thu bài tức thì.',
              },
              {
                icon: Shield,
                title: 'Bảo mật đề & chống gian lận',
                desc: 'Fullscreen API, khóa sao chép, lưu Violation Timeline chi tiết.',
              },
              {
                icon: BarChart3,
                title: 'Phân tích phổ điểm & câu hỏi khó',
                desc: 'Thống kê Top 5 câu sai nhiều nhất và xuất bảng điểm CSV chuẩn Excel.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/30 border border-white/10 flex items-center justify-center text-cyan-300 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{feat.title}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © {new Date().getFullYear()} QuizGuard · Smart Exam Proctoring Platform
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex justify-center">
            <QuizGuardLogo size="md" showTagline />
          </div>

          <div className="card-qg p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold text-slate-900">Đăng nhập</h2>
              <p className="text-sm text-slate-500 mt-1">
                Truy cập không gian quản trị, giảng dạy hoặc làm bài thi
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@quizguard.vn"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl btn-qg-primary text-sm"
              >
                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>

            {/* Quick-fill Demo Pills */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-400 mb-2.5 text-center">
                Điền nhanh tài khoản mẫu để trải nghiệm
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.label}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                      setError('');
                    }}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 text-xs font-semibold text-slate-600 transition-colors"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-slate-600">
              Chưa có tài khoản?{' '}
              <Link to="/register" className="font-semibold text-indigo-600 hover:text-violet-600">
                Đăng ký ngay
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
