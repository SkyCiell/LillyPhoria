import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { BookOpeningSplash } from './components/ui/BookOpeningSplash';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleHomeRedirect,
} from './components/routing/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { BookPreviewPage } from './pages/public/BookPreviewPage';
import { ChapterReaderPage } from './pages/public/ChapterReaderPage';
import { LandingPage } from './pages/public/LandingPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { BookCatalogPage } from './pages/student/BookCatalogPage';
import { BookDetailsPage } from './pages/student/BookDetailsPage';
import { MyBorrowingsPage } from './pages/student/MyBorrowingsPage';
import { BorrowingHistoryPage } from './pages/student/BorrowingHistoryPage';
import { ProfilePage } from './pages/student/ProfilePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { BookManagementPage } from './pages/admin/BookManagementPage';
import { BookFormPage } from './pages/admin/BookFormPage';
import { ChapterManagementPage } from './pages/admin/ChapterManagementPage';
import { MemberManagementPage } from './pages/admin/MemberManagementPage';
import { TransactionManagementPage } from './pages/admin/TransactionManagementPage';
import { ReturnManagementPage } from './pages/admin/ReturnManagementPage';

function AppContent() {
  const { loading: authLoading } = useAuth();
  const [fontsReady, setFontsReady] = useState(
    () => typeof document === 'undefined' || !document.fonts?.ready
  );
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts?.ready) {
      setFontsReady(true);
      return;
    }
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) setFontsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const appReady = !authLoading && fontsReady;

  return (
    <>
      {!splashDone ? (
        <BookOpeningSplash
          ready={appReady}
          onComplete={() => setSplashDone(true)}
        />
      ) : null}
      <Routes>
        {/* Public Immersive Literary Landing Page */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/home" element={<RoleHomeRedirect />} />

        {/* Public Authentication Pages */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />

        {/* Public Preview Reader (no authentication or borrowing required) */}
        <Route path="/books/:id/preview" element={<BookPreviewPage />} />
        <Route
          path="/books/:id/chapters/:chapterNumber"
          element={<ChapterReaderPage />}
        />

        {/* Student Protected Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRole="student">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboardPage />} />
          <Route path="catalog" element={<BookCatalogPage />} />
          <Route path="books/:id" element={<BookDetailsPage />} />
          <Route path="borrowings" element={<MyBorrowingsPage />} />
          <Route path="history" element={<BorrowingHistoryPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Admin Protected Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="books" element={<BookManagementPage />} />
          <Route path="books/new" element={<BookFormPage />} />
          <Route path="books/:id/edit" element={<BookFormPage />} />
          <Route path="books/:id/chapters" element={<ChapterManagementPage />} />
          <Route path="members" element={<MemberManagementPage />} />
          <Route path="transactions" element={<TransactionManagementPage />} />
          <Route path="returns" element={<ReturnManagementPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
