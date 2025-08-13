-- Seed data for Zalo Shop
USE zalo_shop;

-- Insert admin user (password: password123)
INSERT INTO users (
    username, 
    email, 
    password, 
    full_name, 
    phone, 
    role, 
    status, 
    balance, 
    total_spent, 
    total_orders,
    email_verified,
    phone_verified,
    created_at
) VALUES (
    'admin',
    'admin@zaloshop.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password123
    'Admin User',
    '0123456789',
    'admin',
    'active',
    1000000.00,
    500000.00,
    50,
    TRUE,
    TRUE,
    CURRENT_TIMESTAMP
) ON DUPLICATE KEY UPDATE
    email = VALUES(email),
    password = VALUES(password),
    full_name = VALUES(full_name),
    phone = VALUES(phone),
    role = VALUES(role),
    status = VALUES(status);

-- Insert regular user for testing (password: password123)
INSERT INTO users (
    username, 
    email, 
    password, 
    full_name, 
    phone, 
    role, 
    status, 
    balance, 
    total_spent, 
    total_orders,
    email_verified,
    phone_verified,
    created_at
) VALUES (
    'user123',
    'user@zaloshop.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password123
    'Regular User',
    '0987654321',
    'user',
    'active',
    50000.00,
    25000.00,
    10,
    TRUE,
    TRUE,
    CURRENT_TIMESTAMP
) ON DUPLICATE KEY UPDATE
    email = VALUES(email),
    password = VALUES(password),
    full_name = VALUES(full_name),
    phone = VALUES(phone),
    role = VALUES(role),
    status = VALUES(status);

-- Insert sample contact info
INSERT INTO contact_info (
    phone,
    email,
    telegram,
    address,
    description,
    created_at
) VALUES (
    '089.95.96.345',
    'contact@zaloshop.com',
    '@dichvuzalo',
    'Hà Nội, Việt Nam',
    'Chúng tôi luôn sẵn sàng hỗ trợ bạn 24/7. Hãy liên hệ với chúng tôi để được tư vấn và hỗ trợ tốt nhất.',
    CURRENT_TIMESTAMP
) ON DUPLICATE KEY UPDATE
    phone = VALUES(phone),
    email = VALUES(email),
    telegram = VALUES(telegram),
    address = VALUES(address),
    description = VALUES(description);

-- Insert sample FAQs
INSERT INTO faqs (question, answer, category, is_active, sort_order) VALUES
('Thời gian phản hồi là bao lâu?', 'Chúng tôi thường phản hồi trong vòng 24 giờ làm việc. Đối với các vấn đề khẩn cấp, chúng tôi sẽ phản hồi trong vòng 2-4 giờ.', 'Hỗ trợ', true, 1),
('Có hỗ trợ khẩn cấp không?', 'Có, chúng tôi hỗ trợ khẩn cấp 24/7 qua Telegram và điện thoại. Bạn có thể liên hệ số 089.95.96.345 hoặc Telegram @dichvuzalo.', 'Hỗ trợ', true, 2),
('Có thể liên hệ qua kênh nào?', 'Bạn có thể liên hệ qua điện thoại, email, Telegram hoặc form trên trang này. Chúng tôi luôn sẵn sàng hỗ trợ bạn.', 'Liên hệ', true, 3),
('Làm thế nào để thanh toán?', 'Chúng tôi hỗ trợ nhiều phương thức thanh toán: chuyển khoản ngân hàng, ví điện tử, tiền mặt. Chi tiết sẽ được hướng dẫn khi đặt hàng.', 'Thanh toán', true, 4),
('Có bảo hành không?', 'Tất cả sản phẩm đều có bảo hành chính hãng. Thời gian bảo hành tùy thuộc vào từng sản phẩm, thường từ 12-24 tháng.', 'Sản phẩm', true, 5),
('Có giao hàng toàn quốc không?', 'Có, chúng tôi giao hàng toàn quốc. Phí vận chuyển sẽ được tính dựa trên địa chỉ giao hàng và phương thức vận chuyển.', 'Vận chuyển', true, 6);

