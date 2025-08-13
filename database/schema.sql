-- Zalo Shop Database Schema
-- Comprehensive database design for all frontend features

-- Create database
CREATE DATABASE IF NOT EXISTS zalo_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE zalo_shop;

-- ========================================
-- USER MANAGEMENT
-- ========================================

-- Users table (extended for admin functionality)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE COLLATE utf8mb4_unicode_ci,
    email VARCHAR(100) NOT NULL UNIQUE COLLATE utf8mb4_unicode_ci,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    phone VARCHAR(20) COLLATE utf8mb4_unicode_ci,
    avatar VARCHAR(500) COLLATE utf8mb4_unicode_ci,
    role ENUM('user', 'admin', 'moderator') DEFAULT 'user',
    status ENUM('active', 'inactive', 'suspended', 'banned') DEFAULT 'active',
    balance DECIMAL(15, 2) DEFAULT 0.00,
    total_spent DECIMAL(15, 2) DEFAULT 0.00,
    total_orders INT DEFAULT 0,
    last_login TIMESTAMP NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    phone_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- User sessions for tracking
CREATE TABLE IF NOT EXISTS user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    device_info TEXT COLLATE utf8mb4_unicode_ci,
    ip_address VARCHAR(45),
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- PROXY MANAGEMENT
-- ========================================

-- Proxy packages
CREATE TABLE IF NOT EXISTS proxy_packages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COLLATE utf8mb4_unicode_ci,
    description TEXT COLLATE utf8mb4_unicode_ci,
    type ENUM('static', 'dynamic') NOT NULL,
    protocol ENUM('HTTP', 'SOCKS5', 'HTTPS') NOT NULL,
    location VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    provider VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2),
    bandwidth VARCHAR(50) DEFAULT 'Unlimited' COLLATE utf8mb4_unicode_ci,
    duration_days INT NOT NULL,
    max_ips INT DEFAULT 1,
    features JSON,
    status ENUM('active', 'inactive', 'deprecated') DEFAULT 'active',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Individual proxy instances
CREATE TABLE IF NOT EXISTS proxies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    package_id INT NOT NULL,
    user_id INT NULL, -- NULL if not assigned
    ip_address VARCHAR(45) NOT NULL,
    port INT NOT NULL,
    username VARCHAR(100),
    password VARCHAR(255),
    status ENUM('active', 'inactive', 'maintenance', 'error') DEFAULT 'active',
    speed_percentage INT DEFAULT 100,
    uptime_percentage DECIMAL(5, 2) DEFAULT 100.00,
    last_check TIMESTAMP NULL,
    expires_at TIMESTAMP NULL,
    assigned_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES proxy_packages(id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_ip_port (ip_address, port)
);

-- Proxy usage logs
CREATE TABLE IF NOT EXISTS proxy_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proxy_id INT NOT NULL,
    user_id INT NOT NULL,
    action ENUM('connect', 'disconnect', 'error', 'check') NOT NULL,
    response_time_ms INT,
    error_message TEXT COLLATE utf8mb4_unicode_ci,
    ip_address VARCHAR(45),
    user_agent TEXT COLLATE utf8mb4_unicode_ci,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proxy_id) REFERENCES proxies(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- ZALO SERVICES
-- ========================================

-- Zalo service categories
CREATE TABLE IF NOT EXISTS zalo_service_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COLLATE utf8mb4_unicode_ci,
    description TEXT COLLATE utf8mb4_unicode_ci,
    icon VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    sort_order INT DEFAULT 0,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Zalo services
CREATE TABLE IF NOT EXISTS zalo_services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    name VARCHAR(200) NOT NULL COLLATE utf8mb4_unicode_ci,
    description TEXT COLLATE utf8mb4_unicode_ci,
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2),
    unit VARCHAR(50) NOT NULL COLLATE utf8mb4_unicode_ci, -- like, comment, member, etc.
    min_quantity INT DEFAULT 1,
    max_quantity INT DEFAULT 1000,
    delivery_time_hours INT DEFAULT 24,
    features JSON,
    requirements TEXT COLLATE utf8mb4_unicode_ci, -- e.g., "Must provide Zalo link"
    status ENUM('active', 'inactive', 'temporarily_unavailable') DEFAULT 'active',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES zalo_service_categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- ORDER MANAGEMENT
-- ========================================

