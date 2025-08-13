const express = require("express");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all users (admin only)
router.get("/", auth, async (req, res) => {
  try {
    const [users] = await pool.execute(
      "SELECT id, username, email, created_at FROM users"
    );
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get user by ID
router.get("/:id", auth, async (req, res) => {
  try {
    const [users] = await pool.execute(
      "SELECT id, username, email, created_at FROM users WHERE id = ?",
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(users[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update user
router.put("/:id", auth, async (req, res) => {
  try {
    const { username, email } = req.body;
    const userId = req.params.id;

    // Check if user exists
    const [users] = await pool.execute("SELECT * FROM users WHERE id = ?", [
      userId,
    ]);

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update user
    await pool.execute(
      "UPDATE users SET username = ?, email = ? WHERE id = ?",
      [username, email, userId]
    );

    res.json({ message: "User updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete user
router.delete("/:id", auth, async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists
    const [users] = await pool.execute("SELECT * FROM users WHERE id = ?", [
      userId,
    ]);

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    // Delete user
    await pool.execute("DELETE FROM users WHERE id = ?", [userId]);

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
