const { pool } = require("./config/database");

async function testDatabase() {
  try {
    console.log("Testing database connection...");

    // Test connection
    const [result] = await pool.execute("SELECT 1 as test");
    console.log("Database connection successful:", result);

    // Check if contact_info table exists
    try {
      const [tables] = await pool.execute("SHOW TABLES LIKE 'contact_info'");
      if (tables.length > 0) {
        console.log("✅ contact_info table exists");
      } else {
        console.log("❌ contact_info table does not exist");

        // Create contact_info table
        console.log("Creating contact_info table...");
        await pool.execute(`
          CREATE TABLE IF NOT EXISTS contact_info (
            id INT AUTO_INCREMENT PRIMARY KEY,
            type ENUM('phone', 'email', 'telegram', 'address', 'other') NOT NULL,
            title VARCHAR(100) NOT NULL,
            value VARCHAR(255) NOT NULL,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            sort_order INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          )
        `);
        console.log("✅ contact_info table created");
      }
    } catch (error) {
      console.error("Error checking/creating contact_info table:", error);
    }

    // Check if contact_messages table exists
    try {
      const [tables] = await pool.execute(
        "SHOW TABLES LIKE 'contact_messages'"
      );
      if (tables.length > 0) {
        console.log("✅ contact_messages table exists");
      } else {
        console.log("❌ contact_messages table does not exist");

        // Create contact_messages table
        console.log("Creating contact_messages table...");
        await pool.execute(`
          CREATE TABLE IF NOT EXISTS contact_messages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL,
            phone VARCHAR(20),
            subject VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            status ENUM('pending', 'replied', 'archived', 'spam') DEFAULT 'pending',
            priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
            admin_notes TEXT,
            replied_at TIMESTAMP NULL,
            replied_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          )
        `);
        console.log("✅ contact_messages table created");
      }
    } catch (error) {
      console.error("Error checking/creating contact_messages table:", error);
    }

    console.log("Database test completed!");
    process.exit(0);
  } catch (error) {
    console.error("Database test failed:", error);
    process.exit(1);
  }
}

testDatabase();
