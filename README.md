# Zalo Shop Backend API

Backend API cho ứng dụng Zalo Shop sử dụng Node.js, Express và MySQL.

## Cấu trúc Project

```
backend/
├── config/
│   └── database.js          # Cấu hình database MySQL
├── middleware/
│   └── auth.js              # Middleware xác thực JWT
├── routes/
│   ├── auth.js              # Routes authentication
│   ├── users.js             # Routes quản lý user
│   ├── products.js          # Routes quản lý sản phẩm
│   ├── contacts.js          # Routes quản lý thông tin liên hệ
│   └── articles.js          # Routes quản lý bài viết
├── database/
│   └── schema.sql           # Schema database
├── server.js                # File chính của server
├── package.json             # Dependencies và scripts
└── README.md               # Hướng dẫn này
```

## Cài đặt

1. **Cài đặt dependencies:**

   ```bash
   npm install
   ```

2. **Cài đặt MySQL:**

   - Cài đặt MySQL Server
   - Tạo database và user

3. **Cấu hình environment:**
   Tạo file `.env` trong thư mục backend:

   ```env
   PORT=5000
   NODE_ENV=development
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=zalo_shop
   DB_PORT=3306
   JWT_SECRET=your_jwt_secret_key_here
   JWT_EXPIRES_IN=24h
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Tạo database:**

   ```bash
   # Tạo cấu trúc database
   mysql -u root -p < database/schema.sql

   # Thêm dữ liệu mẫu (tùy chọn)
   mysql -u root -p zalo_shop < database/seed.sql
   ```

## Chạy ứng dụng

**Development mode:**

```bash
npm run dev
```

**Production mode:**

```bash
npm start
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Đăng ký user mới
- `POST /api/auth/login` - Đăng nhập
- `GET /api/auth/me` - Lấy thông tin user hiện tại

### Users

- `GET /api/users` - Lấy danh sách users (cần auth)
- `GET /api/users/:id` - Lấy thông tin user theo ID (cần auth)
- `PUT /api/users/:id` - Cập nhật thông tin user (cần auth)
- `DELETE /api/users/:id` - Xóa user (cần auth)

### Products

- `GET /api/products` - Lấy danh sách sản phẩm
- `GET /api/products/:id` - Lấy thông tin sản phẩm theo ID
- `POST /api/products` - Tạo sản phẩm mới (cần auth)
- `PUT /api/products/:id` - Cập nhật sản phẩm (cần auth)
- `DELETE /api/products/:id` - Xóa sản phẩm (cần auth)
- `GET /api/products/search/:query` - Tìm kiếm sản phẩm

### Contacts

- `GET /api/contacts` - Lấy danh sách thông tin liên hệ (public)
- `GET /api/contacts/type/:type` - Lấy thông tin liên hệ theo loại (public)
- `GET /api/contacts/admin` - Lấy tất cả thông tin liên hệ (admin)
- `GET /api/contacts/admin/:id` - Lấy chi tiết thông tin liên hệ (admin)
- `POST /api/contacts/admin` - Tạo thông tin liên hệ mới (admin)
- `PUT /api/contacts/admin/:id` - Cập nhật thông tin liên hệ (admin)
- `DELETE /api/contacts/admin/:id` - Xóa thông tin liên hệ (admin)
- `PATCH /api/contacts/admin/:id/toggle` - Bật/tắt thông tin liên hệ (admin)
- `PATCH /api/contacts/admin/:id/order` - Cập nhật thứ tự hiển thị (admin)

### Articles

- `GET /api/articles` - Lấy danh sách bài viết (public)
- `GET /api/articles/:id` - Lấy chi tiết bài viết theo ID (public)
- `GET /api/articles/slug/:slug` - Lấy chi tiết bài viết theo slug (public)
- `GET /api/articles/category/:category` - Lấy bài viết theo danh mục (public)
- `GET /api/articles/search/:query` - Tìm kiếm bài viết (public)
- `GET /api/articles/featured/list` - Lấy bài viết nổi bật (public)
- `GET /api/articles/admin/list` - Lấy tất cả bài viết (admin)
- `GET /api/articles/admin/:id` - Lấy chi tiết bài viết (admin)
- `POST /api/articles/admin` - Tạo bài viết mới (admin)
- `PUT /api/articles/admin/:id` - Cập nhật bài viết (admin)
- `DELETE /api/articles/admin/:id` - Xóa bài viết (admin)
- `PATCH /api/articles/admin/:id/status` - Cập nhật trạng thái bài viết (admin)
- `PATCH /api/articles/admin/:id/featured` - Bật/tắt bài viết nổi bật (admin)

### Health Check

- `GET /api/health` - Kiểm tra trạng thái server

## Middleware

### Authentication

Sử dụng JWT token trong header:

```
Authorization: Bearer <token>
```

## Database Schema

### Users Table

- `id` - Primary key
- `username` - Tên đăng nhập (unique)
- `email` - Email (unique)
- `password` - Mật khẩu đã hash
- `created_at` - Thời gian tạo
- `updated_at` - Thời gian cập nhật

### Products Table

- `id` - Primary key
- `name` - Tên sản phẩm
- `description` - Mô tả sản phẩm
- `price` - Giá sản phẩm
- `category` - Danh mục sản phẩm
- `image_url` - URL hình ảnh
- `stock` - Số lượng tồn kho
- `created_at` - Thời gian tạo
- `updated_at` - Thời gian cập nhật

### Orders Table

- `id` - Primary key
- `user_id` - Foreign key đến users
- `total_amount` - Tổng tiền đơn hàng
- `status` - Trạng thái đơn hàng
- `shipping_address` - Địa chỉ giao hàng
- `created_at` - Thời gian tạo
- `updated_at` - Thời gian cập nhật

### Order Items Table

- `id` - Primary key
- `order_id` - Foreign key đến orders
- `product_id` - Foreign key đến products
- `quantity` - Số lượng
- `price` - Giá tại thời điểm mua

### Contacts Table

- `id` - Primary key
- `type` - Loại liên hệ (telegram, zalo, phone, email, address, other)
- `title` - Tiêu đề hiển thị
- `value` - Giá trị thông tin liên hệ
- `description` - Mô tả thêm
- `is_active` - Trạng thái hoạt động
- `sort_order` - Thứ tự hiển thị
- `created_at` - Thời gian tạo
- `updated_at` - Thời gian cập nhật

### Articles Table

- `id` - Primary key
- `title` - Tiêu đề bài viết
- `slug` - URL slug (unique)
- `excerpt` - Tóm tắt bài viết
- `content` - Nội dung HTML của bài viết
- `featured_image` - Hình ảnh đại diện
- `category` - Danh mục bài viết
- `tags` - Tags (JSON array)
- `author_id` - Foreign key đến users
- `status` - Trạng thái (draft, published, archived)
- `is_featured` - Bài viết nổi bật
- `view_count` - Số lượt xem
- `meta_title` - Meta title cho SEO
- `meta_description` - Meta description cho SEO
- `published_at` - Thời gian xuất bản
- `created_at` - Thời gian tạo
- `updated_at` - Thời gian cập nhật

## Error Handling

API trả về các HTTP status codes chuẩn:

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `404` - Not Found
- `500` - Internal Server Error

## Security

- Passwords được hash bằng bcrypt
- JWT tokens cho authentication
- CORS được cấu hình
- SQL injection protection với prepared statements
