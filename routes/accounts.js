const express = require("express");
const router = express.Router();
const mysql = require("mysql2/promise");
const auth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "zalo_shop",
  charset: "utf8mb4",
};

// Get all available Zalo accounts
router.get("/available", async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      'SELECT * FROM zalo_accounts WHERE status = "available" AND available_count > 0 ORDER BY is_hot DESC, created_at DESC'
    );

    await connection.end();

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching Zalo accounts:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get Zalo account by ID
router.get("/:id", async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      'SELECT * FROM zalo_accounts WHERE id = ? AND status = "available"',
      [req.params.id]
    );

    await connection.end();

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Account not found",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("Error fetching Zalo account:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Purchase Zalo account (requires authentication)
router.post("/purchase", auth, async (req, res) => {
  try {
    const { account_id } = req.body;
    const user_id = req.user.id;

    if (!account_id) {
      return res.status(400).json({
        success: false,
        message: "Account ID is required",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    // Get account details
    const [accounts] = await connection.execute(
      'SELECT * FROM zalo_accounts WHERE id = ? AND status = "available" AND available_count > 0',
      [account_id]
    );

    if (accounts.length === 0) {
      await connection.end();
      return res.status(404).json({
        success: false,
        message: "Account not available",
      });
    }

    const account = accounts[0];

    // Check user balance
    const [users] = await connection.execute(
      "SELECT balance FROM users WHERE id = ?",
      [user_id]
    );

    if (users.length === 0) {
      await connection.end();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (users[0].balance < account.price) {
      await connection.end();
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    // Create purchase and update account availability
    await connection.beginTransaction();

    const [purchaseResult] = await connection.execute(
      "INSERT INTO account_purchases (user_id, account_id, price) VALUES (?, ?, ?)",
      [user_id, account_id, account.price]
    );

    // Update user balance and total spent
    await connection.execute(
      "UPDATE users SET balance = balance - ?, total_spent = total_spent + ?, total_orders = total_orders + 1 WHERE id = ?",
      [account.price, account.price, user_id]
    );

    // Update account availability
    const newAvailableCount = account.available_count - 1;
    const newStatus = newAvailableCount === 0 ? "out_of_stock" : "available";

    await connection.execute(
      "UPDATE zalo_accounts SET available_count = ?, status = ?, sold_at = NOW() WHERE id = ?",
      [newAvailableCount, newStatus, account_id]
    );

    await connection.commit();
    await connection.end();

    res.json({
      success: true,
      message: "Account purchased successfully",
      data: {
        purchase_id: purchaseResult.insertId,
        credentials: {
          username: account.username,
          password: account.password,
          phone: account.phone,
          email: account.email,
        },
      },
    });
  } catch (error) {
    console.error("Error purchasing Zalo account:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get user's purchased accounts
router.get("/user-purchases", auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const connection = await mysql.createConnection(dbConfig);

    // Get total count
    const [countResult] = await connection.execute(
      "SELECT COUNT(*) as total FROM account_purchases WHERE user_id = ?",
      [user_id]
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get purchases
    const [purchases] = await connection.execute(
      `SELECT ap.*, za.title, za.description 
       FROM account_purchases ap 
       LEFT JOIN zalo_accounts za ON ap.account_id = za.id 
       WHERE ap.user_id = ? 
       ORDER BY ap.created_at DESC 
       LIMIT ? OFFSET ?`,
      [user_id, limit, offset]
    );

    await connection.end();

    res.json({
      success: true,
      data: purchases,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching user purchases:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Get all Zalo accounts
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status || "";
    const offset = (page - 1) * limit;

    const connection = await mysql.createConnection(dbConfig);

    let whereClause = "";
    let params = [];

    if (status) {
      whereClause = "WHERE status = ?";
      params.push(status);
    }

    // Get total count
    const [countResult] = await connection.execute(
      `SELECT COUNT(*) as total FROM zalo_accounts ${whereClause}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get accounts
    const [accounts] = await connection.execute(
      `SELECT * FROM zalo_accounts ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    await connection.end();

    res.json({
      success: true,
      data: accounts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching all Zalo accounts:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Create Zalo account
router.post("/admin/create", adminAuth, async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      username,
      password,
      phone,
      email,
      features,
      available_count,
      is_hot,
    } = req.body;

    if (!title || !price || !username || !password) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "INSERT INTO zalo_accounts (title, description, price, username, password, phone, email, features, available_count, is_hot) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        title,
        description || null,
        price,
        username,
        password,
        phone || null,
        email || null,
        features || null,
        available_count || 1,
        is_hot || false,
      ]
    );

    await connection.end();

    res.json({
      success: true,
      message: "Account created successfully",
      data: {
        id: result.insertId,
        title,
        description,
        price,
        username,
        phone,
        email,
        features,
        available_count: available_count || 1,
        is_hot: is_hot || false,
      },
    });
  } catch (error) {
    console.error("Error creating Zalo account:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Update Zalo account
router.put("/admin/:id", adminAuth, async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      username,
      password,
      phone,
      email,
      features,
      available_count,
      is_hot,
      status,
    } = req.body;
    const account_id = req.params.id;

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "UPDATE zalo_accounts SET title = ?, description = ?, price = ?, username = ?, password = ?, phone = ?, email = ?, features = ?, available_count = ?, is_hot = ?, status = ?, updated_at = NOW() WHERE id = ?",
      [
        title,
        description || null,
        price,
        username,
        password,
        phone || null,
        email || null,
        features || null,
        available_count,
        is_hot || false,
        status,
        account_id,
      ]
    );

    await connection.end();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Account not found",
      });
    }

    res.json({
      success: true,
      message: "Account updated successfully",
    });
  } catch (error) {
    console.error("Error updating Zalo account:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Delete Zalo account
router.delete("/admin/:id", adminAuth, async (req, res) => {
  try {
    const account_id = req.params.id;

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "DELETE FROM zalo_accounts WHERE id = ?",
      [account_id]
    );

    await connection.end();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Account not found",
      });
    }

    res.json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting Zalo account:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Get account statistics
router.get("/admin/stats", adminAuth, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [totalAccounts] = await connection.execute(
      "SELECT COUNT(*) as total FROM zalo_accounts"
    );
    const [availableAccounts] = await connection.execute(
      'SELECT COUNT(*) as total FROM zalo_accounts WHERE status = "available"'
    );
    const [soldAccounts] = await connection.execute(
      'SELECT COUNT(*) as total FROM zalo_accounts WHERE status = "sold"'
    );
    const [totalRevenue] = await connection.execute(
      'SELECT SUM(price) as total FROM account_purchases WHERE status = "completed"'
    );

    await connection.end();

    res.json({
      success: true,
      data: {
        totalAccounts: totalAccounts[0].total,
        availableAccounts: availableAccounts[0].total,
        soldAccounts: soldAccounts[0].total,
        totalRevenue: totalRevenue[0].total || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching account statistics:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

module.exports = router;
