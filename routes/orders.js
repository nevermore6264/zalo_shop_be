const express = require("express");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

// Get user's all orders (Zalo services + Account purchases)
router.get("/user", auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { page = 1, limit = 10, type } = req.query;
    const offset = (page - 1) * limit;

    let orders = [];
    let total = 0;

    if (!type || type === "zalo") {
      // Get Zalo service orders
      const [zaloOrders] = await pool.execute(
        `SELECT 'zalo' as type, zo.id, zo.service_id, zo.quantity, zo.zalo_link, zo.notes,
                zo.total_amount, zo.status, zo.created_at, zo.updated_at,
                zs.name as service_name, zs.price as service_price
         FROM zalo_orders zo 
         JOIN zalo_services zs ON zo.service_id = zs.id 
         WHERE zo.user_id = ? 
         ORDER BY zo.created_at DESC`,
        [user_id]
      );

      orders = [...orders, ...zaloOrders];
    }

    if (!type || type === "account") {
      // Get account purchase orders
      const [accountOrders] = await pool.execute(
        `SELECT 'account' as type, ap.id, ap.account_id, 1 as quantity, NULL as zalo_link, NULL as notes,
                ap.price as total_amount, ap.status, ap.created_at, ap.updated_at,
                za.title as service_name, za.price as service_price
         FROM account_purchases ap 
         JOIN zalo_accounts za ON ap.account_id = za.id 
         WHERE ap.user_id = ? 
         ORDER BY ap.created_at DESC`,
        [user_id]
      );

      orders = [...orders, ...accountOrders];
    }

    // Sort by created_at desc
    orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    // Apply pagination
    total = orders.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedOrders = orders.slice(offset, offset + parseInt(limit));

    res.json({
      success: true,
      data: paginatedOrders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Get user orders error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Get order by ID
router.get("/user/:type/:id", auth, async (req, res) => {
  try {
    const { type, id } = req.params;
    const user_id = req.user.id;

    let order = null;

    if (type === "zalo") {
      const [orders] = await pool.execute(
        `SELECT zo.*, zs.name as service_name, zs.price as service_price 
         FROM zalo_orders zo 
         JOIN zalo_services zs ON zo.service_id = zs.id 
         WHERE zo.id = ? AND zo.user_id = ?`,
        [id, user_id]
      );

      if (orders.length > 0) {
        order = { ...orders[0], type: "zalo" };
      }
    } else if (type === "account") {
      const [orders] = await pool.execute(
        `SELECT ap.*, za.title as service_name, za.price as service_price 
         FROM account_purchases ap 
         JOIN zalo_accounts za ON ap.account_id = za.id 
         WHERE ap.id = ? AND ap.user_id = ?`,
        [id, user_id]
      );

      if (orders.length > 0) {
        order = { ...orders[0], type: "account" };
      }
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng",
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error("Get order error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Admin: Get all orders
router.get("/admin", adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type, status, user_id } = req.query;
    const offset = (page - 1) * limit;

    let orders = [];
    let total = 0;

    if (!type || type === "zalo") {
      let whereClause = "WHERE 1=1";
      let params = [];

      if (status) {
        whereClause += " AND zo.status = ?";
        params.push(status);
      }

      if (user_id) {
        whereClause += " AND zo.user_id = ?";
        params.push(user_id);
      }

      const [zaloOrders] = await pool.execute(
        `SELECT 'zalo' as type, zo.*, zs.name as service_name, zs.price as service_price,
                u.username, u.email, u.full_name
         FROM zalo_orders zo 
         JOIN zalo_services zs ON zo.service_id = zs.id 
         JOIN users u ON zo.user_id = u.id
         ${whereClause} 
         ORDER BY zo.created_at DESC`,
        params
      );

      orders = [...orders, ...zaloOrders];
    }

    if (!type || type === "account") {
      let whereClause = "WHERE 1=1";
      let params = [];

      if (status) {
        whereClause += " AND ap.status = ?";
        params.push(status);
      }

      if (user_id) {
        whereClause += " AND ap.user_id = ?";
        params.push(user_id);
      }

      const [accountOrders] = await pool.execute(
        `SELECT 'account' as type, ap.*, za.title as service_name, za.price as service_price,
                u.username, u.email, u.full_name
         FROM account_purchases ap 
         JOIN zalo_accounts za ON ap.account_id = za.id 
         JOIN users u ON ap.user_id = u.id
         ${whereClause} 
         ORDER BY ap.created_at DESC`,
        params
      );

      orders = [...orders, ...accountOrders];
    }

    // Sort by created_at desc
    orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    // Apply pagination
    total = orders.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedOrders = orders.slice(offset, offset + parseInt(limit));

    res.json({
      success: true,
      data: paginatedOrders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Admin get orders error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Admin: Get order statistics
router.get("/admin/statistics", adminAuth, async (req, res) => {
  try {
    // Zalo orders statistics
    const [zaloTotalOrders] = await pool.execute(
      "SELECT COUNT(*) as total FROM zalo_orders"
    );

    const [zaloCompletedOrders] = await pool.execute(
      "SELECT COUNT(*) as total FROM zalo_orders WHERE status = 'completed'"
    );

    const [zaloTotalRevenue] = await pool.execute(
      "SELECT SUM(total_amount) as total FROM zalo_orders WHERE status = 'completed'"
    );

    // Account purchases statistics
    const [accountTotalOrders] = await pool.execute(
      "SELECT COUNT(*) as total FROM account_purchases"
    );

    const [accountCompletedOrders] = await pool.execute(
      "SELECT COUNT(*) as total FROM account_purchases WHERE status = 'completed'"
    );

    const [accountTotalRevenue] = await pool.execute(
      "SELECT SUM(price) as total FROM account_purchases WHERE status = 'completed'"
    );

    // Today's statistics
    const [todayZaloOrders] = await pool.execute(
      "SELECT COUNT(*) as total FROM zalo_orders WHERE DATE(created_at) = CURDATE()"
    );

    const [todayAccountOrders] = await pool.execute(
      "SELECT COUNT(*) as total FROM account_purchases WHERE DATE(created_at) = CURDATE()"
    );

    const [todayZaloRevenue] = await pool.execute(
      "SELECT SUM(total_amount) as total FROM zalo_orders WHERE status = 'completed' AND DATE(created_at) = CURDATE()"
    );

    const [todayAccountRevenue] = await pool.execute(
      "SELECT SUM(price) as total FROM account_purchases WHERE status = 'completed' AND DATE(created_at) = CURDATE()"
    );

    // Recent orders
    const [recentZaloOrders] = await pool.execute(
      `SELECT zo.*, zs.name as service_name, u.username, u.email 
       FROM zalo_orders zo 
       JOIN zalo_services zs ON zo.service_id = zs.id 
       JOIN users u ON zo.user_id = u.id 
       ORDER BY zo.created_at DESC 
       LIMIT 5`
    );

    const [recentAccountOrders] = await pool.execute(
      `SELECT ap.*, za.title as service_name, u.username, u.email 
       FROM account_purchases ap 
       JOIN zalo_accounts za ON ap.account_id = za.id 
       JOIN users u ON ap.user_id = u.id 
       ORDER BY ap.created_at DESC 
       LIMIT 5`
    );

    res.json({
      success: true,
      data: {
        zalo: {
          totalOrders: zaloTotalOrders[0].total,
          completedOrders: zaloCompletedOrders[0].total,
          totalRevenue: zaloTotalRevenue[0].total || 0,
          todayOrders: todayZaloOrders[0].total,
          todayRevenue: todayZaloRevenue[0].total || 0,
        },
        account: {
          totalOrders: accountTotalOrders[0].total,
          completedOrders: accountCompletedOrders[0].total,
          totalRevenue: accountTotalRevenue[0].total || 0,
          todayOrders: todayAccountOrders[0].total,
          todayRevenue: todayAccountRevenue[0].total || 0,
        },
        total: {
          totalOrders: zaloTotalOrders[0].total + accountTotalOrders[0].total,
          completedOrders:
            zaloCompletedOrders[0].total + accountCompletedOrders[0].total,
          totalRevenue:
            (zaloTotalRevenue[0].total || 0) +
            (accountTotalRevenue[0].total || 0),
          todayOrders: todayZaloOrders[0].total + todayAccountOrders[0].total,
          todayRevenue:
            (todayZaloRevenue[0].total || 0) +
            (todayAccountRevenue[0].total || 0),
        },
        recentOrders: [...recentZaloOrders, ...recentAccountOrders]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 10),
      },
    });
  } catch (error) {
    console.error("Get order statistics error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

// Admin: Export orders to Excel
router.get("/admin/export", adminAuth, async (req, res) => {
  try {
    const { type, start_date, end_date, status } = req.query;

    let orders = [];

    if (!type || type === "zalo") {
      let whereClause = "WHERE 1=1";
      let params = [];

      if (start_date) {
        whereClause += " AND DATE(zo.created_at) >= ?";
        params.push(start_date);
      }

      if (end_date) {
        whereClause += " AND DATE(zo.created_at) <= ?";
        params.push(end_date);
      }

      if (status) {
        whereClause += " AND zo.status = ?";
        params.push(status);
      }

      const [zaloOrders] = await pool.execute(
        `SELECT 'Zalo Service' as order_type, zo.id, zo.user_id, zo.service_id, zo.quantity, 
                zo.zalo_link, zo.notes, zo.total_amount, zo.status, zo.created_at, zo.updated_at,
                zs.name as service_name, zs.price as service_price,
                u.username, u.email, u.full_name
         FROM zalo_orders zo 
         JOIN zalo_services zs ON zo.service_id = zs.id 
         JOIN users u ON zo.user_id = u.id
         ${whereClause} 
         ORDER BY zo.created_at DESC`,
        params
      );

      orders = [...orders, ...zaloOrders];
    }

    if (!type || type === "account") {
      let whereClause = "WHERE 1=1";
      let params = [];

      if (start_date) {
        whereClause += " AND DATE(ap.created_at) >= ?";
        params.push(start_date);
      }

      if (end_date) {
        whereClause += " AND DATE(ap.created_at) <= ?";
        params.push(end_date);
      }

      if (status) {
        whereClause += " AND ap.status = ?";
        params.push(status);
      }

      const [accountOrders] = await pool.execute(
        `SELECT 'Account Purchase' as order_type, ap.id, ap.user_id, ap.account_id as service_id, 1 as quantity, 
                NULL as zalo_link, NULL as notes, ap.price as total_amount, ap.status, ap.created_at, ap.updated_at,
                za.title as service_name, za.price as service_price,
                u.username, u.email, u.full_name
         FROM account_purchases ap 
         JOIN zalo_accounts za ON ap.account_id = za.id 
         JOIN users u ON ap.user_id = u.id
         ${whereClause} 
         ORDER BY ap.created_at DESC`,
        params
      );

      orders = [...orders, ...accountOrders];
    }

    // Sort by created_at desc
    orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json({
      success: true,
      data: orders,
      filename: `orders_export_${new Date().toISOString().split("T")[0]}.json`,
    });
  } catch (error) {
    console.error("Export orders error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server, vui lòng thử lại sau",
    });
  }
});

module.exports = router;
