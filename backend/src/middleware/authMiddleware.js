
import jwt from "jsonwebtoken";

export const authenticateToken = (req, res, next) => {
  try {
    // Lấy token từ header
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1]; // Format: "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({ message: "Không có token, truy cập bị từ chối" });
    }

    // Verify token
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ message: "Token không hợp lệ hoặc đã hết hạn" });
      }
      
      req.userId = decoded.userId; // Lưu userId vào request
      next();
    });
  } catch (error) {
    console.error("Lỗi xác thực:", error);
    res.status(500).json({ message: "Lỗi server" });
  }
};