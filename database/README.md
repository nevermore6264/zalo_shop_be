# Database Setup Guide

Hướng dẫn thiết lập và sử dụng database cho Zalo Shop.

## Cấu trúc Files

```
database/
├── schema.sql          # Cấu trúc database (tables, indexes)
├── seed.sql            # Dữ liệu mẫu
└── README.md          # File này
```

## Cài đặt Database

### Bước 1: Tạo cấu trúc database

Chạy file schema để tạo database và các bảng:

```bash
mysql -u root -p < schema.sql
```

Hoặc nếu đã có database:

```bash
mysql -u root -p zalo_shop < schema.sql
```

### Bước 2: Thêm dữ liệu mẫu (tùy chọn)

Chạy file seed để thêm dữ liệu mẫu:

```bash
mysql -u root -p zalo_shop < seed.sql
```

## Cấu trúc Database

### Tables

1. **users** - Quản lý người dùng
2. **products** - Danh sách sản phẩm
3. **orders** - Đơn hàng
4. **order_items** - Chi tiết đơn hàng
5. **contacts** - Thông tin liên hệ
6. **articles** - Bài viết (hỗ trợ HTML content)

### Indexes

Database đã được tối ưu với các indexes cho:

- Email và username của users
- Category và name của products
- Status và user_id của orders
- Type, active status của contacts
- Slug, status, category của articles

## Dữ liệu mẫu

File `seed.sql` bao gồm:

### Products (5 sản phẩm)

- iPhone 15 Pro
- Samsung Galaxy S24
- MacBook Pro M3
- AirPods Pro
- iPad Air

### Contacts (5 thông tin liên hệ)

- Telegram: @dichvuzalo
- Zalo: 089.95.96.345
- Phone: 089.95.96.345
- Email: contact@zaloshop.com
- Address: 123 Đường ABC, Quận 1, TP.HCM

### Articles (3 bài viết)

- Hướng dẫn mua sắm online an toàn
- Top 5 smartphone tốt nhất 2024
- Cách bảo vệ smartphone khỏi virus

### Admin User

- Username: admin
- Email: admin@zaloshop.com
- Password: admin123 (đã hash)

## Backup và Restore

### Backup database

```bash
mysqldump -u root -p zalo_shop > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Restore database

```bash
mysql -u root -p zalo_shop < backup_file.sql
```

## Reset Database

Để reset hoàn toàn database:

```bash
# Drop và tạo lại database
mysql -u root -p -e "DROP DATABASE IF EXISTS zalo_shop; CREATE DATABASE zalo_shop;"

# Chạy lại schema
mysql -u root -p zalo_shop < schema.sql

# Thêm dữ liệu mẫu (tùy chọn)
mysql -u root -p zalo_shop < seed.sql
```

## Lưu ý

1. **HTML Content**: Bảng `articles` sử dụng `LONGTEXT` để lưu nội dung HTML
2. **JSON Tags**: Bảng `articles` sử dụng `JSON` type cho tags
3. **Foreign Keys**: Các bảng có foreign key constraints để đảm bảo data integrity
4. **Timestamps**: Tất cả bảng đều có `created_at` và `updated_at`
5. **Indexes**: Database đã được tối ưu với indexes cho các trường thường query

## Troubleshooting

### Lỗi "Access denied"

```bash
# Kiểm tra quyền user
mysql -u root -p -e "SHOW GRANTS FOR 'your_user'@'localhost';"

# Cấp quyền nếu cần
mysql -u root -p -e "GRANT ALL PRIVILEGES ON zalo_shop.* TO 'your_user'@'localhost';"
```

### Lỗi "Database doesn't exist"

```bash
# Tạo database trước
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS zalo_shop;"
```

### Lỗi "Table already exists"

```bash
# Drop và tạo lại table
mysql -u root -p zalo_shop -e "DROP TABLE IF EXISTS table_name;"
```
