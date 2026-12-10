import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookCopy,
  BookOpen,
  Clock,
  History,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  PlusCircle,
  RotateCcw,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Logo } from '../components/ui/Logo';
import { Button } from '../components/ui/Button';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/student', label: 'Reading Room', icon: LayoutDashboard, end: true },
  { to: '/student/catalog', label: 'Book Catalog', icon: Library },
  { to: '/student/borrowings', label: 'My Borrowings', icon: BookOpen },
  { to: '/student/history', label: 'Borrowing History', icon: History },
  { to: '/student/profile', label: 'Profile', icon: UserCircle2 },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/books', label: 'Book Catalog', icon: BookCopy, end: true },
  { to: '/admin/books/new', label: 'Add Book', icon: PlusCircle },
  { to: '/admin/members', label: 'Members', icon: Users },
  { to: '/admin/transactions', label: 'Transactions', icon: Clock },
  { to: '/admin/returns', label: 'Returns', icon: RotateCcw },
];

export function AppLayout() {
  const { profile, role, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = role === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  const mobileQuickNav = navItems.slice(0, 4);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [mobileMenuOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      toast.info('Signed out', 'Your session has been closed.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(
        'Sign out failed',
        err instanceof Error ? err.message : 'Unable to close session.'
      );
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7EAF7] text-[#303242] lg:flex">
      {/* Desktop Dark Book-Spine Navigation Rail */}
      <aside className="dark-panel hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#9884B7]/25 lg:bg-[#282639] lg:px-5 lg:py-7 lg:text-[#FCF7FD] lg:sticky lg:top-0 lg:h-dvh">
        <div>
          <div className="flex items-center gap-3 border-b border-[#9884B7]/25 pb-5">
            <Logo variant="icon" size="sm" />
            <div>
              <p className="font-editorial text-2xl font-semibold leading-none text-[#FCF7FD]">
                LillyPhoria
              </p>
              <p className="mt-1 text-xs text-[#D8AFDC]">
                {role === 'admin' ? 'Librarian Desk' : 'Reading Room'}
              </p>
            </div>
          </div>

          <nav aria-label="Primary navigation" className="mt-6 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex min-h-11 items-center gap-3 px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? 'text-[#FCF7FD]'
                        : 'text-[#FCF7FD]/70 hover:bg-[#2A2923] hover:text-[#FCF7FD]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        <motion.span
                          layoutId="desktop-nav-bookmark"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-xs border-l-2 border-[#9884B7] bg-[#393650]"
                          aria-hidden="true"
                        />
                      ) : null}
                      <Icon
                        className={`relative z-10 h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#D8AFDC]' : 'text-[#B7A5D3]/80'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="relative z-10">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4 border-t border-[#9884B7]/25 pt-5">
          <div className="border-l-2 border-[#9884B7]/55 pl-3">
            <p className="truncate text-sm font-semibold text-[#FCF7FD]">
              {profile?.full_name ?? 'Member'}
            </p>
            <p className="truncate text-xs text-[#D8AFDC]">{profile?.email}</p>
            <p className="mt-1 text-xs text-[#E6C5E6]">
              {role === 'admin' ? 'Administrator' : 'Student Member'}
            </p>
          </div>

          <Button
            variant="dark"
            className="w-full justify-center rounded-sm border-[#9884B7]/45 bg-[#393650] text-[#FCF7FD] hover:bg-[#4A4566]"
            loading={signingOut}
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => {
              void handleSignOut();
            }}
          >
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="dark-panel sticky top-0 z-30 flex items-center justify-between border-b border-[#9884B7]/25 bg-[#282639] px-4 py-3 text-[#FCF7FD] lg:hidden">
          <div className="flex items-center gap-2.5">
            <Logo variant="icon" size="sm" />
            <div>
              <p className="font-editorial text-lg font-semibold leading-none text-[#FCF7FD]">
                LillyPhoria
              </p>
              <p className="mt-0.5 text-xs text-[#D8AFDC]">
                {role === 'admin' ? 'Admin Desk' : 'Reading Room'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-[#9884B7]/45 bg-[#393650] px-3.5 py-2 text-xs font-semibold text-[#FCF7FD] hover:bg-[#4A4566]"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div
              className="fixed inset-0 bg-[#282639]/75"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="dark-panel relative z-10 flex w-76 max-w-[85vw] flex-col justify-between bg-[#282639] p-5 text-[#FCF7FD] shadow-2xl">
              <div>
                <div className="flex items-center justify-between border-b border-[#9884B7]/25 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Logo variant="icon" size="sm" />
                    <span className="font-editorial text-xl font-semibold">
                      LillyPhoria
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="flex h-11 w-11 items-center justify-center rounded-sm text-[#FCF7FD] hover:bg-[#393650]"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <nav aria-label="Mobile drawer links" className="mt-5 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex min-h-11 items-center gap-3 border-l-2 px-3.5 py-2 text-sm font-medium transition-colors ${
                            isActive
                              ? 'border-[#9884B7] bg-[#393650] text-[#FCF7FD]'
                              : 'border-transparent text-[#FCF7FD]/75 hover:bg-[#393650]/60 hover:text-[#FCF7FD]'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#D8AFDC]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              <div className="space-y-3 border-t border-[#9884B7]/25 pt-4">
                <div className="border-l-2 border-[#9884B7]/50 pl-3">
                  <p className="truncate text-sm font-semibold text-[#FCF7FD]">
                    {profile?.full_name}
                  </p>
                  <p className="truncate text-xs text-[#D8AFDC]">{profile?.email}</p>
                </div>
                <Button
                  variant="dark"
                  className="w-full justify-center rounded-sm border-[#9884B7]/45 bg-[#393650] text-[#FCF7FD] hover:bg-[#4A4566]"
                  loading={signingOut}
                  icon={<LogOut className="h-4 w-4" />}
                  onClick={() => {
                    void handleSignOut();
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Main Workspace Content with Smooth Route Page Transitions */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-10 lg:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
              }}
              exit={{
                opacity: 0,
                transition: { duration: 0.12 },
              }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Quick navigation"
          className="dark-panel fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#9884B7]/25 bg-[#282639] px-1 py-1 text-[#FCF7FD] lg:hidden"
        >
          {mobileQuickNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xs px-1 py-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#393650] text-[#D8AFDC]'
                      : 'text-[#FCF7FD]/75 hover:text-[#FCF7FD]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">{item.label.split(' ').pop()}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
