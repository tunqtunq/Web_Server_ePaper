import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { LogIn, Loader2 } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";
import { setToken } from "@/lib/auth";

const LoginForm = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      toast.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await api.post("/auth/login", { username, password });
      if (data.success) {
        setToken(data.token);
        toast.success("Đăng nhập thành công! 🎉");
        setTimeout(() => navigate("/"), 500);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Đăng nhập thất bại");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => e.key === "Enter" && handleLogin();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-pink-50 p-4">
      <Card className="w-full max-w-md p-8 shadow-2xl border-0 bg-white/80 backdrop-blur">
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-transparent bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text">
              Đăng nhập
            </h1>
            <p className="text-muted-foreground">Chào mừng bạn quay trở lại! 👋</p>
          </div>

          <div className="space-y-4">
            <Input
              type="text"
              placeholder="Tên đăng nhập"
              className="h-12 bg-slate-50"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />
            
            <Input
              type="password"
              placeholder="Mật khẩu"
              className="h-12 bg-slate-50"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />

            <Button
              onClick={handleLogin}
              variant="gradient"
              className="w-full h-12"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  Đang đăng nhập...
                </>
              ) : (
                <>
                  <LogIn className="size-5" />
                  Đăng nhập
                </>
              )}
            </Button>
          </div>

          <div className="text-center text-sm">
            <span className="text-muted-foreground">Chưa có tài khoản? </span>
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LoginForm;