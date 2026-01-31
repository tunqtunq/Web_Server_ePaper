import { useNavigate } from "react-router";
import { Button } from "../ui/button";
import { LogOut } from "lucide-react";
import { removeToken } from "@/lib/auth";
import { toast } from "sonner";

const LogoutButton = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    removeToken();
    toast.success("Đã đăng xuất! 👋");
    navigate("/login");
  };

  return (
    <Button
      onClick={handleLogout}
      variant="outline"
      size="sm"
      className="gap-2 hover:bg-destructive/10 hover:text-destructive"
    >
      <LogOut className="size-4" />
      Đăng xuất
    </Button>
  );
};

export default LogoutButton;