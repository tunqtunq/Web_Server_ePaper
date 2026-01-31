import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ============================================
// HELPERS
// ============================================
const error = (res, code, msg) => res.status(code).json({ message: msg });
const success = (res, data) => res.json({ success: true, ...data });

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err);
    error(res, 500, "Lỗi server");
  }
};

// ============================================
// CONTROLLERS
// ============================================
export const register = wrap(async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) return error(res, 400, "Thiếu username hoặc password");
  if (await User.findOne({ username })) return error(res, 400, "Tên đăng nhập đã tồn tại");

  const newUser = await User.create({
    username,
    passwordHash: await bcrypt.hash(password, 10),
  });

  success(res, { message: "Đăng ký thành công!", userId: newUser._id });
});

export const login = wrap(async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) return error(res, 400, "Thiếu username hoặc password");

  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return error(res, 400, "Sai tài khoản hoặc mật khẩu");
  }

  success(res, {
    message: "Đăng nhập thành công!",
    token: jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" }),
  });
});

export const getCurrentUser = wrap(async (req, res) => {
  const user = await User.findById(req.userId).select("-passwordHash");
  if (!user) return error(res, 404, "Không tìm thấy user");
  success(res, { userId: user._id, username: user.username });
});

export const logout = (req, res) => success(res, { message: "Đã đăng xuất" });