-- Insert sample articles
INSERT INTO articles (title, content, excerpt, author_id, status, read_time_minutes, created_at) VALUES
('Hướng dẫn sử dụng Zalo Shop', 'Nội dung hướng dẫn chi tiết về cách sử dụng Zalo Shop...', 'Hướng dẫn cơ bản cho người mới bắt đầu', 1, 'published', 5, CURRENT_TIMESTAMP),
('Các tính năng mới trong phiên bản 2.0', 'Khám phá những tính năng mới và cải tiến trong phiên bản 2.0...', 'Tìm hiểu về các tính năng mới', 1, 'published', 8, CURRENT_TIMESTAMP),
('Bảo mật tài khoản Zalo Shop', 'Các biện pháp bảo mật và cách bảo vệ tài khoản của bạn...', 'Hướng dẫn bảo mật tài khoản', 1, 'published', 6, CURRENT_TIMESTAMP);

-- Insert sample proxy packages
INSERT INTO proxy_packages (name, description, price, duration_days, proxy_type, features, is_active, created_at) VALUES
('Proxy Động Basic', 'Gói proxy động cơ bản cho người mới bắt đầu', 50000.00, 30, 'dynamic', '["Tốc độ cao", "IP thay đổi tự động", "Hỗ trợ 24/7"]', TRUE, CURRENT_TIMESTAMP),
('Proxy Động Premium', 'Gói proxy động cao cấp cho doanh nghiệp', 150000.00, 30, 'dynamic', '["Tốc độ siêu cao", "IP thay đổi tự động", "Hỗ trợ 24/7", "Bảo mật cao"]', TRUE, CURRENT_TIMESTAMP),
('Proxy Tĩnh Basic', 'Gói proxy tĩnh cơ bản', 100000.00, 30, 'static', '["IP cố định", "Tốc độ ổn định", "Hỗ trợ 24/7"]', TRUE, CURRENT_TIMESTAMP),
('Proxy Tĩnh Premium', 'Gói proxy tĩnh cao cấp', 300000.00, 30, 'static', '["IP cố định", "Tốc độ cao", "Bảo mật cao", "Hỗ trợ 24/7"]', TRUE, CURRENT_TIMESTAMP);

-- Insert sample Zalo service categories
INSERT INTO zalo_service_categories (name, description, icon, is_active, created_at) VALUES
('Tài khoản Zalo', 'Các dịch vụ liên quan đến tài khoản Zalo', 'user', TRUE, CURRENT_TIMESTAMP),
('Zalo Pay', 'Các dịch vụ thanh toán qua Zalo Pay', 'credit-card', TRUE, CURRENT_TIMESTAMP),
('Zalo OA', 'Các dịch vụ Official Account', 'message-circle', TRUE, CURRENT_TIMESTAMP);

-- Insert sample Zalo services
INSERT INTO zalo_services (category_id, name, description, price, features, is_active, created_at) VALUES
(1, 'Tạo tài khoản Zalo', 'Dịch vụ tạo tài khoản Zalo mới', 50000.00, '["Tài khoản mới", "Xác thực đầy đủ", "Bảo hành 1 tháng"]', TRUE, CURRENT_TIMESTAMP),
(1, 'Khôi phục tài khoản Zalo', 'Dịch vụ khôi phục tài khoản Zalo bị khóa', 100000.00, '["Khôi phục nhanh", "Tỷ lệ thành công cao", "Bảo hành 3 tháng"]', TRUE, CURRENT_TIMESTAMP),
(2, 'Nạp tiền Zalo Pay', 'Dịch vụ nạp tiền vào ví Zalo Pay', 20000.00, '["Nạp nhanh", "An toàn", "Hỗ trợ 24/7"]', TRUE, CURRENT_TIMESTAMP),
(3, 'Tạo Zalo OA', 'Dịch vụ tạo Official Account', 500000.00, '["Tạo nhanh", "Xác thực đầy đủ", "Hỗ trợ setup"]', TRUE, CURRENT_TIMESTAMP);

