# Zalo Shop Backend API

Backend API server for Zalo Shop - A marketplace for Zalo services and accounts.

## Features

- **Zalo Services Management**: Create, update, and manage Zalo services
- **Account Marketplace**: Buy and sell Zalo accounts
- **Recharge System**: Handle user balance recharge requests
- **Order Management**: Track all user orders and purchases
- **Dashboard Statistics**: Real-time stats for users and admins
- **Authentication**: JWT-based authentication and authorization
- **Admin Panel**: Admin-only endpoints for system management

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing

## Prerequisites

- Node.js >= 18.0.0
- MySQL >= 8.0
- npm or yarn

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd zalo_shop_be
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory:

   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Database Configuration
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=zalo_shop
   DB_PORT=3306

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRES_IN=7d

   # CORS Configuration
   CORS_ORIGIN=http://localhost:3000

   # Logging
   LOG_LEVEL=info
   ```

4. **Database Setup**

   - Create MySQL database named `zalo_shop`
   - Import the schema from `database/schema.sql`

   ```bash
   mysql -u root -p zalo_shop < database/schema.sql
   ```

5. **Start the server**

   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

## API Endpoints

### Authentication

All protected endpoints require a valid JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Services API (`/api/services`)

- `GET /zalo` - Get all active Zalo services
- `GET /zalo/:id` - Get specific Zalo service
- `POST /zalo/order` - Create Zalo service order
- `GET /zalo/orders` - Get user's Zalo orders (with pagination)
- `GET /admin/zalo/orders` - Get all Zalo orders (admin)
- `PUT /admin/zalo/orders/:id` - Update order status (admin)
- `POST /admin/zalo/services` - Create new service (admin)
- `PUT /admin/zalo/services/:id` - Update service (admin)

### Accounts API (`/api/accounts`)

- `GET /available` - Get available Zalo accounts
- `GET /:id` - Get specific account details
- `POST /purchase` - Purchase Zalo account
- `GET /user-purchases` - Get user's purchase history
- `GET /admin/all` - Get all accounts (admin)
- `POST /admin/create` - Create new account (admin)
- `PUT /admin/:id` - Update account (admin)
- `DELETE /admin/:id` - Delete account (admin)
- `GET /admin/stats` - Get account statistics (admin)

### Recharge API (`/api/recharge`)

- `GET /bank-info` - Get bank account information
- `POST /request` - Create recharge request
- `GET /user-history` - Get user's recharge history
- `GET /:id` - Get specific recharge request
- `GET /admin/all` - Get all recharge requests (admin)
- `PUT /admin/:id/approve` - Approve recharge request (admin)
- `PUT /admin/:id/reject` - Reject recharge request (admin)
- `GET /admin/stats` - Get recharge statistics (admin)

### Orders API (`/api/orders`)

- `GET /user` - Get user's all orders (combined)
- `GET /:id` - Get specific order details

### Dashboard API (`/api/dashboard`)

- `GET /user` - Get user dashboard statistics
- `GET /admin` - Get admin dashboard statistics
- `GET /admin/revenue-chart` - Get revenue chart data
- `GET /admin/user-growth` - Get user growth chart data
- `GET /admin/top-services` - Get top services/accounts

## Database Schema

The database includes the following main tables:

- `users` - User accounts and authentication
- `zalo_services` - Available Zalo services
- `zalo_orders` - Zalo service orders
- `zalo_accounts` - Zalo accounts for sale
- `account_purchases` - Account purchase records
- `recharge_requests` - User recharge requests
- `bank_accounts` - Bank account information

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for password security
- **CORS Protection**: Configured CORS for frontend access
- **Helmet Security**: Security headers middleware
- **Input Validation**: Request validation and sanitization
- **SQL Injection Protection**: Parameterized queries with mysql2

## Error Handling

The API uses consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

## Development

### Project Structure

```
zalo_shop_be/
├── config/
│   └── database.js          # Database configuration
├── middleware/
│   ├── auth.js             # User authentication middleware
│   └── adminAuth.js        # Admin authentication middleware
├── routes/
│   ├── services.js         # Zalo services routes
│   ├── accounts.js         # Account management routes
│   ├── recharge.js         # Recharge system routes
│   ├── orders.js           # Order management routes
│   └── dashboard.js        # Dashboard statistics routes
├── database/
│   └── schema.sql          # Database schema and sample data
├── server.js               # Main server file
├── package.json            # Dependencies and scripts
└── README.md              # This file
```

### Running Tests

```bash
npm test
```

### Code Style

The project follows standard Node.js/Express.js conventions.

## Deployment

1. Set `NODE_ENV=production` in environment variables
2. Use a production database
3. Set a strong JWT secret
4. Configure proper CORS origins
5. Use a process manager like PM2

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions, please contact the development team.
