const express = require("express");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all Zalo accounts (with pagination and filters)
router.get("/", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", status = "" } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (search) {
      whereClause += " AND (phone LIKE ? OR notes LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    if (status) {
      whereClause += " AND status = ?";
      params.push(status);
    }

    // Get total count
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM zalo_accounts ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // Get accounts with pagination
    const [accounts] = await pool.execute(
      `SELECT za.*, u.username as created_by_name 
       FROM zalo_accounts za 
       LEFT JOIN users u ON za.created_by = u.id 
       ${whereClause} 
       ORDER BY za.created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    res.json({
      accounts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get Zalo accounts error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// Get single Zalo account
router.get("/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    const [accounts] = await pool.execute(
      `SELECT za.*, u.username as created_by_name 
       FROM zalo_accounts za 
       LEFT JOIN users u ON za.created_by = u.id 
       WHERE za.id = ?`,
      [id]
    );

    if (accounts.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản Zalo" });
    }

    res.json(accounts[0]);
  } catch (error) {
    console.error("Get Zalo account error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// Create new Zalo account
router.post("/", auth, async (req, res) => {
  try {
    const { phone, password, friends_list_image, gpm_zip_file, notes } =
      req.body;

    // Validate required fields
    if (!phone || !password) {
      return res.status(400).json({
        message: "Số điện thoại và mật khẩu là bắt buộc",
      });
    }

    // Check if phone already exists
    const [existingAccounts] = await pool.execute(
      "SELECT id FROM zalo_accounts WHERE phone = ?",
      [phone]
    );

    if (existingAccounts.length > 0) {
      return res.status(400).json({
        message: "Số điện thoại đã tồn tại trong hệ thống",
      });
    }

    // Create new account
    const [result] = await pool.execute(
      `INSERT INTO zalo_accounts (
        phone, password, friends_list_image, gpm_zip_file, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        phone,
        password,
        friends_list_image || null,
        gpm_zip_file || null,
        notes || null,
        req.user.id,
      ]
    );

    // Get created account
    const [newAccount] = await pool.execute(
      `SELECT za.*, u.username as created_by_name 
       FROM zalo_accounts za 
       LEFT JOIN users u ON za.created_by = u.id 
       WHERE za.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      message: "Tạo tài khoản Zalo thành công",
      account: newAccount[0],
    });
  } catch (error) {
    console.error("Create Zalo account error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// Update Zalo account
router.put("/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { phone, password, friends_list_image, gpm_zip_file, status, notes } =
      req.body;

    // Check if account exists
    const [existingAccounts] = await pool.execute(
      "SELECT id FROM zalo_accounts WHERE id = ?",
      [id]
    );

    if (existingAccounts.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản Zalo" });
    }

    // Check if phone already exists (excluding current account)
    if (phone) {
      const [duplicateAccounts] = await pool.execute(
        "SELECT id FROM zalo_accounts WHERE phone = ? AND id != ?",
        [phone, id]
      );

      if (duplicateAccounts.length > 0) {
        return res.status(400).json({
          message: "Số điện thoại đã tồn tại trong hệ thống",
        });
      }
    }

    // Update account
    const updateFields = [];
    const updateValues = [];

    if (phone !== undefined) {
      updateFields.push("phone = ?");
      updateValues.push(phone);
    }

    if (password !== undefined) {
      updateFields.push("password = ?");
      updateValues.push(password);
    }

    if (friends_list_image !== undefined) {
      updateFields.push("friends_list_image = ?");
      updateValues.push(friends_list_image);
    }

    if (gpm_zip_file !== undefined) {
      updateFields.push("gpm_zip_file = ?");
      updateValues.push(gpm_zip_file);
    }

    if (status !== undefined) {
      updateFields.push("status = ?");
      updateValues.push(status);
    }

    if (notes !== undefined) {
      updateFields.push("notes = ?");
      updateValues.push(notes);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: "Không có dữ liệu để cập nhật" });
    }

    updateValues.push(id);

    await pool.execute(
      `UPDATE zalo_accounts SET ${updateFields.join(
        ", "
      )}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    // Get updated account
    const [updatedAccount] = await pool.execute(
      `SELECT za.*, u.username as created_by_name 
       FROM zalo_accounts za 
       LEFT JOIN users u ON za.created_by = u.id 
       WHERE za.id = ?`,
      [id]
    );

    res.json({
      message: "Cập nhật tài khoản Zalo thành công",
      account: updatedAccount[0],
    });
  } catch (error) {
    console.error("Update Zalo account error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// Delete Zalo account
router.delete("/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if account exists
    const [existingAccounts] = await pool.execute(
      "SELECT id FROM zalo_accounts WHERE id = ?",
      [id]
    );

    if (existingAccounts.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản Zalo" });
    }

    // Delete account
    await pool.execute("DELETE FROM zalo_accounts WHERE id = ?", [id]);

    res.json({ message: "Xóa tài khoản Zalo thành công" });
  } catch (error) {
    console.error("Delete Zalo account error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// Bulk operations
router.post("/bulk", auth, async (req, res) => {
  try {
    const { action, ids } = req.body;

    if (!action || !ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: "Dữ liệu không hợp lệ" });
    }

    let query = "";
    let message = "";

    switch (action) {
      case "activate":
        query = "UPDATE zalo_accounts SET status = 'active' WHERE id IN (?)";
        message = "Kích hoạt tài khoản thành công";
        break;
      case "deactivate":
        query = "UPDATE zalo_accounts SET status = 'inactive' WHERE id IN (?)";
        message = "Vô hiệu hóa tài khoản thành công";
        break;
      case "suspend":
        query = "UPDATE zalo_accounts SET status = 'suspended' WHERE id IN (?)";
        message = "Đình chỉ tài khoản thành công";
        break;
      case "delete":
        query = "DELETE FROM zalo_accounts WHERE id IN (?)";
        message = "Xóa tài khoản thành công";
        break;
      default:
        return res.status(400).json({ message: "Hành động không hợp lệ" });
    }

    await pool.execute(query, [ids]);

    res.json({ message });
  } catch (error) {
    console.error("Bulk operation error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// Get statistics
router.get("/stats/overview", auth, async (req, res) => {
  try {
    const [stats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_accounts,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_accounts,
        SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive_accounts,
        SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended_accounts,
        SUM(CASE WHEN friends_list_image IS NOT NULL THEN 1 ELSE 0 END) as accounts_with_friends_list,
        SUM(CASE WHEN gpm_zip_file IS NOT NULL THEN 1 ELSE 0 END) as accounts_with_gpm_file
      FROM zalo_accounts
    `);

    res.json(stats[0]);
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

module.exports = router;
