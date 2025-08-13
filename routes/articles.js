const express = require("express");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");

const router = express.Router();

// ==================== USER ROUTES ====================

// Get all published articles (public)
router.get("/", async (req, res) => {
  try {
    const { page = 1, limit = 10, category, search, featured } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE status = "published"';
    let params = [];

    // Filter by category
    if (category) {
      whereClause += " AND category = ?";
      params.push(category);
    }

    // Filter by featured
    if (featured === "true") {
      whereClause += " AND is_featured = TRUE";
    }

    // Search functionality
    if (search) {
      whereClause += " AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)";
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Get articles with pagination
    const [articles] = await pool.execute(
      `SELECT id, title, slug, excerpt, featured_image, category, tags, 
              author_id, is_featured, view_count, meta_title, meta_description, 
              published_at, created_at 
       FROM articles 
       ${whereClause} 
       ORDER BY is_featured DESC, published_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // Get total count for pagination
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM articles ${whereClause}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      articles,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_items: total,
        items_per_page: parseInt(limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get article by slug (public)
router.get("/slug/:slug", async (req, res) => {
  try {
    const { slug } = req.params;

    // Get article
    const [articles] = await pool.execute(
      `SELECT a.*, u.username as author_name 
       FROM articles a 
       LEFT JOIN users u ON a.author_id = u.id 
       WHERE a.slug = ? AND a.status = "published"`,
      [slug]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    const article = articles[0];

    // Increment view count
    await pool.execute(
      "UPDATE articles SET view_count = view_count + 1 WHERE id = ?",
      [article.id]
    );

    // Parse tags JSON
    if (article.tags) {
      article.tags = JSON.parse(article.tags);
    }

    res.json(article);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get article by ID (public)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [articles] = await pool.execute(
      `SELECT a.*, u.username as author_name 
       FROM articles a 
       LEFT JOIN users u ON a.author_id = u.id 
       WHERE a.id = ? AND a.status = "published"`,
      [id]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    const article = articles[0];

    // Increment view count
    await pool.execute(
      "UPDATE articles SET view_count = view_count + 1 WHERE id = ?",
      [article.id]
    );

    // Parse tags JSON
    if (article.tags) {
      article.tags = JSON.parse(article.tags);
    }

    res.json(article);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get articles by category (public)
router.get("/category/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const [articles] = await pool.execute(
      `SELECT id, title, slug, excerpt, featured_image, category, tags, 
              author_id, is_featured, view_count, published_at, created_at 
       FROM articles 
       WHERE category = ? AND status = "published" 
       ORDER BY published_at DESC 
       LIMIT ? OFFSET ?`,
      [category, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM articles WHERE category = ? AND status = "published"',
      [category]
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      articles,
      category,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_items: total,
        items_per_page: parseInt(limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Search articles (public)
router.get("/search/:query", async (req, res) => {
  try {
    const { query } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const searchTerm = `%${query}%`;

    const [articles] = await pool.execute(
      `SELECT id, title, slug, excerpt, featured_image, category, tags, 
              author_id, is_featured, view_count, published_at, created_at 
       FROM articles 
       WHERE (title LIKE ? OR excerpt LIKE ? OR content LIKE ?) AND status = "published" 
       ORDER BY published_at DESC 
       LIMIT ? OFFSET ?`,
      [searchTerm, searchTerm, searchTerm, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM articles WHERE (title LIKE ? OR excerpt LIKE ? OR content LIKE ?) AND status = "published"',
      [searchTerm, searchTerm, searchTerm]
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      articles,
      search_query: query,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_items: total,
        items_per_page: parseInt(limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get featured articles (public)
router.get("/featured/list", async (req, res) => {
  try {
    const { limit = 5 } = req.query;

    const [articles] = await pool.execute(
      `SELECT id, title, slug, excerpt, featured_image, category, tags, 
              author_id, view_count, published_at, created_at 
       FROM articles 
       WHERE is_featured = TRUE AND status = "published" 
       ORDER BY published_at DESC 
       LIMIT ?`,
      [parseInt(limit)]
    );

    res.json(articles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== ADMIN ROUTES ====================

// Get all articles (admin only)
router.get("/admin/list", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "";
    let params = [];

    if (status) {
      whereClause = "WHERE status = ?";
      params.push(status);
    }

    if (category) {
      whereClause = whereClause
        ? `${whereClause} AND category = ?`
        : "WHERE category = ?";
      params.push(category);
    }

    const [articles] = await pool.execute(
      `SELECT a.*, u.username as author_name 
       FROM articles a 
       LEFT JOIN users u ON a.author_id = u.id 
       ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM articles ${whereClause}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Parse tags JSON for each article
    articles.forEach((article) => {
      if (article.tags) {
        article.tags = JSON.parse(article.tags);
      }
    });

    res.json({
      articles,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_items: total,
        items_per_page: parseInt(limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get article by ID (admin only)
router.get("/admin/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    const [articles] = await pool.execute(
      `SELECT a.*, u.username as author_name 
       FROM articles a 
       LEFT JOIN users u ON a.author_id = u.id 
       WHERE a.id = ?`,
      [id]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    const article = articles[0];

    // Parse tags JSON
    if (article.tags) {
      article.tags = JSON.parse(article.tags);
    }

    res.json(article);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create new article (admin only)
router.post("/admin", auth, async (req, res) => {
  try {
    const {
      title,
      slug,
      excerpt,
      content,
      featured_image,
      category,
      tags,
      status = "draft",
      is_featured = false,
      meta_title,
      meta_description,
    } = req.body;

    // Validate required fields
    if (!title || !slug || !content) {
      return res
        .status(400)
        .json({ message: "Title, slug and content are required" });
    }

    // Check if slug already exists
    const [existingArticles] = await pool.execute(
      "SELECT id FROM articles WHERE slug = ?",
      [slug]
    );

    if (existingArticles.length > 0) {
      return res.status(400).json({ message: "Slug already exists" });
    }

    // Validate status
    const validStatuses = ["draft", "published", "archived"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // Prepare tags JSON
    const tagsJson = tags ? JSON.stringify(tags) : null;

    // Set published_at if status is published
    const publishedAt = status === "published" ? new Date() : null;

    const [result] = await pool.execute(
      `INSERT INTO articles (title, slug, excerpt, content, featured_image, category, 
                            tags, author_id, status, is_featured, meta_title, meta_description, published_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        slug,
        excerpt || null,
        content,
        featured_image || null,
        category || null,
        tagsJson,
        req.user.id,
        status,
        is_featured,
        meta_title || null,
        meta_description || null,
        publishedAt,
      ]
    );

    res.status(201).json({
      message: "Article created successfully",
      article: {
        id: result.insertId,
        title,
        slug,
        status,
        author_id: req.user.id,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update article (admin only)
router.put("/admin/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      excerpt,
      content,
      featured_image,
      category,
      tags,
      status,
      is_featured,
      meta_title,
      meta_description,
    } = req.body;

    // Check if article exists
    const [articles] = await pool.execute(
      "SELECT * FROM articles WHERE id = ?",
      [id]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    const article = articles[0];

    // Check if new slug already exists (if slug is being changed)
    if (slug && slug !== article.slug) {
      const [existingArticles] = await pool.execute(
        "SELECT id FROM articles WHERE slug = ? AND id != ?",
        [slug, id]
      );

      if (existingArticles.length > 0) {
        return res.status(400).json({ message: "Slug already exists" });
      }
    }

    // Validate status if provided
    if (status) {
      const validStatuses = ["draft", "published", "archived"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
    }

    // Prepare tags JSON
    const tagsJson = tags ? JSON.stringify(tags) : article.tags;

    // Set published_at if status is being changed to published
    let publishedAt = article.published_at;
    if (status === "published" && article.status !== "published") {
      publishedAt = new Date();
    }

    // Update article
    await pool.execute(
      `UPDATE articles SET 
       title = ?, slug = ?, excerpt = ?, content = ?, featured_image = ?, 
       category = ?, tags = ?, status = ?, is_featured = ?, 
       meta_title = ?, meta_description = ?, published_at = ? 
       WHERE id = ?`,
      [
        title || article.title,
        slug || article.slug,
        excerpt !== undefined ? excerpt : article.excerpt,
        content || article.content,
        featured_image !== undefined ? featured_image : article.featured_image,
        category !== undefined ? category : article.category,
        tagsJson,
        status || article.status,
        is_featured !== undefined ? is_featured : article.is_featured,
        meta_title !== undefined ? meta_title : article.meta_title,
        meta_description !== undefined
          ? meta_description
          : article.meta_description,
        publishedAt,
        id,
      ]
    );

    res.json({ message: "Article updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete article (admin only)
router.delete("/admin/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if article exists
    const [articles] = await pool.execute(
      "SELECT * FROM articles WHERE id = ?",
      [id]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    // Delete article
    await pool.execute("DELETE FROM articles WHERE id = ?", [id]);

    res.json({ message: "Article deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Toggle article status (admin only)
router.patch("/admin/:id/status", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const validStatuses = ["draft", "published", "archived"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // Check if article exists
    const [articles] = await pool.execute(
      "SELECT * FROM articles WHERE id = ?",
      [id]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    const article = articles[0];

    // Set published_at if status is being changed to published
    let publishedAt = article.published_at;
    if (status === "published" && article.status !== "published") {
      publishedAt = new Date();
    }

    // Update status
    await pool.execute(
      "UPDATE articles SET status = ?, published_at = ? WHERE id = ?",
      [status, publishedAt, id]
    );

    res.json({
      message: `Article status updated to ${status}`,
      status,
      published_at: publishedAt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Toggle featured status (admin only)
router.patch("/admin/:id/featured", auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if article exists
    const [articles] = await pool.execute(
      "SELECT * FROM articles WHERE id = ?",
      [id]
    );

    if (articles.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }

    const currentFeatured = articles[0].is_featured;
    const newFeatured = !currentFeatured;

    // Toggle featured status
    await pool.execute("UPDATE articles SET is_featured = ? WHERE id = ?", [
      newFeatured,
      id,
    ]);

    res.json({
      message: `Article ${
        newFeatured ? "marked as" : "unmarked from"
      } featured`,
      is_featured: newFeatured,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
