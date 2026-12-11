import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  BookOpen,
  FileQuestion,
  MonitorPlay,
  DoorOpen,
  History,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import QuizGuardLogo from './QuizGuardLogo';
import Badge from './Badge';
import { getDefaultRouteForRole } from './ProtectedRoute';

const ROLE_META = {
  admin: { label: 'Quản trị viên', color: 'rose' },
  teacher: { label: 'Giảng viên', color: 'violet' },
  student: { label: 'Sinh viên', color: 'cyan' },
};

function getNavItems(role) {
  if (role === 'admin') {
    return [
      { to: '/admin/users', label: 'Tài khoản', icon: Users },
      { to: '/admin/subjects', label: 'Môn học', icon: BookOpen },
      { to: '/teacher/questions', label: 'Ngân hàng câu hỏi', icon: FileQuestion },
      { to: '/teacher/exams', label: 'Phòng thi', icon: MonitorPlay },
    ];
  }
  if (role === 'teacher') {
    return [
      { to: '/teacher/exams', label: 'Phòng thi & Giám sát', icon: MonitorPlay },
      { to: '/teacher/questions', label: 'Ngân hàng câu hỏi', icon: FileQuestion },
    ];
  }
  return [
    { to: '/student/join', label: 'Vào phòng thi', icon: DoorOpen },
    { to: '/student/history', label: 'Lịch sử thi', icon: History },
  ];
}

function getInitials(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'QG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isExamTakingMode = /^\/student\/attempts\/[^/]+\/take/.test(location.pathname);
  const navItems = getNavItems(user?.role);
  const roleMeta = ROLE_META[user?.role] || { label: user?.role, color: 'indigo' };
  const homeRoute = getDefaultRouteForRole(user?.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-qg-canvas">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            {isExamTakingMode ? (
              <div className="flex items-center gap-3">
                <QuizGuardLogo size="sm" showTagline />
                <Badge color="indigo">Chế độ làm bài</Badge>
              </div>
            ) : (
              <Link to={homeRoute} className="hover:opacity-90 transition-opacity">
                <QuizGuardLogo size="sm" showTagline />
              </Link>
            )}

            {!isExamTakingMode && (
              <nav className="hidden md:flex items-center gap-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                {getInitials(user?.fullName)}
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-800 leading-tight">
                    {user?.fullName}
                  </p>
                  <Badge color={roleMeta.color}>{roleMeta.label}</Badge>
                </div>
                <p className="text-[11px] text-slate-500">{user?.email}</p>
              </div>
            </div>

            {!isExamTakingMode && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            )}
          </div>

          {!isExamTakingMode && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>

        {!isExamTakingMode && mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-3 space-y-2">
            <div className="pb-2 border-b border-slate-100 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center">
                {getInitials(user?.fullName)}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{user?.fullName}</p>
                <p className="text-xs text-slate-500">
                  {user?.email} · {roleMeta.label}
                </p>
              </div>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      {!isExamTakingMode && (
        <footer className="border-t border-slate-200/70 bg-white/50 py-3.5 text-center text-xs text-slate-400">
          QuizGuard · Hệ thống thi trắc nghiệm trực tuyến &amp; giám sát phòng thi hai chiều
        </footer>
      )}
    </div>
  );
}