-- Insert sample orders
INSERT INTO orders (user_id, order_number, total_amount, discount_amount, final_amount, payment_method, payment_status, status, notes, created_at) VALUES
(2, 'ORD001', 50000.00, 0.00, 50000.00, 'bank_transfer', 'paid', 'completed', 'Đơn hàng hoàn thành', CURRENT_TIMESTAMP),
(2, 'ORD002', 100000.00, 10000.00, 90000.00, 'zalopay', 'paid', 'completed', 'Đơn hàng với giảm giá', CURRENT_TIMESTAMP),
(1, 'ORD003', 150000.00, 0.00, 150000.00, 'cash', 'pending', 'processing', 'Đơn hàng đang xử lý', CURRENT_TIMESTAMP);

-- Insert sample order items
INSERT INTO order_items (order_id, service_type, service_id, quantity, unit_price, total_price, service_data, status, created_at) VALUES
(1, 'proxy', 1, 1, 50000.00, 50000.00, '{"proxy_type": "dynamic", "duration": 30}', 'completed', CURRENT_TIMESTAMP),
(2, 'zalo_service', 1, 1, 100000.00, 90000.00, '{"service_name": "Tạo tài khoản Zalo"}', 'completed', CURRENT_TIMESTAMP),
(3, 'proxy', 3, 1, 150000.00, 150000.00, '{"proxy_type": "static", "duration": 30}', 'processing', CURRENT_TIMESTAMP);

-- Insert sample contact messages
INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at) VALUES
('Nguyễn Văn A', 'nguyenvana@email.com', '0123456789', 'Hỏi về dịch vụ', 'Tôi muốn tìm hiểu thêm về dịch vụ proxy của các bạn.', 'new', CURRENT_TIMESTAMP),
('Trần Thị B', 'tranthib@email.com', '0987654321', 'Hỗ trợ kỹ thuật', 'Tôi gặp vấn đề khi sử dụng dịch vụ, cần hỗ trợ.', 'in_progress', CURRENT_TIMESTAMP);

-- Insert sample revenue logs
INSERT INTO revenue_logs (order_id, amount, revenue_type, description, created_at) VALUES
(1, 50000.00, 'sale', 'Doanh thu từ đơn hàng ORD001', CURRENT_TIMESTAMP),
(2, 90000.00, 'sale', 'Doanh thu từ đơn hàng ORD002', CURRENT_TIMESTAMP);

-- Insert sample user activity logs
INSERT INTO user_activity_logs (user_id, action, ip_address, user_agent, created_at) VALUES
(1, 'login', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', CURRENT_TIMESTAMP),
(2, 'register', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', CURRENT_TIMESTAMP),
(2, 'login', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', CURRENT_TIMESTAMP);

-- Insert sample Zalo accounts
INSERT INTO zalo_accounts (phone, password, friends_list_image, gpm_zip_file, status, notes, created_by, created_at) VALUES
('0123456789', 'password123', 'friends_list_1.jpg', 'gpm_data_1.zip', 'active', 'Tài khoản test 1', 1, CURRENT_TIMESTAMP),
('0987654321', 'password456', 'friends_list_2.jpg', NULL, 'active', 'Tài khoản test 2', 1, CURRENT_TIMESTAMP),
('0369852147', 'password789', NULL, 'gpm_data_3.zip', 'inactive', 'Tài khoản test 3', 1, CURRENT_TIMESTAMP),
('0521478963', 'password012', 'friends_list_4.jpg', 'gpm_data_4.zip', 'suspended', 'Tài khoản test 4', 1, CURRENT_TIMESTAMP),
('0147258369', 'password345', NULL, NULL, 'active', 'Tài khoản test 5', 1, CURRENT_TIMESTAMP);

-- Insert sample system settings
INSERT INTO system_settings (setting_key, setting_value, description, created_at) VALUES
('site_name', 'Zalo Shop', 'Tên website', CURRENT_TIMESTAMP),
('site_description', 'Dịch vụ Zalo Shop - Cung cấp các dịch vụ Zalo và Proxy chất lượng cao', 'Mô tả website', CURRENT_TIMESTAMP),
('maintenance_mode', 'false', 'Chế độ bảo trì', CURRENT_TIMESTAMP),
('registration_enabled', 'true', 'Cho phép đăng ký', CURRENT_TIMESTAMP),
('max_login_attempts', '5', 'Số lần đăng nhập tối đa', CURRENT_TIMESTAMP);

COMMIT; 