const express = require("express");
const { pool } = require("../config/database");
const auth = require("../middleware/auth");

const router = express.Router();

// ==================== USER ROUTES ====================

// Get all active contacts (public)
router.get("/", async (req, res) => {
  try {
    const [contacts] = await pool.execute(
      "SELECT id, type, title, value, description FROM contact_info WHERE is_active = TRUE ORDER BY sort_order ASC, created_at ASC"
    );
    res.json(contacts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get contacts by type (public)
router.get("/type/:type", async (req, res) => {
  try {
    const { type } = req.params;
    const [contacts] = await pool.execute(
      "SELECT id, type, title, value, description FROM contact_info WHERE type = ? AND is_active = TRUE ORDER BY sort_order ASC",
      [type]
    );
    res.json(contacts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get subject options (public)
router.get("/subjects", async (req, res) => {
  try {
    const subjectOptions = [
      { value: "", label: "Chọn chủ đề" },
      { value: "technical_support", label: "Hỗ trợ kỹ thuật" },
      { value: "payment", label: "Thanh toán" },
      { value: "service_consultation", label: "Tư vấn dịch vụ" },
      { value: "complaint", label: "Khiếu nại" },
      { value: "partnership", label: "Hợp tác" },
      { value: "other", label: "Khác" },
    ];

    res.json(subjectOptions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Submit contact message (public)
router.post("/messages", async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        message: "Họ và tên, email, chủ đề và nội dung tin nhắn là bắt buộc",
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Email không hợp lệ" });
    }

    // Validate phone format if provided
    if (phone) {
      const phoneRegex = /^[0-9+\-\s()]+$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({ message: "Số điện thoại không hợp lệ" });
      }
    }

    // Determine priority based on subject
    let priority = "normal";
    const urgentKeywords = ["khẩn cấp", "urgent", "gấp", "immediate"];
    const highKeywords = ["quan trọng", "important", "hỗ trợ", "support"];

    const subjectLower = subject.toLowerCase();
    if (urgentKeywords.some((keyword) => subjectLower.includes(keyword))) {
      priority = "urgent";
    } else if (highKeywords.some((keyword) => subjectLower.includes(keyword))) {
      priority = "high";
    }

    // Insert message
    const [result] = await pool.execute(
      "INSERT INTO contact_messages (name, email, phone, subject, message, priority) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, phone || null, subject, message, priority]
    );

    res.status(201).json({
      message:
        "Tin nhắn đã được gửi thành công! Chúng tôi sẽ phản hồi trong thời gian sớm nhất.",
      messageId: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Lỗi server, vui lòng thử lại sau" });
  }
});

// ==================== ADMIN ROUTES ====================

// ==================== MESSAGE MANAGEMENT ROUTES ====================

// Get all contact messages (admin only)
router.get("/admin/messages", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, priority, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "WHERE 1=1";
    let params = [];

    if (status) {
      whereClause += " AND status = ?";
      params.push(status);
    }

    if (priority) {
      whereClause += " AND priority = ?";
      params.push(priority);
    }

    if (search) {
      whereClause +=
        " AND (name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)";
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    // Get total count
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM contact_messages ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // Get messages with pagination
    const [messages] = await pool.execute(
      `SELECT * FROM contact_messages ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get message by ID (admin only)
router.get("/admin/messages/:id", auth, async (req, res) => {
  try {
    const [messages] = await pool.execute(
      "SELECT * FROM contact_messages WHERE id = ?",
      [req.params.id]
    );

    if (messages.length === 0) {
      return res.status(404).json({ message: "Message not found" });
    }

    res.json(messages[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update message status (admin only)
router.patch("/admin/messages/:id/status", auth, async (req, res) => {
  try {
    const { status, admin_notes } = req.body;
    const messageId = req.params.id;

    // Check if message exists
    const [messages] = await pool.execute(
      "SELECT * FROM contact_messages WHERE id = ?",
      [messageId]
    );

    if (messages.length === 0) {
      return res.status(404).json({ message: "Message not found" });
    }

    // Validate status
    const validStatuses = ["pending", "replied", "archived", "spam"];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // Update message
    const updateFields = [];
    const updateParams = [];

    if (status) {
      updateFields.push("status = ?");
      updateParams.push(status);
    }

    if (admin_notes !== undefined) {
      updateFields.push("admin_notes = ?");
      updateParams.push(admin_notes);
    }

    if (status === "replied") {
      updateFields.push("replied_at = NOW()");
      updateFields.push("replied_by = ?");
      updateParams.push(req.user.id);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    updateParams.push(messageId);
    await pool.execute(
      `UPDATE contact_messages SET ${updateFields.join(", ")} WHERE id = ?`,
      updateParams
    );

    res.json({ message: "Message updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete message (admin only)
router.delete("/admin/messages/:id", auth, async (req, res) => {
  try {
    const messageId = req.params.id;

    // Check if message exists
    const [messages] = await pool.execute(
      "SELECT * FROM contact_messages WHERE id = ?",
      [messageId]
    );

    if (messages.length === 0) {
      return res.status(404).json({ message: "Message not found" });
    }

    // Delete message
    await pool.execute("DELETE FROM contact_messages WHERE id = ?", [
      messageId,
    ]);

    res.json({ message: "Message deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get message statistics (admin only)
router.get("/admin/messages/stats", auth, async (req, res) => {
  try {
    const [stats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_messages,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_messages,
        COUNT(CASE WHEN status = 'replied' THEN 1 END) as replied_messages,
        COUNT(CASE WHEN status = 'archived' THEN 1 END) as archived_messages,
        COUNT(CASE WHEN priority = 'urgent' THEN 1 END) as urgent_messages,
        COUNT(CASE WHEN priority = 'high' THEN 1 END) as high_messages,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as messages_this_week
      FROM contact_messages
    `);

    res.json(stats[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== CONTACT MANAGEMENT ROUTES ====================

// Get all contacts (admin only)
router.get("/admin", auth, async (req, res) => {
  try {
    const [contacts] = await pool.execute(
      "SELECT * FROM contact_info ORDER BY sort_order ASC, created_at ASC"
    );
    res.json(contacts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get contact by ID (admin only)
router.get("/admin/:id", auth, async (req, res) => {
  try {
    const [contacts] = await pool.execute(
      "SELECT * FROM contact_info WHERE id = ?",
      [req.params.id]
    );

    if (contacts.length === 0) {
      return res.status(404).json({ message: "Contact not found" });
    }

    res.json(contacts[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create new contact (admin only)
router.post("/admin", auth, async (req, res) => {
  try {
    const { type, title, value, description, is_active, sort_order } = req.body;

    // Validate required fields
    if (!type || !title || !value) {
      return res
        .status(400)
        .json({ message: "Type, title and value are required" });
    }

    // Validate type enum
    const validTypes = [
      "telegram",
      "zalo",
      "phone",
      "email",
      "address",
      "other",
    ];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ message: "Invalid contact type" });
    }

    const [result] = await pool.execute(
      "INSERT INTO contact_info (type, title, value, description, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
      [
        type,
        title,
        value,
        description || null,
        is_active !== undefined ? is_active : true,
        sort_order || 0,
      ]
    );

    res.status(201).json({
      message: "Contact created successfully",
      contact: {
        id: result.insertId,
        type,
        title,
        value,
        description,
        is_active: is_active !== undefined ? is_active : true,
        sort_order: sort_order || 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update contact (admin only)
router.put("/admin/:id", auth, async (req, res) => {
  try {
    const { type, title, value, description, is_active, sort_order } = req.body;
    const contactId = req.params.id;

    // Check if contact exists
    const [contacts] = await pool.execute(
      "SELECT * FROM contact_info WHERE id = ?",
      [contactId]
    );

    if (contacts.length === 0) {
      return res.status(404).json({ message: "Contact not found" });
    }

    // Validate type enum if provided
    if (type) {
      const validTypes = [
        "telegram",
        "zalo",
        "phone",
        "email",
        "address",
        "other",
      ];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ message: "Invalid contact type" });
      }
    }

    // Update contact
    await pool.execute(
      "UPDATE contact_info SET type = ?, title = ?, value = ?, description = ?, is_active = ?, sort_order = ? WHERE id = ?",
      [
        type || contacts[0].type,
        title || contacts[0].title,
        value || contacts[0].value,
        description !== undefined ? description : contacts[0].description,
        is_active !== undefined ? is_active : contacts[0].is_active,
        sort_order !== undefined ? sort_order : contacts[0].sort_order,
        contactId,
      ]
    );

    res.json({ message: "Contact updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete contact (admin only)
router.delete("/admin/:id", auth, async (req, res) => {
  try {
    const contactId = req.params.id;

    // Check if contact exists
    const [contacts] = await pool.execute(
      "SELECT * FROM contact_info WHERE id = ?",
      [contactId]
    );

    if (contacts.length === 0) {
      return res.status(404).json({ message: "Contact not found" });
    }

    // Delete contact
    await pool.execute("DELETE FROM contact_info WHERE id = ?", [contactId]);

    res.json({ message: "Contact deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Toggle contact status (admin only)
router.patch("/admin/:id/toggle", auth, async (req, res) => {
  try {
    const contactId = req.params.id;

    // Check if contact exists
    const [contacts] = await pool.execute(
      "SELECT * FROM contact_info WHERE id = ?",
      [contactId]
    );

    if (contacts.length === 0) {
      return res.status(404).json({ message: "Contact not found" });
    }

    const currentStatus = contacts[0].is_active;
    const newStatus = !currentStatus;

    // Toggle status
    await pool.execute("UPDATE contact_info SET is_active = ? WHERE id = ?", [
      newStatus,
      contactId,
    ]);

    res.json({
      message: `Contact ${
        newStatus ? "activated" : "deactivated"
      } successfully`,
      is_active: newStatus,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update contact order (admin only)
router.patch("/admin/:id/order", auth, async (req, res) => {
  try {
    const { sort_order } = req.body;
    const contactId = req.params.id;

    if (sort_order === undefined) {
      return res.status(400).json({ message: "Sort order is required" });
    }

    // Check if contact exists
    const [contacts] = await pool.execute(
      "SELECT * FROM contact_info WHERE id = ?",
      [contactId]
    );

    if (contacts.length === 0) {
      return res.status(404).json({ message: "Contact not found" });
    }

    // Update sort order
    await pool.execute("UPDATE contact_info SET sort_order = ? WHERE id = ?", [
      sort_order,
      contactId,
    ]);

    res.json({ message: "Contact order updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== FAQ MANAGEMENT ROUTES ====================

// Get all FAQs (public)
router.get("/faqs", async (req, res) => {
  try {
    const [faqs] = await pool.execute(
      "SELECT id, question, answer, category, sort_order FROM faqs WHERE is_active = TRUE ORDER BY sort_order ASC, created_at ASC"
    );
    res.json(faqs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get FAQs by category (public)
router.get("/faqs/category/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const [faqs] = await pool.execute(
      "SELECT id, question, answer, category, sort_order FROM faqs WHERE category = ? AND is_active = TRUE ORDER BY sort_order ASC",
      [category]
    );
    res.json(faqs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get all FAQs (admin only)
router.get("/admin/faqs", auth, async (req, res) => {
  try {
    const [faqs] = await pool.execute(
      "SELECT * FROM faqs ORDER BY sort_order ASC, created_at ASC"
    );
    res.json(faqs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get FAQ by ID (admin only)
router.get("/admin/faqs/:id", auth, async (req, res) => {
  try {
    const [faqs] = await pool.execute("SELECT * FROM faqs WHERE id = ?", [
      req.params.id,
    ]);

    if (faqs.length === 0) {
      return res.status(404).json({ message: "FAQ not found" });
    }

    res.json(faqs[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create new FAQ (admin only)
router.post("/admin/faqs", auth, async (req, res) => {
  try {
    const { question, answer, category, is_active, sort_order } = req.body;

    // Validate required fields
    if (!question || !answer) {
      return res
        .status(400)
        .json({ message: "Question and answer are required" });
    }

    const [result] = await pool.execute(
      "INSERT INTO faqs (question, answer, category, is_active, sort_order) VALUES (?, ?, ?, ?, ?)",
      [
        question,
        answer,
        category || null,
        is_active !== undefined ? is_active : true,
        sort_order || 0,
      ]
    );

    res.status(201).json({
      message: "FAQ created successfully",
      faq: {
        id: result.insertId,
        question,
        answer,
        category,
        is_active: is_active !== undefined ? is_active : true,
        sort_order: sort_order || 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update FAQ (admin only)
router.put("/admin/faqs/:id", auth, async (req, res) => {
  try {
    const { question, answer, category, is_active, sort_order } = req.body;
    const faqId = req.params.id;

    // Check if FAQ exists
    const [faqs] = await pool.execute("SELECT * FROM faqs WHERE id = ?", [
      faqId,
    ]);

    if (faqs.length === 0) {
      return res.status(404).json({ message: "FAQ not found" });
    }

    // Update FAQ
    await pool.execute(
      "UPDATE faqs SET question = ?, answer = ?, category = ?, is_active = ?, sort_order = ? WHERE id = ?",
      [
        question || faqs[0].question,
        answer || faqs[0].answer,
        category !== undefined ? category : faqs[0].category,
        is_active !== undefined ? is_active : faqs[0].is_active,
        sort_order !== undefined ? sort_order : faqs[0].sort_order,
        faqId,
      ]
    );

    res.json({ message: "FAQ updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete FAQ (admin only)
router.delete("/admin/faqs/:id", auth, async (req, res) => {
  try {
    const faqId = req.params.id;

    // Check if FAQ exists
    const [faqs] = await pool.execute("SELECT * FROM faqs WHERE id = ?", [
      faqId,
    ]);

    if (faqs.length === 0) {
      return res.status(404).json({ message: "FAQ not found" });
    }

    // Delete FAQ
    await pool.execute("DELETE FROM faqs WHERE id = ?", [faqId]);

    res.json({ message: "FAQ deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Toggle FAQ status (admin only)
router.patch("/admin/faqs/:id/toggle", auth, async (req, res) => {
  try {
    const faqId = req.params.id;

    // Check if FAQ exists
    const [faqs] = await pool.execute("SELECT * FROM faqs WHERE id = ?", [
      faqId,
    ]);

    if (faqs.length === 0) {
      return res.status(404).json({ message: "FAQ not found" });
    }

    const currentStatus = faqs[0].is_active;
    const newStatus = !currentStatus;

    // Toggle status
    await pool.execute("UPDATE faqs SET is_active = ? WHERE id = ?", [
      newStatus,
      faqId,
    ]);

    res.json({
      message: `FAQ ${newStatus ? "activated" : "deactivated"} successfully`,
      is_active: newStatus,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Update FAQ order (admin only)
router.patch("/admin/faqs/:id/order", auth, async (req, res) => {
  try {
    const { sort_order } = req.body;
    const faqId = req.params.id;

    if (sort_order === undefined) {
      return res.status(400).json({ message: "Sort order is required" });
    }

    // Check if FAQ exists
    const [faqs] = await pool.execute("SELECT * FROM faqs WHERE id = ?", [
      faqId,
    ]);

    if (faqs.length === 0) {
      return res.status(404).json({ message: "FAQ not found" });
    }

    // Update sort order
    await pool.execute("UPDATE faqs SET sort_order = ? WHERE id = ?", [
      sort_order,
      faqId,
    ]);

    res.json({ message: "FAQ order updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
