# SmartKirana – Grocery Store Management System

SmartKirana is a web-based management system for a single kirana (grocery) store. It provides separate **Admin** and **Staff** access for managing products, inventory, customers, billing, payments, and store reports.

## Features

- JWT authentication and role-based access for Admin and Staff
- Category and product management
- Inventory tracking and low-stock alerts
- Customer management with Udhaar (credit) balances
- Sales and billing with printable bills
- Udhaar payment recording
- Dashboard with daily, monthly, and pending Udhaar reports

## Tech Stack

- **Database:** MongoDB
- **Backend:** Node.js, Express.js, Mongoose
- **Frontend:** React.js with Vite
- **UI:** Bootstrap 5 and Bootstrap Icons
- **Authentication:** JSON Web Tokens (JWT) and bcryptjs
- **HTTP client:** Axios

## Project Folder Structure

```text
smartkirana/
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── App.jsx
│       └── main.jsx
├── postman/
│   └── SmartKirana.postman_collection.json
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── utils/
│   ├── .env.example
│   └── server.js
└── README.md
```

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/moaman1802/smartkirana.git
cd smartkirana
```

### 2. Start MongoDB

Run MongoDB locally at `mongodb://127.0.0.1:27017/smartkirana`, or use a MongoDB Atlas connection URI in the server configuration.

### 3. Set up and start the server

```bash
cd server
npm install
```

Copy `.env.example` to `.env`. In Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Set the values in `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smartkirana
JWT_SECRET=replace_with_a_long_random_secret
ADMIN_NAME=Store Admin
ADMIN_EMAIL=admin@smartkirana.com
ADMIN_PASSWORD=admin123
```

Use your MongoDB Atlas URI for `MONGO_URI` if you are not running MongoDB locally. Start the server:

```bash
npm run dev
```

The backend runs at `http://localhost:5000`.

### 4. Set up and start the client

Open another terminal at the repository root:

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Default Admin Login

On first startup, the server creates an admin account using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `server/.env`, if no admin account already exists.

For a local demonstration, you can use:

- **Email:** `admin@smartkirana.com`
- **Password:** `admin123`

These are example credentials only. Replace them with a strong password and protect your `.env` file. Do not use the example password in production.

## API Endpoints

Protected endpoints require `Authorization: Bearer <token>`. Admin-only endpoints are marked in the final column. API responses use the `{ success, message, data }` format.

| Group | Method | Path | Purpose | Access |
|---|---|---|---|---|
| Auth | POST | `/api/auth/login` | Log in and receive a JWT | Public |
| Auth | GET | `/api/auth/me` | Get the current authenticated user | Authenticated |
| Users | POST | `/api/users` | Create a Staff account | Admin only |
| Users | GET | `/api/users` | List store users | Admin only |
| Users | PUT | `/api/users/:id` | Update a user or account status | Admin only |
| Categories | GET | `/api/categories` | List categories | Authenticated |
| Categories | POST | `/api/categories` | Create a category | Admin only |
| Categories | PUT | `/api/categories/:id` | Update a category | Admin only |
| Categories | DELETE | `/api/categories/:id` | Delete a category | Admin only |
| Products | GET | `/api/products` | List and search products | Authenticated |
| Products | GET | `/api/products/:id` | Get a product | Authenticated |
| Products | GET | `/api/products/low-stock` | List low-stock products | Authenticated |
| Products | POST | `/api/products` | Create a product | Admin only |
| Products | PUT | `/api/products/:id` | Update a product | Admin only |
| Products | PUT | `/api/products/:id/stock` | Update product stock | Admin only |
| Products | DELETE | `/api/products/:id` | Deactivate a product | Admin only |
| Customers | GET | `/api/customers` | List or search customers | Authenticated |
| Customers | GET | `/api/customers/:id` | Get customer details | Authenticated |
| Customers | GET | `/api/customers/:id/bills` | List a customer's bills | Authenticated |
| Customers | POST | `/api/customers` | Create a customer | Authenticated |
| Customers | PUT | `/api/customers/:id` | Update a customer | Authenticated |
| Customers | DELETE | `/api/customers/:id` | Delete a customer | Admin only |
| Bills | GET | `/api/bills` | List bills with filters and pagination | Authenticated |
| Bills | GET | `/api/bills/:id` | Get bill details | Authenticated |
| Bills | POST | `/api/bills` | Create a bill and update stock/balance | Authenticated |
| Payments | GET | `/api/payments` | List recorded payments | Authenticated |
| Payments | POST | `/api/payments` | Record a customer payment | Authenticated |
| Reports | GET | `/api/reports/dashboard` | Get dashboard statistics | Admin only |
| Reports | GET | `/api/reports/daily?date=YYYY-MM-DD` | Get a daily sales report | Admin only |
| Reports | GET | `/api/reports/monthly?month=YYYY-MM` | Get a monthly sales report | Admin only |
| Reports | GET | `/api/reports/udhaar` | Get pending Udhaar balances | Admin only |

## Testing

### Postman collection

The collection is at [`postman/SmartKirana.postman_collection.json`](./postman/SmartKirana.postman_collection.json).

1. In Postman, select **Import** and choose the collection JSON file.
2. Set the collection variables for the admin credentials and resource IDs as needed. The collection includes login and creation requests that save tokens and IDs for later requests.
3. Run the requests in order using **Run** / **Collection Runner**. Failure-test requests are named and expect their documented error responses.

### Automated full-flow API test

Start the backend and MongoDB, then open a separate terminal:

```bash
cd server
npm run test:flow
```

The script uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env` (or the process environment). It creates uniquely named test records, which remain in the database for inspection.
