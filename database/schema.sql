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

-- ========================================
-- ZALO SERVICES MANAGEMENT
-- ========================================

-- Zalo services table
CREATE TABLE IF NOT EXISTS zalo_services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Zalo orders table
CREATE TABLE IF NOT EXISTS zalo_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    service_id INT NOT NULL,
    quantity INT NOT NULL,
    zalo_link VARCHAR(500) NOT NULL,
    notes TEXT,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'cancelled', 'failed') DEFAULT 'pending',
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES zalo_services(id) ON DELETE CASCADE
);

-- ========================================
-- ZALO ACCOUNTS MANAGEMENT
-- ========================================

-- Zalo accounts table for admin management
CREATE TABLE IF NOT EXISTS zalo_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255),
    features TEXT,
    status ENUM('available', 'sold', 'out_of_stock') DEFAULT 'available',
    available_count INT DEFAULT 1,
    is_hot BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    sold_at TIMESTAMP NULL
);

-- Account Purchases table
CREATE TABLE IF NOT EXISTS account_purchases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    account_id INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'completed', 'cancelled', 'failed') DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES zalo_accounts(id) ON DELETE CASCADE
);

-- ========================================
-- RECHARGE MANAGEMENT
-- ========================================

-- Recharge Requests table
CREATE TABLE IF NOT EXISTS recharge_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    notes TEXT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    approved_at TIMESTAMP NULL,
    rejected_at TIMESTAMP NULL,
    approved_by INT NULL,
    rejected_by INT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (rejected_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Bank Accounts table
CREATE TABLE IF NOT EXISTS bank_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bank_name VARCHAR(255) NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    branch VARCHAR(255),
    qr_code_url TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- INDEXES FOR PERFORMANCE
-- ========================================

-- User indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Zalo service indexes
CREATE INDEX idx_zalo_services_status ON zalo_services(status);

-- Zalo Order indexes
CREATE INDEX idx_zalo_orders_user_id ON zalo_orders(user_id);
CREATE INDEX idx_zalo_orders_status ON zalo_orders(status);
CREATE INDEX idx_zalo_orders_created_at ON zalo_orders(created_at);

-- Account Purchase indexes
CREATE INDEX idx_account_purchases_user_id ON account_purchases(user_id);
CREATE INDEX idx_account_purchases_status ON account_purchases(status);
CREATE INDEX idx_account_purchases_created_at ON account_purchases(created_at);

-- Recharge Request indexes
CREATE INDEX idx_recharge_requests_user_id ON recharge_requests(user_id);
CREATE INDEX idx_recharge_requests_status ON recharge_requests(status);
CREATE INDEX idx_recharge_requests_created_at ON recharge_requests(created_at);

-- Zalo Account indexes
CREATE INDEX idx_zalo_accounts_status ON zalo_accounts(status);
CREATE INDEX idx_zalo_accounts_price ON zalo_accounts(price);

-- Bank Account indexes
CREATE INDEX idx_bank_accounts_is_default ON bank_accounts(is_default);
CREATE INDEX idx_bank_accounts_status ON bank_accounts(status);

-- ========================================
-- INITIAL DATA
-- ========================================

-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password, full_name, role, status, email_verified, balance) VALUES
('admin', 'admin@zaloshop.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin User', 'admin', 'active', TRUE, 1000000.00),
('user1', 'user1@example.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Test User 1', 'user', 'active', TRUE, 50000.00),
('user2', 'user2@example.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Test User 2', 'user', 'active', TRUE, 25000.00);

-- Insert sample Zalo Services
INSERT INTO zalo_services (name, description, price, unit, status) VALUES
('Tăng like Zalo', 'Tăng lượt thích cho bài đăng Zalo', 2000, 'like', 'active'),
('Tăng comment Zalo', 'Tăng bình luận cho bài đăng Zalo', 2000, 'ctm', 'active'),
('Tăng quan tâm Zalo OA', 'Tăng người quan tâm cho Official Account', 1500, 'người', 'active'),
('Tăng thành viên nhóm Zalo', 'Tăng thành viên cho nhóm Zalo', 2500, 'mem', 'active'),
('Tặng bạn bè', 'Tăng bạn bè cho tài khoản Zalo', 2000, 'mem', 'active'),
('Tăng view Zalo', 'Tăng lượt xem cho bài đăng Zalo', 1000, 'view', 'active');

