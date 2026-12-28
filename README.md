# HorizonVacations – Vacation Management System

**Full Stack Web Development – Project 03 (John Bryce)**  
**Developer:** Yehuda Chachamov

## GitHub Repository
- **Repository Link:** [https://github.com/yehuda434/vacation-management-system](https://github.com/yehuda434/vacation-management-system)

---

## Overview
**HorizonVacations** is an end-to-end **TypeScript** web application for discovering, managing, and analyzing vacation packages.

### Key Capabilities
- **Role-Based Access Control (RBAC):**
  - **Guest:** Register, Login, and view the public About page.
  - **Regular User (`user`):** Browse vacation cards sorted chronologically (`start_date ASC`), paginate (9 cards per page), filter by *All*, *Liked by Me*, *Active Now*, or *Upcoming*, toggle Likes, generate **Google Gemini AI** destination itineraries, and query live database insights through the **Backend MCP Server**.
  - **Administrator (`admin`):** Add, edit (including past vacations and optional cover image replacement), and delete vacations (with explicit confirmation modal), view interactive **Likes Analytics Bar Charts**, and export **Excel-ready UTF-8 BOM CSV reports** (`Destination,Likes`). Administrators cannot like or unlike vacations.
- **100% TypeScript Architecture:** Both `Backend/` (Node.js + Express) and `Frontend/` (React + Vite) are written strictly in TypeScript.
- **Model Context Protocol (MCP) Server:** Built in `Backend/src/mcp/` using `@modelcontextprotocol/sdk` and integrated with `@google/genai` (`mcpToTool`) to answer natural-language questions (in English or Hebrew) against live MySQL data.

---

## Project Directory Structure
```text
Yehuda Chachamov/
├── docker-compose.yml                      # Full-stack Docker orchestration
├── .env.example                            # Environment variable template (no secrets)
├── .gitignore                              # Excludes node_modules, dist, .env, OS files
├── README.md
├── Database/
│   └── vacations_db.sql                    # MySQL schema + 15 seeded vacations + demo users
├── Backend/
│   ├── vacations.postman_collection.json   # Complete Postman API Collection
│   ├── uploads/                            # Server-side vacation cover images
│   └── src/                                # Express + TypeScript + MCP Server + Gemini AI
└── Frontend/
    ├── public/                             # Static assets (place developer.jpg here)
    └── src/                                # React + Vite + TypeScript SPA
```

---

## Running with Docker (Recommended – Single Command)

From the project root directory (`Yehuda Chachamov/`):

```bash
# Optional: copy .env.example to .env and add your GEMINI_API_KEY
cp .env.example .env

# Build and start MySQL, Backend API, and Frontend Web App
docker compose up -d --build
```

Once running:
- **Frontend Application:** [http://localhost:3000](http://localhost:3000)
- **Backend REST API:** [http://localhost:4000/api](http://localhost:4000/api)
- **MySQL Database:** `localhost:3306` (`vacations_db` – automatically initialized & seeded from `Database/vacations_db.sql`)

---

## Running Locally for Development

1. **Database:** Import `Database/vacations_db.sql` into your local MySQL 8.0 server (or run `docker compose up -d database`).
2. **Backend:**
   ```bash
   cd Backend
   cp .env.example .env
   # Edit Backend/.env with your DB credentials and optional GEMINI_API_KEY
   npm install
   npm run dev
   ```
3. **Frontend:**
   ```bash
   cd Frontend
   npm install
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173).

---

## Seeded Test Accounts (from `Database/vacations_db.sql`)

| Role | Email | Demo Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@vacations.com` | `123456` |
| **Regular User** | `user@vacations.com` | `123456` |

---

## Postman Collection
Import `Backend/vacations.postman_collection.json` into Postman.  
Running **Login Regular User** or **Login Admin** automatically populates the `{{userToken}}` and `{{adminToken}}` collection variables for all protected endpoints.
