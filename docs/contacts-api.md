# Contacts API Documentation

API quản lý thông tin liên hệ cho Zalo Shop.

## Base URL

```
http://localhost:5000/api/contacts
```

## Authentication

Admin endpoints yêu cầu JWT token trong header:

```
Authorization: Bearer <token>
```

## User Endpoints (Public)

### 1. Lấy danh sách thông tin liên hệ

**GET** `/api/contacts`

Lấy tất cả thông tin liên hệ đang hoạt động, sắp xếp theo thứ tự.

**Response:**

```json
[
  {
    "id": 1,
    "type": "telegram",
    "title": "Telegram",
    "value": "@dichvuzalo",
    "description": "Liên hệ qua Telegram"
  },
  {
    "id": 2,
    "type": "zalo",
    "title": "Zalo",
    "value": "089.95.96.345",
    "description": "Liên hệ qua Zalo"
  }
]
```

### 2. Lấy thông tin liên hệ theo loại

**GET** `/api/contacts/type/:type`

Lấy thông tin liên hệ theo loại cụ thể.

**Parameters:**

- `type` - Loại liên hệ (telegram, zalo, phone, email, address, other)

**Example:**

```
GET /api/contacts/type/telegram
```

**Response:**

```json
[
  {
    "id": 1,
    "type": "telegram",
    "title": "Telegram",
    "value": "@dichvuzalo",
    "description": "Liên hệ qua Telegram"
  }
]
```

## Admin Endpoints (Require Authentication)

### 1. Lấy tất cả thông tin liên hệ (Admin)

**GET** `/api/contacts/admin`

Lấy tất cả thông tin liên hệ bao gồm cả inactive.

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": 1,
    "type": "telegram",
    "title": "Telegram",
    "value": "@dichvuzalo",
    "description": "Liên hệ qua Telegram",
    "is_active": true,
    "sort_order": 1,
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T00:00:00.000Z"
  }
]
```

### 2. Lấy chi tiết thông tin liên hệ (Admin)

**GET** `/api/contacts/admin/:id`

Lấy chi tiết một thông tin liên hệ theo ID.

**Parameters:**

- `id` - ID của contact

**Response:**

```json
{
  "id": 1,
  "type": "telegram",
  "title": "Telegram",
  "value": "@dichvuzalo",
  "description": "Liên hệ qua Telegram",
  "is_active": true,
  "sort_order": 1,
  "created_at": "2024-01-01T00:00:00.000Z",
  "updated_at": "2024-01-01T00:00:00.000Z"
}
```

### 3. Tạo thông tin liên hệ mới (Admin)

**POST** `/api/contacts/admin`

Tạo thông tin liên hệ mới.

**Body:**

```json
{
  "type": "telegram",
  "title": "Telegram",
  "value": "@dichvuzalo",
  "description": "Liên hệ qua Telegram",
  "is_active": true,
  "sort_order": 1
}
```

**Required fields:**

- `type` - Loại liên hệ (telegram, zalo, phone, email, address, other)
- `title` - Tiêu đề hiển thị
- `value` - Giá trị thông tin liên hệ

**Response:**

```json
{
  "message": "Contact created successfully",
  "contact": {
    "id": 1,
    "type": "telegram",
    "title": "Telegram",
    "value": "@dichvuzalo",
    "description": "Liên hệ qua Telegram",
    "is_active": true,
    "sort_order": 1
  }
}
```

### 4. Cập nhật thông tin liên hệ (Admin)

**PUT** `/api/contacts/admin/:id`

Cập nhật thông tin liên hệ.

**Parameters:**

- `id` - ID của contact

**Body:**

```json
{
  "title": "Telegram Support",
  "value": "@dichvuzalo_support",
  "description": "Hỗ trợ khách hàng qua Telegram"
}
```

**Response:**

```json
{
  "message": "Contact updated successfully"
}
```

### 5. Xóa thông tin liên hệ (Admin)

**DELETE** `/api/contacts/admin/:id`

Xóa thông tin liên hệ.

**Parameters:**

- `id` - ID của contact

**Response:**

```json
{
  "message": "Contact deleted successfully"
}
```

### 6. Bật/tắt thông tin liên hệ (Admin)

**PATCH** `/api/contacts/admin/:id/toggle`

Bật hoặc tắt thông tin liên hệ.

**Parameters:**

- `id` - ID của contact

**Response:**

```json
{
  "message": "Contact activated successfully",
  "is_active": true
}
```

### 7. Cập nhật thứ tự hiển thị (Admin)

**PATCH** `/api/contacts/admin/:id/order`

Cập nhật thứ tự hiển thị của thông tin liên hệ.

**Parameters:**

- `id` - ID của contact

**Body:**

```json
{
  "sort_order": 5
}
```

**Response:**

```json
{
  "message": "Contact order updated successfully"
}
```

## Contact Types

Các loại liên hệ được hỗ trợ:

- `telegram` - Telegram username
- `zalo` - Zalo ID/Phone
- `phone` - Số điện thoại
- `email` - Email address
- `address` - Địa chỉ
- `other` - Loại khác

## Error Responses

### 400 Bad Request

```json
{
  "message": "Type, title and value are required"
}
```

### 401 Unauthorized

```json
{
  "message": "Access denied. No token provided."
}
```

### 404 Not Found

```json
{
  "message": "Contact not found"
}
```

### 500 Internal Server Error

```json
{
  "message": "Server error"
}
```

## Examples

### Tạo thông tin liên hệ Telegram

```bash
curl -X POST http://localhost:5000/api/contacts/admin \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "telegram",
    "title": "Telegram",
    "value": "@dichvuzalo",
    "description": "Liên hệ qua Telegram",
    "sort_order": 1
  }'
```

### Lấy thông tin liên hệ công khai

```bash
curl -X GET http://localhost:5000/api/contacts
```

### Cập nhật thông tin Zalo

```bash
curl -X PUT http://localhost:5000/api/contacts/admin/2 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "value": "089.95.96.345",
    "description": "Liên hệ qua Zalo - Hỗ trợ 24/7"
  }'
```