-- Sample Zalo Accounts
INSERT INTO zalo_accounts (title, description, price, username, password, phone, email, features, available_count, is_hot) VALUES
('ZALO trên 1 tháng', 'Random trên 7bb có link bb đi kèm không báo xấu. random AVATAR, đầy đủ tính năng cover. Bảo hành sai pass login 1 đổi 1. Bảo hành pass 1 tháng ( hỗ trợ xt khi nick vô hiệu hóa )', 450000, 'user1', 'pass123', '0981234567', 'user1@example.com', 'Random AVATAR,Đầy đủ tính năng,Bảo hành 1 đổi 1,Hỗ trợ xác thực', 5, FALSE),
('*** Bán Chạy ***', 'Zalo THU MUA NGƯỜI DÙNG THẬT - Đã Xác Minh CCCD. Không bị chặn tính năng.random bạn bè Đầy đủ thông tin, . Bảo hành sai pass, login lần đầu 1 đổi 1. Hỗ trợ gỡ xt mãi mãi', 350000, 'user2', 'pass456', '0982345678', 'user2@example.com', 'Người dùng thật,Đã xác minh CCCD,Không bị chặn,Hỗ trợ gỡ XT', 3, TRUE),
('Zalo Vip - NICK NGƯỜI DÙNG THẬT', 'Đã Xác Thực CCCD.acc từ 1 tháng - 1 năm. Không bị chặn tính năng. RandomCó bạn bè, bài đăng. Đầy đủ thông tin. bảo hành sai pass. login lần đầu 1 đổi 1. Hỗ trợ gỡ xác thực mãi mãi', 550000, 'user3', 'pass789', '0983456789', 'user3@example.com', 'VIP Premium,1-12 tháng,Có bạn bè,Bài đăng', 2, FALSE),
('ZALO người dùng thật 6 tháng-3 năm', 'không báo xấu, Đăng nhập Điện Thoại. Random 20-100bb), , full tính năng , ... Bảo hành sai pass, login lỗi 1 đổi 1, Hỗ trợ định danh khi nick bị vô hiệu hoá', 600000, 'user4', 'pass101', '0984567890', 'user4@example.com', '6 tháng - 3 năm,20-100 bạn bè,Full tính năng,Đăng nhập điện thoại', 1, FALSE),
('ZALO 1 - 7 ngày', 'Login bằng OTP từ Admin. Random AVATAR, đầy đủ tính năng cover. Bảo hành sai pass login 1 đổi 1. Bảo hành pass 1 tháng', 180000, 'user5', 'pass202', '0985678901', 'user5@example.com', '1-7 ngày,Login OTP,Random AVATAR,Giá rẻ', 8, FALSE);

-- Sample Bank Accounts
INSERT INTO bank_accounts (bank_name, account_name, account_number, branch, is_default, status) VALUES
('Vietcombank', 'NGUYEN VAN A', '1234567890', 'Chi nhánh Hà Nội', TRUE, 'active'),
('BIDV', 'TRAN THI B', '0987654321', 'Chi nhánh TP.HCM', FALSE, 'active'),
('Agribank', 'LE VAN C', '1122334455', 'Chi nhánh Đà Nẵng', FALSE, 'active');

-- Sample Zalo Orders
INSERT INTO zalo_orders (user_id, service_id, quantity, zalo_link, notes, total_amount, status) VALUES
(2, 1, 100, 'https://zalo.me/0981234567', 'Tăng like cho bài mới nhất', 200000, 'completed'),
(2, 2, 50, 'https://zalo.me/0981234567', 'Tăng comment cho bài thứ 2', 100000, 'processing'),
(3, 3, 200, 'https://zalo.me/0982345678', 'Tăng quan tâm OA', 300000, 'pending'),
(3, 4, 100, 'https://zalo.me/0982345678', 'Tăng thành viên nhóm', 250000, 'completed');

-- Sample Account Purchases
INSERT INTO account_purchases (user_id, account_id, price, status) VALUES
(2, 1, 450000, 'completed'),
(2, 2, 350000, 'completed'),
(3, 3, 550000, 'completed');

-- Sample Recharge Requests
INSERT INTO recharge_requests (user_id, amount, notes, status) VALUES
(2, 500000, 'Nạp tiền qua Vietcombank', 'approved'),
(2, 200000, 'Nạp tiền qua BIDV', 'pending'),
(3, 300000, 'Nạp tiền qua Agribank', 'approved'),
(3, 100000, 'Nạp tiền khẩn cấp', 'pending'); 