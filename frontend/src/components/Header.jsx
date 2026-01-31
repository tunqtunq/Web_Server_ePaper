import { useState, useEffect } from "react";
import LogoutButton from "./Auth/LogoutButton";
import api from "@/lib/axios";

export const Header = () => {
  const [username, setUsername] = useState("User");

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const { data } = await api.get("/auth/me");
        if (data.username) {
          setUsername(data.username);
        }
      } catch (error) {
        console.error("Không thể lấy thông tin user:", error);
      }
    };

    fetchUserInfo();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <LogoutButton />
      </div>

      <div className="space-y-2 text-center">
        <h1 className="text-4xl font-bold text-transparent bg-primary bg-clip-text">
          Quản lý sản phẩm 
        </h1>

        <p className="text-muted-foreground">
          Hello {username} 🎄
        </p>
      </div>
    </div>
  );
};