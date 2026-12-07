# 🍽️ Plateful — Surplus Food Rescue Platform

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.dotjs)](https://nextjs.org/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2-brightgreen?style=flat-square&logo=springboot)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-emerald?style=flat-square&logo=supabase)](https://supabase.com/)

**Plateful** is a state-of-the-art, full-stack surplus food rescue application designed to reduce food waste and connect eco-conscious consumers with local food vendors. By enabling merchants to sell surplus food, near-expiry goods, and curated "Surprise Boxes" at a discount, Plateful creates a win-win for both business owners and consumers.

---

## 🌟 Key Features

### 👤 For Customers (Eco-Consumers)
*   📍 **Geographic "Near Me" Search**: Discover food listings close to your current location, with custom search radius preferences (e.g., 1km, 5km, 10km, etc.) configured in your profile.
*   🎒 **Surprise Boxes & Near-Expiry Items**: Grab curated mystery boxes of surplus food or heavily discounted items reaching their expiry dates.
*   🔢 **Custom Quantities**: Seamlessly order multiple quantities of food items directly from the browse catalog.
*   🔑 **Secure Pickups**: Generate unique 6-digit verification PINs upon ordering, ensuring a secure and verified handover.
*   🌱 **Impact Tracker**: View your positive environmental contribution with real-time tracking of CO2 emission reductions and meals saved.

### 🏪 For Vendors (Merchants)
*   🍔 **Flexible Listings**: Post regular food items, "Surprise Boxes", or "Near-Expiry" goods with details like original price, discounted price, brand names, and pickup timeframes.
*   📈 **Rich Analytics Dashboard**: Track your business performance with an advanced analytics dashboard featuring:
    *   **Total Revenue & Order Count Cards** (All-Time & Date-Filtered)
    *   **Interactive Trend Charts** to visualize daily earnings
    *   **Date Range Filters** ("From" and "To")
    *   **Daily Breakdown Table** for easy exports and bookkeeping
*   🔒 **Secure Verification Flow**: Enter the customer's 6-digit pickup code inside the orders panel to mark items as completed.

---

## 🛠️ Technology Stack

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 14** (React) | Premium UI, routing, and fast load times |
| **Styling** | **Tailwind CSS & Lucide Icons** | Harmonious design and sleek components |
| **Backend** | **Spring Boot 3.2.x** (Java 21/22) | High-performance, robust API service |
| **Security** | **Spring Security & JWT** | Secure authentication and role-based permissions |
| **Database** | **PostgreSQL (Supabase)** | Geolocation queries (PostGIS) and relations |
| **Charts** | **Recharts** | Beautiful and responsive vendor analytics visualization |

---

## 📐 Architecture Overview

```mermaid
graph TD
    User([Customer / Vendor]) -->|Next.js App| Frontend[Frontend - Vercel]
    Frontend -->|REST APIs| Gateway[Spring Boot API - Render / Railway]
    Gateway -->|JWT Authentication| Security[Spring Security Layer]
    Gateway -->|JPA/Hibernate Queries| Database[(Supabase PostgreSQL + PostGIS)]
    Frontend -->|Real-time Subscriptions| Database
```

---

## 🚀 Quick Start

To run Plateful locally or deploy it to production, follow these simplified steps. For comprehensive steps, see the [Setup Guide](file:///Users/mac/Desktop/Plateful/docs/SETUP_GUIDE.md).

### 1. Prerequisites
Ensure you have the following installed on your machine:
*   Java Development Kit (JDK 21 or 22)
*   Maven 3.x
*   Node.js 18+ & npm
*   PostgreSQL 15+ (or a free Supabase project)

### 2. Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Configure your environment variables in a local `.env` file (or pass them inline):
    ```env
    DATABASE_URL=jdbc:postgresql://<host>:<port>/postgres?sslmode=require
    DATABASE_USERNAME=<username>
    DATABASE_PASSWORD=<password>
    JWT_SECRET=<random-secret-at-least-32-bytes>
    RAZORPAY_KEY_ID=<razorpay-key-id>
    RAZORPAY_KEY_SECRET=<razorpay-key-secret>
    ```
3.  Run the Spring Boot application:
    ```bash
    mvn clean spring-boot:run
    ```
    The server will start at `http://localhost:8080/api`.

### 3. Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Create a `.env.local` file and add the backend API URL:
    ```env
    NEXT_PUBLIC_API_URL=http://localhost:8080/api
    ```
3.  Install dependencies and start the development server:
    ```bash
    npm install
    npm run dev
    ```
    Open `http://localhost:3000` in your browser to view the application.

---

## 📁 Repository Structure

```
Plateful/
├── backend/             # Spring Boot source code, Dockerfile, Maven config
│   ├── src/
│   └── pom.xml
├── frontend/            # Next.js 14 source code, Tailwind configuration
│   ├── src/
│   └── package.json
├── database/            # Database schema exports
│   └── schema.sql
├── docs/                # Setup instructions & architectural diagrams
│   ├── ARCHITECTURE.md
│   └── SETUP_GUIDE.md
└── README.md            # Entry point (this file)
```

---

## 📄 Documentation Links
*   ⚙️ **Local Environment Setup**: [docs/SETUP_GUIDE.md](file:///Users/mac/Desktop/Plateful/docs/SETUP_GUIDE.md)
*   🏛️ **Detailed Architecture Design**: [docs/ARCHITECTURE.md](file:///Users/mac/Desktop/Plateful/docs/ARCHITECTURE.md)
*   🌐 **Deployment Guide (Vercel & Railway/Render)**: [artifacts/deployment_guide.md](file:///Users/mac/.gemini/antigravity/brain/60b37a3e-e268-4006-ad1a-9ed62a5c0ed2/artifacts/deployment_guide.md)

---

## 🤝 Contributing
Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**. Please read our contribution guidelines before submitting pull requests.

*Let's combat food waste together, one plate at a time!* 💚
