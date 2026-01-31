import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { UserPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

const RegisterForm = () => {
  const [form, setForm] = useState({ username: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const processingRef = useRef(false);
  const navigate = useNavigate();

  const updateForm = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleRegister = async () => {
    const { username, password, confirmPassword } = form;
    
    if (!username.trim() || !password.trim() || !confirmPassword.trim()) 
      return toast.error("Nhập đầy đủ thông tin");
    if (username.length < 3) return toast.error("Tên đăng nhập >= 3 ký tự");
    if (password.length < 6) return toast.error("Mật khẩu >= 6 ký tự");
    if (password !== confirmPassword) return toast.error("Mật khẩu không khớp");
    if (processingRef.current) return;

    processingRef.current = true;
    setLoading(true);

    try {
      const { data } = await api.post("/auth/register", { username, password });
      if (data.success) {
        toast.success("Đăng ký thành công!");
        setTimeout(() => navigate("/login"), 1500);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Đăng ký thất bại");
    } finally {
      processingRef.current = false;
      setLoading(false);
    }
  };

  const inputs = [
    { type: "text", placeholder: "Tên đăng nhập (>= 3 ký tự)", key: "username" },
    { type: "password", placeholder: "Mật khẩu (>= 6 ký tự)", key: "password" },
    { type: "password", placeholder: "Xác nhận mật khẩu", key: "confirmPassword" }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4">
      <Card className="w-full max-w-md p-8 shadow-2xl border-0 bg-white/80 backdrop-blur">
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-transparent bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text">
              Đăng ký
            </h1>
            <p className="text-muted-foreground">Tạo tài khoản mới để bắt đầu! 🚀</p>
          </div>

          <div className="space-y-4">
            {inputs.map(({ type, placeholder, key }) => (
              <Input
                key={key}
                type={type}
                placeholder={placeholder}
                className="h-12 bg-slate-50"
                value={form[key]}
                onChange={updateForm(key)}
                onKeyPress={(e) => e.key === "Enter" && !loading && handleRegister()}
                disabled={loading}
              />
            ))}

            <Button onClick={handleRegister} variant="gradient" className="w-full h-12" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  Đang đăng ký...
                </>
              ) : (
                <>
                  <UserPlus className="size-5" />
                  Đăng ký
                </>
              )}
            </Button>
          </div>

          <div className="text-center text-sm">
            <span className="text-muted-foreground">Đã có tài khoản? </span>
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default RegisterForm;