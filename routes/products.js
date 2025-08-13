const express = require("express");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all products
router.get("/", async (req, res) => {
  try {
    const [products] = await pool.execute(
      "SELECT * FROM products ORDER BY created_at DESC"
    );
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get product by ID
router.get("/:id", async (req, res) => {
  try {
    const [products] = await pool.execute(
      "SELECT * FROM products WHERE id = ?",
      [req.params.id]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(products[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create product (admin only)
router.post("/", auth, async (req, res) => {
  try {
    const { name, description, price, category, image_url, stock } = req.body;

    const [result] = await pool.execute(
      "INSERT INTO products (name, description, price, category, image_url, stock) VALUES (?, ?, ?, ?, ?, ?)",
      [name, description, price, category, image_url, stock]
    );

    res.status(201).json({
      message: "Product created successfully",
      product: {
        id: result.insertId,
        name,
        description,
        price,
        category,
        image_url,
        stock,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update product (admin only)
router.put("/:id", auth, async (req, res) => {
  try {
    const { name, description, price, category, image_url, stock } = req.body;
    const productId = req.params.id;

    // Check if product exists
    const [products] = await pool.execute(
      "SELECT * FROM products WHERE id = ?",
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Update product
    await pool.execute(
      "UPDATE products SET name = ?, description = ?, price = ?, category = ?, image_url = ?, stock = ? WHERE id = ?",
      [name, description, price, category, image_url, stock, productId]
    );

    res.json({ message: "Product updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete product (admin only)
router.delete("/:id", auth, async (req, res) => {
  try {
    const productId = req.params.id;

    // Check if product exists
    const [products] = await pool.execute(
      "SELECT * FROM products WHERE id = ?",
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Delete product
    await pool.execute("DELETE FROM products WHERE id = ?", [productId]);

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Search products
router.get("/search/:query", async (req, res) => {
  try {
    const query = `%${req.params.query}%`;
    const [products] = await pool.execute(
      "SELECT * FROM products WHERE name LIKE ? OR description LIKE ? OR category LIKE ?",
      [query, query, query]
    );
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
