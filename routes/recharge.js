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

// Get bank information
router.get("/bank-info", async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      'SELECT * FROM bank_accounts WHERE status = "active" AND is_default = TRUE LIMIT 1'
    );

    await connection.end();

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No bank information available",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("Error fetching bank info:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Create recharge request (requires authentication)
router.post("/request", auth, async (req, res) => {
  try {
    const { amount, notes } = req.body;
    const user_id = req.user.id;

    if (!amount || amount < 10000) {
      return res.status(400).json({
        success: false,
        message: "Amount must be at least 10,000 VND",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "INSERT INTO recharge_requests (user_id, amount, notes) VALUES (?, ?, ?)",
      [user_id, amount, notes || null]
    );

    await connection.end();

    res.json({
      success: true,
      message: "Recharge request created successfully",
      data: {
        id: result.insertId,
        user_id,
        amount,
        notes,
        status: "pending",
        created_at: new Date(),
      },
    });
  } catch (error) {
    console.error("Error creating recharge request:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get user's recharge history
router.get("/user-history", auth, async (req, res) => {
  try {
    const user_id = req.user.id;

    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      "SELECT * FROM recharge_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT 10",
      [user_id]
    );

    await connection.end();

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching recharge history:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get recharge request by ID (user can only see their own)
router.get("/:id", auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const request_id = req.params.id;

    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      "SELECT * FROM recharge_requests WHERE id = ? AND user_id = ?",
      [request_id, user_id]
    );

    await connection.end();

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("Error fetching recharge request:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Get all recharge requests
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
      whereClause = "WHERE rr.status = ?";
      params.push(status);
    }

    // Get total count
    const [countResult] = await connection.execute(
      `SELECT COUNT(*) as total FROM recharge_requests rr 
       LEFT JOIN users u ON rr.user_id = u.id ${whereClause}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get requests
    const [requests] = await connection.execute(
      `SELECT rr.*, u.username, u.email 
       FROM recharge_requests rr 
       LEFT JOIN users u ON rr.user_id = u.id 
       ${whereClause} 
       ORDER BY rr.created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    await connection.end();

    res.json({
      success: true,
      data: requests,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching all recharge requests:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Approve recharge request
router.put("/admin/:id/approve", adminAuth, async (req, res) => {
  try {
    const { admin_notes } = req.body;
    const request_id = req.params.id;
    const admin_id = req.user.id;

    const connection = await mysql.createConnection(dbConfig);

    // Get request details
    const [requests] = await connection.execute(
      'SELECT * FROM recharge_requests WHERE id = ? AND status = "pending"',
      [request_id]
    );

    if (requests.length === 0) {
      await connection.end();
      return res.status(404).json({
        success: false,
        message: "Request not found or already processed",
      });
    }

    const request = requests[0];

    // Update request status and user balance
    await connection.beginTransaction();

    await connection.execute(
      'UPDATE recharge_requests SET status = "approved", admin_notes = ?, approved_at = NOW(), approved_by = ? WHERE id = ?',
      [admin_notes || null, admin_id, request_id]
    );

    await connection.execute(
      "UPDATE users SET balance = balance + ? WHERE id = ?",
      [request.amount, request.user_id]
    );

    await connection.commit();
    await connection.end();

    res.json({
      success: true,
      message: "Recharge request approved successfully",
    });
  } catch (error) {
    console.error("Error approving recharge request:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Reject recharge request
router.put("/admin/:id/reject", adminAuth, async (req, res) => {
  try {
    const { admin_notes } = req.body;
    const request_id = req.params.id;
    const admin_id = req.user.id;

    if (!admin_notes) {
      return res.status(400).json({
        success: false,
        message: "Admin notes are required for rejection",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      'UPDATE recharge_requests SET status = "rejected", admin_notes = ?, rejected_at = NOW(), rejected_by = ? WHERE id = ? AND status = "pending"',
      [admin_notes, admin_id, request_id]
    );

    await connection.end();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Request not found or already processed",
      });
    }

    res.json({
      success: true,
      message: "Recharge request rejected successfully",
    });
  } catch (error) {
    console.error("Error rejecting recharge request:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Get recharge statistics
router.get("/admin/stats", adminAuth, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [pendingRequests] = await connection.execute(
      'SELECT COUNT(*) as total FROM recharge_requests WHERE status = "pending"'
    );
    const [totalApproved] = await connection.execute(
      'SELECT SUM(amount) as total FROM recharge_requests WHERE status = "approved"'
    );
    const [totalRejected] = await connection.execute(
      'SELECT SUM(amount) as total FROM recharge_requests WHERE status = "rejected"'
    );
    const [todayRequests] = await connection.execute(
      "SELECT COUNT(*) as total FROM recharge_requests WHERE DATE(created_at) = CURDATE()"
    );

    await connection.end();

    res.json({
      success: true,
      data: {
        pendingRequests: pendingRequests[0].total,
        totalApproved: totalApproved[0].total || 0,
        totalRejected: totalRejected[0].total || 0,
        todayRequests: todayRequests[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching recharge statistics:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

module.exports = router;