-- Orders table (extended)
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(50) NOT NULL UNIQUE COLLATE utf8mb4_unicode_ci, -- e.g., ORD-2024-001
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    final_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'cancelled', 'refunded', 'failed') DEFAULT 'pending',
    payment_method ENUM('bank_transfer', 'credit_card', 'e_wallet', 'balance') NOT NULL,
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    payment_transaction_id VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    notes TEXT COLLATE utf8mb4_unicode_ci,
    admin_notes TEXT COLLATE utf8mb4_unicode_ci,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Order items (for both proxy and Zalo services)
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    service_type ENUM('proxy', 'zalo_service') NOT NULL,
    service_id INT NOT NULL, -- References proxy_packages.id or zalo_services.id
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    service_data JSON, -- Additional data like Zalo link, proxy requirements, etc.
    status ENUM('pending', 'processing', 'completed', 'cancelled', 'refunded') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- CONTACT & SUPPORT
-- ========================================

-- Contact information (for admin management)
CREATE TABLE IF NOT EXISTS contact_info (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('phone', 'email', 'telegram', 'address', 'other') NOT NULL,
    title VARCHAR(100) NOT NULL COLLATE utf8mb4_unicode_ci,
    value VARCHAR(255) NOT NULL COLLATE utf8mb4_unicode_ci,
    description TEXT COLLATE utf8mb4_unicode_ci,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact form submissions
CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COLLATE utf8mb4_unicode_ci,
    email VARCHAR(100) NOT NULL COLLATE utf8mb4_unicode_ci,
    phone VARCHAR(20) COLLATE utf8mb4_unicode_ci,
    subject VARCHAR(200) NOT NULL COLLATE utf8mb4_unicode_ci,
    message TEXT NOT NULL COLLATE utf8mb4_unicode_ci,
    status ENUM('pending', 'replied', 'archived', 'spam') DEFAULT 'pending',
    priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
    admin_notes TEXT COLLATE utf8mb4_unicode_ci,
    replied_at TIMESTAMP NULL,
    replied_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (replied_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- FAQ management
CREATE TABLE IF NOT EXISTS faqs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    question TEXT NOT NULL COLLATE utf8mb4_unicode_ci,
    answer LONGTEXT NOT NULL COLLATE utf8mb4_unicode_ci,
    category VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- ARTICLES & CONTENT
-- ========================================

-- Articles table (extended)
CREATE TABLE IF NOT EXISTS articles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL COLLATE utf8mb4_unicode_ci,
    slug VARCHAR(255) NOT NULL UNIQUE COLLATE utf8mb4_unicode_ci,
    excerpt TEXT COLLATE utf8mb4_unicode_ci,
    content LONGTEXT NOT NULL COLLATE utf8mb4_unicode_ci,
    featured_image VARCHAR(500) COLLATE utf8mb4_unicode_ci,
    category VARCHAR(100) COLLATE utf8mb4_unicode_ci,
    tags JSON,
    author_id INT,
    status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
    is_featured BOOLEAN DEFAULT FALSE,
    view_count INT DEFAULT 0,
    read_time_minutes INT DEFAULT 5,
    meta_title VARCHAR(255) COLLATE utf8mb4_unicode_ci,
    meta_description TEXT COLLATE utf8mb4_unicode_ci,
    published_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- REVENUE & ANALYTICS
-- ========================================

-- Revenue tracking
CREATE TABLE IF NOT EXISTS revenue_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date DATE NOT NULL,
    total_revenue DECIMAL(15, 2) DEFAULT 0.00,
    total_orders INT DEFAULT 0,
    total_users INT DEFAULT 0,
    active_users INT DEFAULT 0,
    new_users INT DEFAULT 0,
    conversion_rate DECIMAL(5, 2) DEFAULT 0.00,
    refund_rate DECIMAL(5, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- User activity logs
CREATE TABLE IF NOT EXISTS user_activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    action VARCHAR(100) NOT NULL COLLATE utf8mb4_unicode_ci,
    details JSON,
    ip_address VARCHAR(45),
    user_agent TEXT COLLATE utf8mb4_unicode_ci,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- ZALO ACCOUNTS MANAGEMENT
-- ========================================

-- Zalo accounts table for admin management
CREATE TABLE IF NOT EXISTS zalo_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phone VARCHAR(20) NOT NULL COLLATE utf8mb4_unicode_ci,
    password VARCHAR(255) NOT NULL COLLATE utf8mb4_unicode_ci,
    friends_list_image VARCHAR(500) COLLATE utf8mb4_unicode_ci,
    gpm_zip_file VARCHAR(500) COLLATE utf8mb4_unicode_ci,
    status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    notes TEXT COLLATE utf8mb4_unicode_ci,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_phone (phone),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- SYSTEM SETTINGS
-- ========================================

-- System settings
CREATE TABLE IF NOT EXISTS system_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE COLLATE utf8mb4_unicode_ci,
    setting_value TEXT COLLATE utf8mb4_unicode_ci,
    setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    description TEXT COLLATE utf8mb4_unicode_ci,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- INDEXES FOR PERFORMANCE
-- ========================================

-- User indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Session indexes
CREATE INDEX idx_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);

-- Proxy indexes
CREATE INDEX idx_proxy_packages_type ON proxy_packages(type);
CREATE INDEX idx_proxy_packages_status ON proxy_packages(status);
CREATE INDEX idx_proxies_user_id ON proxies(user_id);
CREATE INDEX idx_proxies_status ON proxies(status);
CREATE INDEX idx_proxies_expires ON proxies(expires_at);
CREATE INDEX idx_proxy_logs_proxy_id ON proxy_logs(proxy_id);
CREATE INDEX idx_proxy_logs_created_at ON proxy_logs(created_at);

-- Zalo service indexes
CREATE INDEX idx_zalo_services_category ON zalo_services(category_id);
CREATE INDEX idx_zalo_services_status ON zalo_services(status);

-- Order indexes
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_service_type ON order_items(service_type);
CREATE INDEX idx_order_items_service_id ON order_items(service_id);

-- Contact indexes
CREATE INDEX idx_contact_info_type ON contact_info(type);
CREATE INDEX idx_contact_info_active ON contact_info(is_active);
CREATE INDEX idx_contact_messages_status ON contact_messages(status);
CREATE INDEX idx_contact_messages_priority ON contact_messages(priority);
CREATE INDEX idx_contact_messages_created_at ON contact_messages(created_at);
CREATE INDEX idx_faqs_active ON faqs(is_active);
CREATE INDEX idx_faqs_category ON faqs(category);

-- Article indexes
CREATE INDEX idx_articles_slug ON articles(slug);
CREATE INDEX idx_articles_status ON articles(status);
CREATE INDEX idx_articles_category ON articles(category);
CREATE INDEX idx_articles_author ON articles(author_id);
CREATE INDEX idx_articles_published ON articles(published_at);
CREATE INDEX idx_articles_featured ON articles(is_featured);

-- Revenue indexes
CREATE INDEX idx_revenue_logs_date ON revenue_logs(date);
CREATE INDEX idx_user_activity_user_id ON user_activity_logs(user_id);
CREATE INDEX idx_user_activity_action ON user_activity_logs(action);
CREATE INDEX idx_user_activity_created_at ON user_activity_logs(created_at);

-- ========================================
-- INITIAL DATA
-- ========================================

-- Insert default admin user
INSERT INTO users (username, email, password, full_name, role, status, email_verified) VALUES
('admin', 'admin@zaloshop.com', '$2b$10$hashed_password_here', 'Admin User', 'admin', 'active', TRUE);

-- Insert default contact information
INSERT INTO contact_info (type, title, value, description, sort_order) VALUES
('phone', 'Điện thoại', '089.95.96.345', 'Hỗ trợ 24/7', 1),
('email', 'Email', 'contact@zaloshop.com', 'Phản hồi trong 24h', 2),
('telegram', 'Telegram', '@dichvuzalo', 'Hỗ trợ nhanh nhất', 3),
('address', 'Địa chỉ', 'Hà Nội, Việt Nam', 'Trụ sở chính', 4);

-- Insert default FAQ
INSERT INTO faqs (question, answer, category, sort_order) VALUES
('Thời gian phản hồi là bao lâu?', 'Chúng tôi thường phản hồi trong vòng 24 giờ làm việc.', 'general', 1),
('Có hỗ trợ khẩn cấp không?', 'Có, chúng tôi hỗ trợ khẩn cấp 24/7 qua Telegram và điện thoại.', 'support', 2),
('Có thể liên hệ qua kênh nào?', 'Bạn có thể liên hệ qua điện thoại, email, Telegram hoặc form trên trang này.', 'contact', 3);

-- Insert system settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, description, is_public) VALUES
('site_name', 'Zalo Shop', 'string', 'Tên website', TRUE),
('site_description', 'Dịch vụ Zalo và Proxy chuyên nghiệp', 'string', 'Mô tả website', TRUE),
('maintenance_mode', 'false', 'boolean', 'Chế độ bảo trì', FALSE),
('registration_enabled', 'true', 'boolean', 'Cho phép đăng ký', FALSE),
('default_currency', 'VND', 'string', 'Đơn vị tiền tệ mặc định', TRUE); 