import express from "express";
import { register, login, logout, getCurrentUser } from "../controllers/authController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

// Route lấy thông tin user hiện tại (cần token)
router.get("/me", authenticateToken, getCurrentUser);

export default router;