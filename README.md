# HotelOps (NexusHotelPOS)

HotelOps is a comprehensive, microservices-based Hotel Point of Sale (POS) and operations management system. It provides role-specific, real-time terminals for waiters, kitchen staff, cashiers, storekeepers, and managers, enabling seamless restaurant and inventory operations.

## 🌟 Key Features

* **Role-Based Workspaces:** Dedicated viewports tailored for different hotel staff roles with strict access boundaries.
* **Offline Resilience:** The Waiter Terminal can continue taking orders when the network is patchy and will automatically sync when connectivity is restored.
* **Real-Time Communication:** WebSockets enable real-time updates for kitchen orders, manager override approvals (discounts/refunds), and payment statuses.
* **Modern UI/UX:** A premium React frontend utilizing glassmorphism aesthetics, dynamic custom toast notifications, smooth animations, and responsive layouts.
* **Distributed Microservices:** Five independent Spring Boot microservices backed by independent PostgreSQL databases.
* **Centralized Stockroom Management:** Track ingredients, recipe compositions, purchase requests, stock transfers, and automated low-stock alerts across multiple property outlets.

---

## 👥 User Roles & Terminals

1. **Waiter (`/waiter`)**: Manage tables, take orders, send tickets to the kitchen, and save offline orders.
2. **Kitchen Display System - KDS (`/kds`)**: View incoming tickets, mark items as cooking, and complete orders.
3. **Cashier (`/cashier`)**: Settle check payments, split bills, print receipts, and request manager overrides for discounts/cancellations.
4. **Manager (`/manager`)**: View real-time revenue metrics, resolve cashier override requests, generate shift Z-Reports, and toggle 86'd (out-of-stock) menu items.
5. **Stockroom / Store Keeper (`/stockroom`)**: Monitor inventory balances, record stock transactions (IN/OUT/WASTE), create purchase orders, and manage recipes.

---

## 🛠️ Tech Stack

### Frontend
* **Framework:** React 18 with Vite
* **Routing:** React Router v6
* **State Management:** React Context API (Auth & Notifications)
* **Styling:** Vanilla CSS (CSS Variables, Flexbox/Grid, Animations, Glassmorphism)
* **Icons:** Lucide-React

### Backend
* **Framework:** Java (Spring Boot 3.4.x)
* **Data Access:** Spring Data JPA / Hibernate
* **Database Migration:** Flyway (in `stockroom-service`)
* **Databases:** PostgreSQL (5 separate instances/schemas)
* **Build Tool:** Maven

---

## 🏗️ Architecture & Project Structure

The project follows a microservices architecture pattern, separating concerns by domain.

```text
NexusHotelPOS/
├── frontend/
│   └── hotelpos-react/          # Vite React frontend application
│       ├── src/
│       │   ├── components/      # Shared components
│       │   ├── context/         # Auth and Toast Notification Contexts
│       │   ├── pages/           # Role-based terminals (Waiter, KDS, Cashier, Manager, Hub)
│       │   └── stockroom/       # Stockroom sub-application
├── backend/
│   ├── cashier-service/         # Handles checkout, receipts, and override requests (Port: 8083)
│   ├── kds-service/             # Kitchen ticket routing and fulfillment (Port: 8082)
│   ├── manager-service/         # Dashboards, approvals, and Z-reports (Port: 8084)
│   ├── stockroom-service/       # Core inventory, ingredients, and recipes (Port: 8080)
│   └── waiter-service/          # Order placement, table management, offline sync (Port: 8081)
└── README.md
```

---

## 🗄️ Database Schema Summary

The system runs on **PostgreSQL** (default port `5433`). Each microservice connects to its own database:

1. **`stockroom_db`**: Tables for `ingredients`, `recipes`, `recipe_ingredients`, `properties`, `users`, and `stock_transactions`. Initialized and seeded automatically via Flyway migrations.
2. **`hotelpos_waiter`**: Tables for `tables`, `orders`, and `order_items`.
3. **`hotelpos_kds`**: Tables for `kitchen_tickets` and status tracking.
4. **`hotelpos_cashier`**: Tables for `payments`, `receipts`, and `override_requests`.
5. **`hotelpos_manager`**: Tables for `shift_reports` and `z_reports`.

*(Note: Spring Data JPA automatically generates schemas for the Waiter, KDS, Cashier, and Manager databases based on Entity definitions).*

---

## 🚀 Setup & Installation

### Prerequisites
* **Java 17+**
* **Node.js 18+**
* **Maven**
* **PostgreSQL** running locally on port `5433` (Username: `postgres`, Password: `root`)

### 1. Database Setup
Create the following empty databases in your local PostgreSQL instance:
```sql
CREATE DATABASE stockroom_db;
CREATE DATABASE hotelpos_waiter;
CREATE DATABASE hotelpos_kds;
CREATE DATABASE hotelpos_cashier;
CREATE DATABASE hotelpos_manager;
```

### 2. Start Backend Microservices
Open separate terminal windows and run the following command inside each service directory (`backend/stockroom-service`, `backend/waiter-service`, etc.):
```bash
mvn spring-boot:run
```
*(The stockroom-service will automatically seed initial data and admin users via Flyway and DataSeeder).*

### 3. Start Frontend UI
Open a terminal in the frontend directory:
```bash
cd frontend/hotelpos-react
npm install
npm run dev
```

### 4. Access the App
Navigate to `http://localhost:5173` in your browser.

---

## 🔌 API Reference (Key Endpoints)

While the system is composed of many endpoints, here are the primary domain integrations:

* **Waiter API (`/api/orders`)**: `POST` to fire new orders to the kitchen; `GET` to retrieve open table checks.
* **Manager API (`/api/manager/approvals/{id}/resolve`)**: `POST` to approve or reject a cashier request.
* **Manager API (`/api/manager/outlets/{id}/z-report`)**: `POST` to close the shift and generate a Z-Report.
* **Cashier API (`/api/cashier/orders/{id}/settle`)**: `POST` to process a payment and close a check.
* **Stockroom API (`/api/stockroom/phase1/inventory/{propertyId}`)**: `GET` to calculate real-time inventory balances from aggregated stock transactions.
