const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'zalo_shop',
  charset: 'utf8mb4'
};

// Get user dashboard statistics
router.get('/user', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    
    const connection = await mysql.createConnection(dbConfig);
    
    // Get user's total orders
    const [zaloOrders] = await connection.execute(
      'SELECT COUNT(*) as total FROM zalo_orders WHERE user_id = ?',
      [user_id]
    );
    
    const [accountOrders] = await connection.execute(
      'SELECT COUNT(*) as total FROM account_purchases WHERE user_id = ?',
      [user_id]
    );
    
    // Get user's total spent
    const [zaloSpent] = await connection.execute(
      'SELECT SUM(total_amount) as total FROM zalo_orders WHERE user_id = ? AND status = "completed"',
      [user_id]
    );
    
    const [accountSpent] = await connection.execute(
      'SELECT SUM(price) as total FROM account_purchases WHERE user_id = ? AND status = "completed"',
      [user_id]
    );
    
    // Get user's balance
    const [userBalance] = await connection.execute(
      'SELECT balance FROM users WHERE id = ?',
      [user_id]
    );
    
    // Get recent orders
    const [recentZaloOrders] = await connection.execute(
      `SELECT zo.id, zo.total_amount, zo.status, zo.created_at, zs.name as service_name
       FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       WHERE zo.user_id = ? 
       ORDER BY zo.created_at DESC 
       LIMIT 5`,
      [user_id]
    );
    
    const [recentAccountOrders] = await connection.execute(
      `SELECT ap.id, ap.price as total_amount, ap.status, ap.created_at, za.title as service_name
       FROM account_purchases ap 
       LEFT JOIN zalo_accounts za ON ap.account_id = za.id 
       WHERE ap.user_id = ? 
       ORDER BY ap.created_at DESC 
       LIMIT 5`,
      [user_id]
    );
    
    await connection.end();
    
    const totalOrders = zaloOrders[0].total + accountOrders[0].total;
    const totalSpent = (zaloSpent[0].total || 0) + (accountSpent[0].total || 0);
    const balance = userBalance[0]?.balance || 0;
    
    // Combine and sort recent orders
    const recentOrders = [...recentZaloOrders, ...recentAccountOrders]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);
    
    res.json({
      success: true,
      data: {
        totalOrders,
        totalSpent,
        balance,
        recentOrders
      }
    });
  } catch (error) {
    console.error('Error fetching user dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get admin dashboard statistics
router.get('/admin', adminAuth, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // User statistics
    const [totalUsers] = await connection.execute('SELECT COUNT(*) as total FROM users WHERE role = "user"');
    const [newUsersToday] = await connection.execute('SELECT COUNT(*) as total FROM users WHERE role = "user" AND DATE(created_at) = CURDATE()');
    const [activeUsers] = await connection.execute('SELECT COUNT(*) as total FROM users WHERE role = "user" AND status = "active"');
    
    // Order statistics
    const [totalZaloOrders] = await connection.execute('SELECT COUNT(*) as total FROM zalo_orders');
    const [totalAccountOrders] = await connection.execute('SELECT COUNT(*) as total FROM account_purchases');
    const [pendingZaloOrders] = await connection.execute('SELECT COUNT(*) as total FROM zalo_orders WHERE status = "pending"');
    
    // Revenue statistics
    const [zaloRevenue] = await connection.execute('SELECT SUM(total_amount) as total FROM zalo_orders WHERE status = "completed"');
    const [accountRevenue] = await connection.execute('SELECT SUM(price) as total FROM account_purchases WHERE status = "completed"');
    const [todayRevenue] = await connection.execute('SELECT SUM(total_amount) as total FROM zalo_orders WHERE status = "completed" AND DATE(created_at) = CURDATE()');
    
    // Recharge statistics
    const [pendingRecharges] = await connection.execute('SELECT COUNT(*) as total FROM recharge_requests WHERE status = "pending"');
    const [totalRechargeAmount] = await connection.execute('SELECT SUM(amount) as total FROM recharge_requests WHERE status = "approved"');
    
    // Inventory statistics
    const [totalAccounts] = await connection.execute('SELECT COUNT(*) as total FROM zalo_accounts');
    const [availableAccounts] = await connection.execute('SELECT COUNT(*) as total FROM zalo_accounts WHERE status = "available"');
    const [totalServices] = await connection.execute('SELECT COUNT(*) as total FROM zalo_services WHERE status = "active"');
    
    // Recent activities
    const [recentZaloOrders] = await connection.execute(
      `SELECT zo.id, zo.total_amount, zo.status, zo.created_at, zs.name as service_name, u.username
       FROM zalo_orders zo 
       LEFT JOIN zalo_services zs ON zo.service_id = zs.id 
       LEFT JOIN users u ON zo.user_id = u.id 
       ORDER BY zo.created_at DESC 
       LIMIT 5`
    );
    
    const [recentAccountOrders] = await connection.execute(
      `SELECT ap.id, ap.price as total_amount, ap.status, ap.created_at, za.title as service_name, u.username
       FROM account_purchases ap 
       LEFT JOIN zalo_accounts za ON ap.account_id = za.id 
       LEFT JOIN users u ON ap.user_id = u.id 
       ORDER BY ap.created_at DESC 
       LIMIT 5`
    );
    
    const [recentRecharges] = await connection.execute(
      `SELECT rr.id, rr.amount, rr.status, rr.created_at, u.username
       FROM recharge_requests rr 
       LEFT JOIN users u ON rr.user_id = u.id 
       ORDER BY rr.created_at DESC 
       LIMIT 5`
    );
    
    await connection.end();
    
    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers[0].total,
          newToday: newUsersToday[0].total,
          active: activeUsers[0].total
        },
        orders: {
          total: totalZaloOrders[0].total + totalAccountOrders[0].total,
          pending: pendingZaloOrders[0].total,
          zalo: totalZaloOrders[0].total,
          account: totalAccountOrders[0].total
        },
        revenue: {
          total: (zaloRevenue[0].total || 0) + (accountRevenue[0].total || 0),
          today: todayRevenue[0].total || 0,
          zalo: zaloRevenue[0].total || 0,
          account: accountRevenue[0].total || 0
        },
        recharge: {
          pending: pendingRecharges[0].total,
          totalAmount: totalRechargeAmount[0].total || 0
        },
        inventory: {
          totalAccounts: totalAccounts[0].total,
          availableAccounts: availableAccounts[0].total,
          totalServices: totalServices[0].total
        },
        recentActivities: {
          zaloOrders: recentZaloOrders,
          accountOrders: recentAccountOrders,
          recharges: recentRecharges
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get revenue chart data
router.get('/admin/revenue-chart', adminAuth, async (req, res) => {
  try {
    const period = req.query.period || '7days';
    const connection = await mysql.createConnection(dbConfig);
    
    let dateFilter = '';
    let groupBy = '';
    
    switch (period) {
      case '7days':
        dateFilter = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
        groupBy = 'DATE(created_at)';
        break;
      case '30days':
        dateFilter = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
        groupBy = 'DATE(created_at)';
        break;
      case '12months':
        dateFilter = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)';
        groupBy = 'DATE_FORMAT(created_at, "%Y-%m")';
        break;
    }
    
    // Zalo revenue
    const [zaloRevenue] = await connection.execute(
      `SELECT ${groupBy} as date, SUM(total_amount) as revenue 
       FROM zalo_orders 
       ${dateFilter} AND status = "completed" 
       GROUP BY ${groupBy} 
       ORDER BY date`
    );
    
    // Account revenue
    const [accountRevenue] = await connection.execute(
      `SELECT ${groupBy} as date, SUM(price) as revenue 
       FROM account_purchases 
       ${dateFilter} AND status = "completed" 
       GROUP BY ${groupBy} 
       ORDER BY date`
    );
    
    // Recharge data
    const [rechargeData] = await connection.execute(
      `SELECT ${groupBy} as date, SUM(amount) as amount 
       FROM recharge_requests 
       ${dateFilter} AND status = "approved" 
       GROUP BY ${groupBy} 
       ORDER BY date`
    );
    
    await connection.end();
    
    res.json({
      success: true,
      data: {
        zaloRevenue,
        accountRevenue,
        rechargeData
      }
    });
  } catch (error) {
    console.error('Error fetching revenue chart data:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user growth chart data
router.get('/admin/user-growth', adminAuth, async (req, res) => {
  try {
    const period = req.query.period || '30days';
    const connection = await mysql.createConnection(dbConfig);
    
    let dateFilter = '';
    let groupBy = '';
    
    switch (period) {
      case '7days':
        dateFilter = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
        groupBy = 'DATE(created_at)';
        break;
      case '30days':
        dateFilter = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
        groupBy = 'DATE(created_at)';
        break;
      case '12months':
        dateFilter = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)';
        groupBy = 'DATE_FORMAT(created_at, "%Y-%m")';
        break;
    }
    
    // New users
    const [newUsers] = await connection.execute(
      `SELECT ${groupBy} as date, COUNT(*) as new_users 
       FROM users 
       ${dateFilter} AND role = "user" 
       GROUP BY ${groupBy} 
       ORDER BY date`
    );
    
    // Cumulative users
    const [cumulativeUsers] = await connection.execute(
      `SELECT ${groupBy} as date, COUNT(*) as total_users 
       FROM users 
       WHERE created_at <= (SELECT MAX(created_at) FROM users ${dateFilter}) 
       AND role = "user" 
       GROUP BY ${groupBy} 
       ORDER BY date`
    );
    
    await connection.end();
    
    res.json({
      success: true,
      data: {
        newUsers,
        cumulativeUsers
      }
    });
  } catch (error) {
    console.error('Error fetching user growth data:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get top services data
router.get('/admin/top-services', adminAuth, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // Top Zalo services
    const [topZaloServices] = await connection.execute(
      `SELECT zs.name, zs.price, COUNT(zo.id) as order_count, SUM(zo.total_amount) as total_revenue
       FROM zalo_services zs 
       LEFT JOIN zalo_orders zo ON zs.id = zo.service_id AND zo.status = "completed"
       WHERE zs.status = "active"
       GROUP BY zs.id 
       ORDER BY order_count DESC 
       LIMIT 5`
    );
    
    // Top account types
    const [topAccountTypes] = await connection.execute(
      `SELECT za.title, za.price, COUNT(ap.id) as purchase_count, SUM(ap.price) as total_revenue
       FROM zalo_accounts za 
       LEFT JOIN account_purchases ap ON za.id = ap.account_id AND ap.status = "completed"
       GROUP BY za.id 
       ORDER BY purchase_count DESC 
       LIMIT 5`
    );
    
    await connection.end();
    
    res.json({
      success: true,
      data: {
        topZaloServices,
        topAccountTypes
      }
    });
  } catch (error) {
    console.error('Error fetching top services data:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
