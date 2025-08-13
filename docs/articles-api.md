# Articles API Documentation

API quản lý bài viết cho Zalo Shop với khả năng lưu nội dung HTML.

## Base URL

```
http://localhost:5000/api/articles
```

## Authentication

Admin endpoints yêu cầu JWT token trong header:

```
Authorization: Bearer <token>
```

## User Endpoints (Public)

### 1. Lấy danh sách bài viết đã xuất bản

**GET** `/api/articles`

Lấy danh sách bài viết đã xuất bản với phân trang và bộ lọc.

**Query Parameters:**

- `page` - Trang hiện tại (default: 1)
- `limit` - Số bài viết mỗi trang (default: 10)
- `category` - Lọc theo danh mục
- `search` - Tìm kiếm theo tiêu đề, tóm tắt, nội dung
- `featured` - Chỉ lấy bài viết nổi bật (true/false)

**Example:**

```
GET /api/articles?page=1&limit=5&category=Hướng dẫn&featured=true
```

**Response:**

```json
{
  "articles": [
    {
      "id": 1,
      "title": "Hướng dẫn mua sắm online an toàn",
      "slug": "huong-dan-mua-sam-online-an-toan",
      "excerpt": "Những lưu ý quan trọng khi mua sắm online...",
      "featured_image": "https://example.com/shopping-guide.jpg",
      "category": "Hướng dẫn",
      "tags": ["mua sắm", "online", "an toàn"],
      "author_id": 1,
      "is_featured": true,
      "view_count": 150,
      "published_at": "2024-01-01T00:00:00.000Z",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 50,
    "items_per_page": 10
  }
}
```

### 2. Lấy chi tiết bài viết theo slug

**GET** `/api/articles/slug/:slug`

Lấy chi tiết bài viết theo slug URL.

**Parameters:**

- `slug` - URL slug của bài viết

**Example:**

```
GET /api/articles/slug/huong-dan-mua-sam-online-an-toan
```

**Response:**

```json
{
  "id": 1,
  "title": "Hướng dẫn mua sắm online an toàn",
  "slug": "huong-dan-mua-sam-online-an-toan",
  "excerpt": "Những lưu ý quan trọng khi mua sắm online...",
  "content": "<h2>Mua sắm online an toàn</h2><p>Trong thời đại công nghệ số...</p>",
  "featured_image": "https://example.com/shopping-guide.jpg",
  "category": "Hướng dẫn",
  "tags": ["mua sắm", "online", "an toàn"],
  "author_id": 1,
  "author_name": "admin",
  "status": "published",
  "is_featured": true,
  "view_count": 151,
  "meta_title": "Hướng dẫn mua sắm online an toàn - Zalo Shop",
  "meta_description": "Những lưu ý quan trọng khi mua sắm online...",
  "published_at": "2024-01-01T00:00:00.000Z",
  "created_at": "2024-01-01T00:00:00.000Z",
  "updated_at": "2024-01-01T00:00:00.000Z"
}
```

### 3. Lấy chi tiết bài viết theo ID

**GET** `/api/articles/:id`

Lấy chi tiết bài viết theo ID.

**Parameters:**

- `id` - ID của bài viết

**Response:** Tương tự như endpoint slug.

### 4. Lấy bài viết theo danh mục

**GET** `/api/articles/category/:category`

Lấy danh sách bài viết theo danh mục cụ thể.

**Parameters:**

- `category` - Tên danh mục

**Query Parameters:**

- `page` - Trang hiện tại (default: 1)
- `limit` - Số bài viết mỗi trang (default: 10)

**Example:**

```
GET /api/articles/category/Hướng dẫn?page=1&limit=5
```

### 5. Tìm kiếm bài viết

**GET** `/api/articles/search/:query`

Tìm kiếm bài viết theo từ khóa.

**Parameters:**

- `query` - Từ khóa tìm kiếm

**Query Parameters:**

- `page` - Trang hiện tại (default: 1)
- `limit` - Số bài viết mỗi trang (default: 10)

**Example:**

```
GET /api/articles/search/smartphone?page=1&limit=5
```

### 6. Lấy bài viết nổi bật

**GET** `/api/articles/featured/list`

Lấy danh sách bài viết nổi bật.

**Query Parameters:**

- `limit` - Số bài viết (default: 5)

**Example:**

```
GET /api/articles/featured/list?limit=3
```

## Admin Endpoints (Require Authentication)

### 1. Lấy tất cả bài viết (Admin)

**GET** `/api/articles/admin/list`

Lấy tất cả bài viết bao gồm cả draft và archived.

**Headers:**

```
Authorization: Bearer <token>
```

**Query Parameters:**

- `page` - Trang hiện tại (default: 1)
- `limit` - Số bài viết mỗi trang (default: 10)
- `status` - Lọc theo trạng thái (draft, published, archived)
- `category` - Lọc theo danh mục

**Response:**

