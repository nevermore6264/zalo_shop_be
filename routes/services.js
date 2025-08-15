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

// Get all active Zalo services
router.get("/zalo", async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      'SELECT * FROM zalo_services WHERE status = "active" ORDER BY created_at DESC'
    );

    await connection.end();

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching Zalo services:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get Zalo service by ID
router.get("/zalo/:id", async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(
      'SELECT * FROM zalo_services WHERE id = ? AND status = "active"',
      [req.params.id]
    );

    await connection.end();

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("Error fetching Zalo service:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Create Zalo service order (requires authentication)
router.post("/zalo/order", auth, async (req, res) => {
  try {
    const { service_id, quantity, zalo_link, notes } = req.body;
    const user_id = req.user.id;

    if (!service_id || !quantity || !zalo_link) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    // Get service details
    const [services] = await connection.execute(
      'SELECT * FROM zalo_services WHERE id = ? AND status = "active"',
      [service_id]
    );

    if (services.length === 0) {
      await connection.end();
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = services[0];
    const total_amount = service.price * quantity;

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

    if (users[0].balance < total_amount) {
      await connection.end();
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    // Create order and update balance
    await connection.beginTransaction();

    const [orderResult] = await connection.execute(
      "INSERT INTO zalo_orders (user_id, service_id, quantity, zalo_link, notes, total_amount) VALUES (?, ?, ?, ?, ?, ?)",
      [user_id, service_id, quantity, zalo_link, notes || null, total_amount]
    );

    await connection.execute(
      "UPDATE users SET balance = balance - ?, total_spent = total_spent + ?, total_orders = total_orders + 1 WHERE id = ?",
      [total_amount, total_amount, user_id]
    );

    await connection.commit();
    await connection.end();

    res.json({
      success: true,
      message: "Order created successfully",
      data: {
        id: orderResult.insertId,
        user_id,
        service_id,
        quantity,
        zalo_link,
        notes,
        total_amount,
        status: "pending",
        created_at: new Date(),
      },
    });
  } catch (error) {
    console.error("Error creating Zalo order:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get user's Zalo orders with pagination and search
router.get("/zalo/orders", auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const offset = (page - 1) * limit;

    const connection = await mysql.createConnection(dbConfig);

    let whereClause = "WHERE zo.user_id = ?";
    let params = [user_id];

    if (search) {
      whereClause +=
        " AND (zs.name LIKE ? OR zo.zalo_link LIKE ? OR zo.notes LIKE ?)";
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Get total count
    const [countResult] = await connection.execute(
      `SELECT COUNT(*) as total FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       ${whereClause}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get orders
    const [orders] = await connection.execute(
      `SELECT zo.*, zs.name as service_name, zs.price as service_price 
       FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       ${whereClause} 
       ORDER BY zo.created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    await connection.end();

    res.json({
      success: true,
      data: orders,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching Zalo orders:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Get Zalo order by ID
router.get("/zalo/orders/:id", auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const order_id = req.params.id;

    const connection = await mysql.createConnection(dbConfig);

    const [orders] = await connection.execute(
      `SELECT zo.*, zs.name as service_name, zs.price as service_price 
       FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       WHERE zo.id = ? AND zo.user_id = ?`,
      [order_id, user_id]
    );

    await connection.end();

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      data: orders[0],
    });
  } catch (error) {
    console.error("Error fetching Zalo order:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Get all Zalo orders
router.get("/admin/zalo/orders", adminAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status || "";
    const offset = (page - 1) * limit;

    const connection = await mysql.createConnection(dbConfig);

    let whereClause = "";
    let params = [];

    if (status) {
      whereClause = "WHERE zo.status = ?";
      params.push(status);
    }

    // Get total count
    const [countResult] = await connection.execute(
      `SELECT COUNT(*) as total FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       LEFT JOIN users u ON zo.user_id = u.id 
       ${whereClause}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get orders
    const [orders] = await connection.execute(
      `SELECT zo.*, zs.name as service_name, u.username, u.email 
       FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       LEFT JOIN users u ON zo.user_id = u.id 
       ${whereClause} 
       ORDER BY zo.created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    await connection.end();

    res.json({
      success: true,
      data: orders,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching all Zalo orders:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Update Zalo order status
router.put("/admin/zalo/orders/:id", adminAuth, async (req, res) => {
  try {
    const { status, admin_notes } = req.body;
    const order_id = req.params.id;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "UPDATE zalo_orders SET status = ?, admin_notes = ?, updated_at = NOW() WHERE id = ?",
      [status, admin_notes || null, order_id]
    );

    await connection.end();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      message: "Order updated successfully",
    });
  } catch (error) {
    console.error("Error updating Zalo order:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Create/Update Zalo service
router.post("/admin/zalo/services", adminAuth, async (req, res) => {
  try {
    const { name, description, price, unit, status } = req.body;

    if (!name || !price || !unit) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "INSERT INTO zalo_services (name, description, price, unit, status) VALUES (?, ?, ?, ?, ?)",
      [name, description || null, price, unit, status || "active"]
    );

    await connection.end();

    res.json({
      success: true,
      message: "Service created successfully",
      data: {
        id: result.insertId,
        name,
        description,
        price,
        unit,
        status: status || "active",
      },
    });
  } catch (error) {
    console.error("Error creating Zalo service:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Admin: Update Zalo service
router.put("/admin/zalo/services/:id", adminAuth, async (req, res) => {
  try {
    const { name, description, price, unit, status } = req.body;
    const service_id = req.params.id;

    const connection = await mysql.createConnection(dbConfig);

    const [result] = await connection.execute(
      "UPDATE zalo_services SET name = ?, description = ?, price = ?, unit = ?, status = ?, updated_at = NOW() WHERE id = ?",
      [name, description || null, price, unit, status, service_id]
    );

    await connection.end();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.json({
      success: true,
      message: "Service updated successfully",
    });
  } catch (error) {
    console.error("Error updating Zalo service:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

module.exports = router;
