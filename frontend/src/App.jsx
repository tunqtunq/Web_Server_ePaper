import { Toaster } from "sonner";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import { isAuthenticated } from "./lib/auth";

function App() {
  return (
    <>
      <Toaster richColors />

      <BrowserRouter>
        <Routes>
          {/* Route Login - Nếu đã đăng nhập thì redirect về trang chủ */}
          <Route
            path="/login"
            element={
              isAuthenticated() ? <Navigate to="/" replace /> : <LoginPage />
            }
          />

          {/* Route Register - Nếu đã đăng nhập thì redirect về trang chủ */}
          <Route
            path="/register"
            element={
              isAuthenticated() ? <Navigate to="/" replace /> : <RegisterPage />
            }
          />

          {/* Route HomePage - Bảo vệ bằng ProtectedRoute */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />

          {/* Route Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;