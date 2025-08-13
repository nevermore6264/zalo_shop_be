const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");

const router = express.Router();

// Input validation middleware
const validateRegisterInput = (req, res, next) => {
  const { username, email, password, full_name } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({
      message: "Username, email và password là bắt buộc",
    });
  }

  if (username.length < 3) {
    return res.status(400).json({
      message: "Username phải có ít nhất 3 ký tự",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: "Password phải có ít nhất 6 ký tự",
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      message: "Email không hợp lệ",
    });
  }

  next();
};

const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email và password là bắt buộc",
    });
  }

  next();
};

// Register
router.post("/register", validateRegisterInput, async (req, res) => {
  try {
    const { username, email, password, full_name, phone } = req.body;

    // Check if user already exists
    const [existingUsers] = await pool.execute(
      "SELECT * FROM users WHERE email = ? OR username = ?",
      [email, username]
    );

    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0];
      if (existingUser.email === email) {
        return res.status(400).json({
          message: "Email đã được sử dụng",
        });
      }
      if (existingUser.username === username) {
        return res.status(400).json({
          message: "Username đã được sử dụng",
        });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user with additional fields
    const [result] = await pool.execute(
      "INSERT INTO users (username, email, password, full_name, phone, role, status) VALUES (?, ?, ?, ?, ?, 'user', 'active')",
      [username, email, hashedPassword, full_name || null, phone || null]
    );

    // Get the created user
    const [newUser] = await pool.execute(
      "SELECT id, username, email, full_name, phone, role, status, created_at FROM users WHERE id = ?",
      [result.insertId]
    );

    // Generate token
    const token = jwt.sign(
      {
        id: result.insertId,
        username,
        email,
        role: "user",
      },
      process.env.JWT_SECRET || "zalo_shop_secret_key",
      { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
    );

    // Update last login
    await pool.execute(
      "UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json({
      message: "Đăng ký thành công",
      token,
      user: newUser[0],
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Login
router.post("/login", validateLoginInput, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const [users] = await pool.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    if (users.length === 0) {
      return res.status(400).json({
        message: "Email hoặc password không đúng",
      });
    }

    const user = users[0];

    // Check if user is active
    if (user.status !== "active") {
      return res.status(400).json({
        message: "Tài khoản đã bị khóa hoặc không hoạt động",
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Email hoặc password không đúng",
      });
    }

    // Generate token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET ||
        "zalo_shop_super_secret_key_2024_very_secure_and_long_enough_for_production",
      { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
    );

    // Update last login
    await pool.execute(
      "UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?",
      [user.id]
    );

    // Log user activity
    await pool.execute(
      "INSERT INTO user_activity_logs (user_id, action, ip_address, user_agent) VALUES (?, ?, ?, ?)",
      [user.id, "login", req.ip, req.get("User-Agent")]
    );

    res.json({
      message: "Đăng nhập thành công",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        balance: user.balance,
        total_spent: user.total_spent,
        total_orders: user.total_orders,
        last_login: user.last_login,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Get current user
router.get("/me", auth, async (req, res) => {
  try {
    const [users] = await pool.execute(
      `SELECT id, username, email, full_name, phone, role, status, 
       balance, total_spent, total_orders, last_login, created_at 
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy người dùng",
      });
    }

    res.json(users[0]);
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Logout (optional - for activity logging)
router.post("/logout", auth, async (req, res) => {
  try {
    // Log user activity
    await pool.execute(
      "INSERT INTO user_activity_logs (user_id, action, ip_address, user_agent) VALUES (?, ?, ?, ?)",
      [req.user.id, "logout", req.ip, req.get("User-Agent")]
    );

    res.json({
      message: "Đăng xuất thành công",
    });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Change password
router.put("/change-password", auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Mật khẩu hiện tại và mật khẩu mới là bắt buộc",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    // Get current user
    const [users] = await pool.execute(
      "SELECT password FROM users WHERE id = ?",
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy người dùng",
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, users[0].password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Mật khẩu hiện tại không đúng",
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    await pool.execute("UPDATE users SET password = ? WHERE id = ?", [
      hashedPassword,
      req.user.id,
    ]);

    // Log activity
    await pool.execute(
      "INSERT INTO user_activity_logs (user_id, action, ip_address, user_agent) VALUES (?, ?, ?, ?)",
      [req.user.id, "change_password", req.ip, req.get("User-Agent")]
    );

    res.json({
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Update profile
router.put("/profile", auth, async (req, res) => {
  try {
    const { full_name, phone } = req.body;

    // Update user profile
    await pool.execute(
      "UPDATE users SET full_name = ?, phone = ? WHERE id = ?",
      [full_name || null, phone || null, req.user.id]
    );

    // Get updated user
    const [users] = await pool.execute(
      `SELECT id, username, email, full_name, phone, role, status, 
       balance, total_spent, total_orders, last_login, created_at 
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    // Log activity
    await pool.execute(
      "INSERT INTO user_activity_logs (user_id, action, ip_address, user_agent) VALUES (?, ?, ?, ?)",
      [req.user.id, "update_profile", req.ip, req.get("User-Agent")]
    );

    res.json({
      message: "Cập nhật thông tin thành công",
      user: users[0],
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Verify token
router.get("/verify", auth, async (req, res) => {
  try {
    // Get user info
    const [users] = await pool.execute(
      `SELECT id, username, email, full_name, phone, role, status, 
       balance, total_spent, total_orders, last_login, created_at 
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy người dùng",
      });
    }

    res.json({
      message: "Token hợp lệ",
      user: users[0],
    });
  } catch (error) {
    console.error("Verify token error:", error);
    res.status(500).json({
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

module.exports = router;