```json
{
  "articles": [
    {
      "id": 1,
      "title": "Hướng dẫn mua sắm online an toàn",
      "slug": "huong-dan-mua-sam-online-an-toan",
      "excerpt": "Những lưu ý quan trọng...",
      "content": "<h2>Mua sắm online an toàn</h2>...",
      "featured_image": "https://example.com/shopping-guide.jpg",
      "category": "Hướng dẫn",
      "tags": ["mua sắm", "online", "an toàn"],
      "author_id": 1,
      "author_name": "admin",
      "status": "published",
      "is_featured": true,
      "view_count": 150,
      "meta_title": "Hướng dẫn mua sắm online an toàn - Zalo Shop",
      "meta_description": "Những lưu ý quan trọng...",
      "published_at": "2024-01-01T00:00:00.000Z",
      "created_at": "2024-01-01T00:00:00.000Z",
      "updated_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 50,
    "items_per_page": 10
  }
}
```

### 2. Lấy chi tiết bài viết (Admin)

**GET** `/api/articles/admin/:id`

Lấy chi tiết bài viết theo ID (bao gồm cả draft).

**Parameters:**

- `id` - ID của bài viết

### 3. Tạo bài viết mới (Admin)

**POST** `/api/articles/admin`

Tạo bài viết mới.

**Body:**

```json
{
  "title": "Tiêu đề bài viết",
  "slug": "tieu-de-bai-viet",
  "excerpt": "Tóm tắt bài viết",
  "content": "<h2>Nội dung HTML</h2><p>Nội dung bài viết với HTML...</p>",
  "featured_image": "https://example.com/image.jpg",
  "category": "Hướng dẫn",
  "tags": ["tag1", "tag2", "tag3"],
  "status": "draft",
  "is_featured": false,
  "meta_title": "Meta title cho SEO",
  "meta_description": "Meta description cho SEO"
}
```

**Required fields:**

- `title` - Tiêu đề bài viết
- `slug` - URL slug (unique)
- `content` - Nội dung HTML

**Response:**

```json
{
  "message": "Article created successfully",
  "article": {
    "id": 1,
    "title": "Tiêu đề bài viết",
    "slug": "tieu-de-bai-viet",
    "status": "draft",
    "author_id": 1
  }
}
```

### 4. Cập nhật bài viết (Admin)

**PUT** `/api/articles/admin/:id`

Cập nhật bài viết.

**Parameters:**

- `id` - ID của bài viết

**Body:** Tương tự như tạo mới, nhưng tất cả fields đều optional.

### 5. Xóa bài viết (Admin)

**DELETE** `/api/articles/admin/:id`

Xóa bài viết.

**Parameters:**

- `id` - ID của bài viết

**Response:**

```json
{
  "message": "Article deleted successfully"
}
```

### 6. Cập nhật trạng thái bài viết (Admin)

**PATCH** `/api/articles/admin/:id/status`

Cập nhật trạng thái bài viết.

**Parameters:**

- `id` - ID của bài viết

**Body:**

```json
{
  "status": "published"
}
```

**Valid statuses:**

- `draft` - Bản nháp
- `published` - Đã xuất bản
- `archived` - Đã lưu trữ

### 7. Bật/tắt bài viết nổi bật (Admin)

**PATCH** `/api/articles/admin/:id/featured`

Bật hoặc tắt trạng thái nổi bật của bài viết.

**Parameters:**

- `id` - ID của bài viết

**Response:**

```json
{
  "message": "Article marked as featured",
  "is_featured": true
}
```

## HTML Content Support

API hỗ trợ lưu nội dung HTML trong field `content`. Ví dụ:

```html
<h2>Tiêu đề chính</h2>
<p>Đoạn văn bản thông thường.</p>

<h3>Tiêu đề phụ</h3>
<ul>
  <li>Danh sách item 1</li>
  <li>Danh sách item 2</li>
</ul>

<p><strong>Văn bản in đậm</strong> và <em>văn bản in nghiêng</em>.</p>

<div class="highlight">
  <p>Nội dung được highlight.</p>
</div>
```

## Article Status

- `draft` - Bản nháp, chỉ admin thấy
- `published` - Đã xuất bản, user có thể xem
- `archived` - Đã lưu trữ, không hiển thị

## Error Responses

### 400 Bad Request

```json
{
  "message": "Title, slug and content are required"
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
  "message": "Article not found"
}
```

### 500 Internal Server Error

```json
{
  "message": "Server error"
}
```

## Examples

### Tạo bài viết mới với HTML content

```bash
curl -X POST http://localhost:5000/api/articles/admin \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Hướng dẫn sử dụng HTML",
    "slug": "huong-dan-su-dung-html",
    "excerpt": "Hướng dẫn cách sử dụng HTML trong bài viết",
    "content": "<h2>HTML trong bài viết</h2><p>Bạn có thể sử dụng <strong>HTML</strong> để định dạng nội dung.</p><ul><li>Danh sách 1</li><li>Danh sách 2</li></ul>",
    "category": "Hướng dẫn",
    "tags": ["html", "hướng dẫn", "định dạng"],
    "status": "published",
    "is_featured": true
  }'
```

### Lấy bài viết theo slug

```bash
curl -X GET http://localhost:5000/api/articles/slug/huong-dan-mua-sam-online-an-toan
```

### Cập nhật trạng thái bài viết

```bash
curl -X PATCH http://localhost:5000/api/articles/admin/1/status \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "published"
  }'
```

### Tìm kiếm bài viết

```bash
curl -X GET "http://localhost:5000/api/articles/search/smartphone?page=1&limit=5"
```
