# 🍽️ Plateful — Comprehensive Project Documentation

Plateful is a modern, location-based surplus food rescue platform that connects eco-conscious consumers with local restaurants, bakeries, and supermarkets to rescue unsold food. By facilitating the sale of standard surplus meals, curated "Surprise Boxes", and "Near-Expiry" items at significant discounts, Plateful combats food waste, reduces carbon emissions, and recovers revenue for local merchants.

---

## 📋 Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Database Schema & Data Model](#2-database-schema--data-model)
3. [Key Modules & Platform Features](#3-key-modules--platform-features)
4. [Backend Business Logic & Schedulers](#4-backend-business-logic--schedulers)
5. [End-to-End Workflows & Data Flows](#5-end-to-end-workflows--data-flows)
6. [API Endpoints Reference](#6-api-endpoints-reference)
7. [Local Environment & Docker Setup](#7-local-environment--docker-setup)
8. [Troubleshooting & FAQs](#8-troubleshooting--faqs)

---

## 1. System Architecture

Plateful employs a modern, three-tier architecture designed for fast response times, decoupling of services, and geographic query capabilities.

```mermaid
graph TD
    User([Customer / Vendor / Admin]) -->|Next.js 14 App| Frontend[Frontend - Vercel]
    Frontend -->|REST APIs + JWT| Gateway[Spring Boot 3.2 Backend]
    Gateway -->|Spring Security & JWT Filter| Security[Security Interceptor]
    Gateway -->|JPA / Hibernate Queries| Database[(Supabase PostgreSQL + PostGIS)]
    Frontend -->|Real-time Subscriptions| Database
    Gateway -->|REST Calls| Razorpay[Razorpay Sandbox Gateway]
```

### 1.1 Tech Stack Components
*   **Frontend**: Built with **Next.js 14** (React) using the App Router. Routing, page layout rendering, and client-side interactions are implemented using clean Tailwind CSS, Lucide icons for UI components, and **Recharts** for vendor analytics.
*   **Backend**: Built with **Spring Boot 3.2.x** and running on **Java 21**. It structures business logic using a decoupled Layered Architecture: Controller layer, Service layer, Repository layer (Spring Data JPA), and Entity/Domain models.
*   **Database**: Hosted on **PostgreSQL 15+** via Supabase. It uses the **PostGIS extension** for spatial query optimization. Real-time data sync for browser catalog listings is achieved via **Supabase Realtime Subscriptions**.
*   **External Integrations**:
    *   **Razorpay**: Integrates secure payment processing sandbox checkout.
    *   **Mapbox/Geolocation API**: Used on the frontend to calculate user coordinates.

---

## 2. Database Schema & Data Model

Plateful leverages PostgreSQL schemas along with relational triggers to automate record updates (such as coordinates mapping to physical PostGIS spatial points).

### 2.1 Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| VENDORS : "has profile (VENDOR role)"
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ RATINGS : "gives"
    USERS ||--o{ NOTIFICATIONS : "receives"
    VENDORS ||--o{ FOOD_LISTINGS : "creates"
    VENDORS ||--o{ ORDERS : "receives"
    VENDORS ||--o{ RATINGS : "rated by"
    FOOD_LISTINGS ||--o{ ORDERS : "ordered in"
    ORDERS ||--o| RATINGS : "rated by"
```

### 2.2 Table Definitions

#### `users`
Represents the system-wide accounts for Customers, Vendors, and Admins.
*   `id` (UUID): Primary key, auto-generated.
*   `name` (VARCHAR): User's full name.
*   `email` (VARCHAR): Unique, validated email address.
*   `password_hash` (VARCHAR): Secure BCrypt hashed password.
*   `phone` (VARCHAR): Optional contact number.
*   `role` (ENUM): User roles (`ROLE_CUSTOMER`, `ROLE_VENDOR`, `ROLE_ADMIN`).
*   `latitude` / `longitude` (DOUBLE PRECISION): Coordinates used to locate nearby food listings.
*   `location` (GEOGRAPHY): PostGIS point generated from latitude and longitude.
*   `avatar_url` (VARCHAR): URL to user profile image.

#### `vendors`
Stores merchant details linked to users with the `ROLE_VENDOR` role.
*   `id` (UUID): Primary key.
*   `user_id` (UUID): Unique foreign key mapping to `users(id)`.
*   `restaurant_name` (VARCHAR): Name of the business.
*   `description` (TEXT): Overview of the food vendor.
*   `address` (TEXT): Physical store address.
*   `latitude` / `longitude` (DOUBLE PRECISION): Geolocation coordinates of the shop.
*   `location` (GEOGRAPHY): Spatial PostGIS point for proximity lookups.
*   `verified` (BOOLEAN): Status indicating whether the admin verified the business profile.
*   `rating` (DECIMAL): Dynamic average rating score (0.0 to 5.0).
*   `total_ratings` (INTEGER): Total count of ratings left by customers.

#### `food_listings`
Holds details of surplus food available for sale.
*   `id` (UUID): Primary key.
*   `vendor_id` (UUID): Foreign key mapping to `vendors(id)`.
*   `food_name` (VARCHAR): Title of listing (e.g. "Surprise Box" or specific dish).
*   `description` (TEXT): List of items that may be included, or ingredient allergen alerts.
*   `image_url` (VARCHAR): Direct link to the listing image.
*   `original_price` (DECIMAL): Pre-discount price.
*   `discount_percent` (INTEGER): Discount (0 to 100%).
*   `selling_price` (DECIMAL): Discounted selling price. Automatically computed on save.
*   `quantity_available` (INTEGER): Total stock created.
*   `quantity_sold` (INTEGER): Rescued stock.
*   `category` (VARCHAR): Food type tag (e.g. "Indian", "Bakery", "Dairy").
*   `pickup_start_time` / `pickup_end_time` (TIMESTAMPTZ): Scheduled pickup time window.
*   `is_active` (BOOLEAN): Status flag to show/hide listing.
*   `dynamic_pricing_enabled` (BOOLEAN): Enables automated price drop when close to expiry.
*   `minimum_price` (DECIMAL): Price floor for dynamic price drops.
*   `price_drop_threshold_hours` (INTEGER): Countdown hours before pickup end time to trigger price drop.
*   `listing_type` (VARCHAR): The type of listing (`REGULAR`, `SURPRISE_BOX`, `NEAR_EXPIRY`).
*   `box_value` (DECIMAL): Original retail value of items inside a Surprise Box.
*   `expiry_date` (TIMESTAMPTZ): Specific expiry date for supermarket/grocery items.
*   `brand` (VARCHAR): Brand name (used for Near-Expiry retail items).

#### `orders`
Represents the food reservation and payment invoice.
*   `id` (UUID): Primary key.
*   `user_id` (UUID): Customer who ordered (`users(id)`).
*   `listing_id` (UUID): Food listing ordered (`food_listings(id)`).
*   `vendor_id` (UUID): Vendor fulfilling order (`vendors(id)`).
*   `quantity` (INTEGER): Quantity ordered.
*   `unit_price` (DECIMAL): Unit selling price at purchase time.
*   `total_amount` (DECIMAL): Total price (`quantity * unit_price`).
*   `payment_status` (ENUM): `PENDING`, `PAID`, `FAILED`, `REFUNDED`.
*   `order_status` (ENUM): `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`.
*   `payment_id` (VARCHAR): Razorpay payment transaction identifier.
*   `razorpay_order_id` (VARCHAR): Order reference identifier generated by Razorpay.
*   `razorpay_signature` (VARCHAR): Secure verification signature.
*   `pickup_code` (VARCHAR): A secure, random 6-digit code shared with the customer to verify handover.

#### `impact_metrics`
A singleton table storing overall environmental and financial metrics.
*   `meals_saved` (BIGINT): Aggregate count of food items fully rescued.
*   `co2_saved_kg` (DECIMAL): CO₂ equivalent offset by preventing food waste.
*   `revenue_recovered` (DECIMAL): Cumulative monetary value generated for merchants.
*   `total_orders` (BIGINT): Total platform orders processed.

---

## 3. Key Modules & Platform Features

Plateful is designed around user roles, offering features customized for customers, vendors, and platform administrators.

### 3.1 Consumer Portal (Eco-Consumers)
*   📍 **Geographic Discovery ("Near Me")**: The system requests the user's location via browser APIs. Proximity calculations use the in-memory **Haversine formula** to rank food listings within a configurable radius (e.g., 1km, 5km, 10km) stored in the user's profile.
*   🎒 **Surprise Boxes (Mystery Bags)**: Restaurants pack assorted high-value surplus items (worth e.g., ₹500) into a mystery box sold at a lower price (e.g., ₹199). The UI adapts to hide the specific item names, showing a gift box placeholder and a promotional banner instead.
*   ⏰ **Near-Expiry Goods**: Supermarkets and retail stores list single packaged products approaching their expiry date. The listing displays the brand name, original expiry date, and a countdown timer (e.g., "3h left") to encourage quick rescue.
*   🌱 **Impact Metrics Tracker**: Displays environmental metrics (meals saved and CO₂ prevented) on the customer dashboard.
*   🔢 **Custom Quantities**: Allows customers to order multiple quantities of a single listing directly from the browse catalog.

### 3.2 Vendor Dashboard (Merchants)
*   🍔 **Multi-Listing Wizard**: Vendors can create listings of type `REGULAR`, `SURPRISE_BOX`, or `NEAR_EXPIRY`. The creation form dynamically updates fields based on the selection (e.g., showing `Brand` and `Expiry Date` for near-expiry items, and `Box Value` for surprise boxes).
*   📉 **Dynamic Pricing Engine**: Vendors can enable automated price drops to automatically lower the price to a specified `minimum_price` as the pickup window deadline approaches.
*   📊 **Business Analytics Portal**: An interactive dashboard powered by **Recharts** displaying:
    *   **Revenue & Order Cards**: Summary metrics showing earnings and order counts.
    *   **Daily Earnings Trend Chart**: Interactive line/area charts visualizing performance.
    *   **Date Range Filters**: Allows vendors to filter metrics and charts by specific date ranges.
    *   **Breakdown Table**: A daily transactional ledger detailing dates, order counts, and revenue.
*   🔑 **Handover Verification**: Vendors complete orders by entering the customer's 6-digit pickup code, which validates the status transition and updates metrics.

### 3.3 Admin Console
*   🏢 **Vendor Verification Engine**: Admins review and verify vendor profiles to ensure listings are authentic.
*   📝 **Order Oversight & Analytics**: Provides platform-wide statistics to monitor transactions and impact calculations.

---

## 4. Backend Business Logic & Schedulers

### 4.1 Automated Schedulers (`FoodListingScheduler`)
Spring Boot manages recurring tasks to automate business logic. The scheduler runs every minute (`@Scheduled(fixedRate = 60000)`):

```java
@Scheduled(fixedRate = 60000)
@Transactional
public void processFoodListings() {
    Instant now = Instant.now();
    
    // 1. Process Expiries: Deactivate listings whose pickup window has closed
    List<FoodListing> expiredListings = foodListingRepository.findByIsActiveTrueAndPickupEndTimeBefore(now);
    if (!expiredListings.isEmpty()) {
        expiredListings.forEach(listing -> listing.setIsActive(false));
        foodListingRepository.saveAll(expiredListings);
    }

    // 2. Process Dynamic Pricing: Drop prices to minimum_price close to pickup deadline
    List<FoodListing> eligibleListings = foodListingRepository.findEligibleForDynamicPricing();
    List<FoodListing> listingsToUpdate = eligibleListings.stream()
            .filter(listing -> {
                Instant thresholdTime = listing.getPickupEndTime()
                        .minus(listing.getPriceDropThresholdHours(), ChronoUnit.HOURS);
                return now.isAfter(thresholdTime);
            })
            .peek(listing -> listing.setSellingPrice(listing.getMinimumPrice()))
            .toList();

    if (!listingsToUpdate.isEmpty()) {
        foodListingRepository.saveAll(listingsToUpdate);
    }
}
```

### 4.2 Proximity Projections (Haversine Formula)
To calculate distances without database overhead for small datasets, the service uses the Haversine formula:

$$\Delta d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$

Where $R = 6371\text{ km}$, $\phi$ represents latitude, and $\lambda$ represents longitude. Distances are calculated dynamically and sorted in ascending order.

---

## 5. End-to-End Workflows & Data Flows

### 5.1 Order Reservation & Payment Flow (Razorpay)

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Eco-Consumer
    participant Frontend as Next.js Client
    participant Backend as Spring Boot API
    participant DB as Supabase PostgreSQL
    participant RZP as Razorpay Gateway

    Customer->>Frontend: Click "Order Now" (Select Quantity)
    Frontend->>Backend: POST /api/orders (listingId, quantity)
    Note over Backend: Validate stock & active status
    Backend->>DB: Save Order (Status: PENDING)
    Backend->>RZP: Create payment order details
    RZP-->>Backend: Return razorpay_order_id
    Backend-->>Frontend: Return Order DTO (including razorpay_order_id & 6-digit PIN)
    Frontend->>Customer: Launch Razorpay Checkout Modal
    Customer->>Frontend: Enter test payment credentials & pay
    Frontend->>RZP: Process Transaction
    RZP-->>Frontend: Return payment_id, order_id, & signature
    Frontend->>Backend: PUT /api/orders/{id}/confirm-payment (verification tokens)
    Note over Backend: Verify signature validity
    Backend->>DB: Update Order (Status: CONFIRMED, Paid)
    Backend->>DB: Decrement listing stock
    Backend-->>Frontend: Confirm reservation details
    Frontend->>Customer: Display pickup instructions & 6-digit PIN
```

### 5.2 Order Handover & Completion Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Eco-Consumer
    actor Vendor as Merchant Store
    participant Frontend as Next.js Client
    participant Backend as Spring Boot API
    participant DB as Supabase PostgreSQL
    participant Impact as ImpactService

    Customer->>Vendor: Arrive during pickup window & request items
    Customer->>Vendor: Share secure 6-digit PIN
    Vendor->>Frontend: Enter PIN in order list card
    Frontend->>Backend: PATCH /api/vendor/orders/{id}/verify-pickup (pickupCode)
    Note over Backend: Validate PIN matches order record
    Backend->>DB: Update Order (Status: COMPLETED)
    Backend->>Impact: recordCompletion(qty, revenue)
    Note over Impact: Increment saved meals, CO2 savings (+2.5kg/meal), and revenue
    Impact->>DB: Update impact_metrics
    Backend-->>Frontend: Return completion status
    Frontend->>Vendor: Display checkmark (Delivered)
    Frontend->>Customer: Display impact metrics on dashboard
```

---

## 6. API Endpoints Reference

All endpoints are prefixed with `/api`. Authenticated endpoints require the `Authorization: Bearer <jwt_token>` header.

### 6.1 Authentication (Public)
*   `POST /auth/register`: Create a new user account.
    *   **Body**: `{ name, email, password, phone, role, restaurantName?, address?, latitude?, longitude? }`
*   `POST /auth/login`: Authenticate credentials. Returns a JWT token.
    *   **Body**: `{ email, password }`

### 6.2 Food Listings
*   `GET /foods` (Public): Returns active, in-stock food listings. Can be filtered using optional query parameters (e.g., `?category=Bakery`).
*   `GET /foods/nearby` (Public): Proximity-filtered listings based on geographic coordinates.
    *   **Params**: `lat` (Double), `lng` (Double), `radius` (Double, default: 10km), `category` (String).
*   `GET /foods/{id}` (Public): Fetch details for a specific listing.
*   `GET /foods/type/{listingType}` (Public): Filter listings by type (e.g., `/foods/type/surprise_box`).

### 6.3 Order Management (ROLE_CUSTOMER)
*   `POST /orders`: Reserve a listing.
    *   **Body**: `{ listingId, quantity }`
*   `GET /orders/my`: Retrieve purchase history for the logged-in customer.
*   `PUT /orders/{id}/confirm-payment`: Confirm successful Razorpay payment.
    *   **Body**: `{ paymentId, razorpayOrderId, signature }`
*   `PUT /orders/{id}/cancel`: Cancel a pending or confirmed reservation. Restores listing stock.

### 6.4 Vendor Management (ROLE_VENDOR)
*   `POST /vendor/listings`: Create a new listing.
    *   **Body**: `CreateListingRequest` (supports `listingType`, `boxValue`, `expiryDate`, `brand`).
*   `GET /vendor/listings`: Fetch all listings created by the merchant.
*   `DELETE /vendor/listings/{id}`: Deactivate a listing.
*   `GET /vendor/orders`: Retrieve orders placed for the merchant's listings.
*   `PATCH /vendor/orders/{id}/verify-pickup`: Confirm order handover using the verification PIN.
    *   **Body**: `{ pickupCode }`
*   `GET /vendor/analytics`: Fetch metrics and daily earnings data.

### 6.5 Admin Operations (ROLE_ADMIN)
*   `GET /admin/vendors`: Retrieve all registered vendors.
*   `PUT /admin/vendors/{id}/verify`: Verify a vendor's profile.
*   `GET /admin/orders`: Retrieve all orders across the platform.

### 6.6 Impact Metrics
*   `GET /impact` (Public): Retrieve global platform stats (`meals_saved`, `co2_saved_kg`, `revenue_recovered`).

---

## 7. Local Environment & Docker Setup

For detailed instructions, refer to the [Setup Guide](file:///Users/mac/Desktop/Plateful/docs/SETUP_GUIDE.md). Below is a quick overview of the setup options.

### 7.1 Setup with Docker Compose (Recommended)
Launch the database, Spring Boot API, and Next.js frontend with a single command:

```bash
docker compose up --build
```
*   **Database**: Available at `localhost:5432` (initializes with schema and sample seeds).
*   **Backend API**: Available at `http://localhost:8080/api`.
*   **Frontend**: Available at `http://localhost:3000`.

### 7.2 Manual Installation

#### Database Setup
Create a PostgreSQL user and database:
```bash
psql postgres -c "CREATE ROLE plateful WITH LOGIN PASSWORD 'plateful_secret';"
psql postgres -c "CREATE DATABASE plateful OWNER plateful;"
```

#### Backend Setup
Configure your database credentials in `backend/src/main/resources/application.properties` and run the application:
```bash
cd backend
mvn clean package -DskipTests
java -jar target/plateful-api-1.0.0.jar
```

#### Database Seeding
After starting the backend application (which auto-creates the tables via Hibernate), run the seed script:
```bash
psql -U plateful -d plateful -f database/seed.sql
```

#### Frontend Setup
Create a `frontend/.env.local` file and start the Next.js dev server:
```bash
cd frontend
npm install
npm run dev
```

---

## 8. Troubleshooting & FAQs

### Why is the backend throwing "Connection Refused"?
*   Check that your PostgreSQL database is running. If you are using Docker, run `docker compose ps` to check the database container status.
*   Verify that the JDBC connection URL in `application.properties` matches your local database settings.

### Why is the database showing "relation does not exist" on startup?
*   Spring Boot is configured with `ddl-auto=update` to automatically create tables. Run the Spring Boot backend first to allow Hibernate to generate the database schema before importing the seed data (`seed.sql`).

### How does dynamic pricing work if the listing is purchased?
*   Dynamic pricing drops the price to `minimum_price` once the countdown threshold is reached. If the item is ordered, the transaction completes at the current adjusted price. If the order is cancelled, the stock is restored and the listing continues to use the adjusted price.

### How is the CO₂ impact calculated?
*   Calculations are based on WRAP UK estimates, which estimate **2.5 kg CO₂e** saved per meal rescued. When an order status transitions to `COMPLETED`, the database updates the total carbon offset using the formula:
    
    $$\text{co2\_saved} = \text{quantity} \times 2.5\text{ kg}$$
