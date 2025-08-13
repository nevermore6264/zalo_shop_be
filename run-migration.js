const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "zalo_shop",
  charset: "utf8mb4",
};

async function runMigration() {
  let connection;

  try {
    console.log("🔌 Connecting to database...");
    connection = await mysql.createConnection(dbConfig);

    // Read schema file
    console.log("📖 Reading schema file...");
    const schemaPath = path.join(__dirname, "database", "schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf8");

    // Split schema into individual statements
    const statements = schema
      .split(";")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0 && !stmt.startsWith("--"));

    console.log(`📝 Executing ${statements.length} SQL statements...`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          await connection.execute(statement);
          console.log(`✅ Statement ${i + 1} executed successfully`);
        } catch (error) {
          console.log(
            `⚠️  Statement ${i + 1} failed (might already exist):`,
            error.message
          );
        }
      }
    }

    // Read and execute seed data
    console.log("🌱 Reading seed file...");
    const seedPath = path.join(__dirname, "database", "seed.sql");
    const seed = fs.readFileSync(seedPath, "utf8");

    // Split seed into individual statements
    const seedStatements = seed
      .split(";")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0 && !stmt.startsWith("--"));

    console.log(`🌱 Executing ${seedStatements.length} seed statements...`);

    // Execute each seed statement
    for (let i = 0; i < seedStatements.length; i++) {
      const statement = seedStatements[i];
      if (statement.trim()) {
        try {
          await connection.execute(statement);
          console.log(`✅ Seed statement ${i + 1} executed successfully`);
        } catch (error) {
          console.log(
            `⚠️  Seed statement ${i + 1} failed (might already exist):`,
            error.message
          );
        }
      }
    }

    console.log("🎉 Migration completed successfully!");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  runMigration();
}

module.exports = runMigration;
