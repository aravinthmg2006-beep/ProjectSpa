# 🧖 Serenova Spa — Ticket Booking System

A **professional, real-time spa ticket booking system** built with Node.js, Express, Socket.IO, and a premium glassmorphism UI. Book spa treatments online with instant confirmation and live admin dashboard updates.

---

## ✨ Features

### Public Booking Page
- 🎨 Premium spa-themed UI with glassmorphism design
- 📋 Browse 6 curated spa services with pricing & descriptions
- 📅 Multi-step booking flow (Date/Time → Details → Confirm)
- 🕐 Real-time slot availability — booked slots shown as unavailable
- ✅ Instant booking confirmation with animation
- 📱 Fully responsive (mobile, tablet, desktop)

### Admin Dashboard
- 📊 Statistics cards (Total Bookings, Today's Sessions, Revenue, Popular Service)
- 📋 Searchable & filterable bookings table
- ❌ Cancel bookings with confirmation dialog
- 📡 **Real-time updates** — new bookings appear instantly without refresh

### Technical
- 🔌 **Socket.IO** real-time WebSocket connections
- 🛡️ Server-side validation with detailed error messages
- 🚫 Double-booking conflict detection
- 💾 JSON file-based persistent storage (no database setup needed)
- 🧹 Clean, modular, well-commented code

---

## 📁 Project Structure

```
spa-ticket-booking-system/
├── server.js                  # Express server + Socket.IO + REST API
├── package.json               # Dependencies & scripts
├── .gitignore                 # Ignored files (node_modules, data)
├── README.md                  # This file
├── data/
│   ├── .gitkeep               # Keeps the directory in git
│   └── bookings.json          # Auto-created booking storage
└── public/
    ├── index.html             # Main booking page
    ├── admin.html             # Admin dashboard
    ├── css/
    │   └── styles.css         # Complete design system
    └── js/
        ├── app.js             # Booking page logic
        ├── admin.js           # Admin dashboard logic
        └── socket-client.js   # Shared real-time module
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) version **18 or higher**
- npm (comes with Node.js)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/spa-ticket-booking-system.git
   cd spa-ticket-booking-system
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Open in your browser:**
   - 🌐 **Booking Page:** [http://localhost:3000](http://localhost:3000)
   - 🔧 **Admin Panel:** [http://localhost:3000/admin.html](http://localhost:3000/admin.html)

### Development Mode (auto-restart)
```bash
npm run dev
```
This uses `nodemon` to automatically restart the server when you change files.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/services` | List all spa services |
| `GET` | `/api/slots?date=YYYY-MM-DD&serviceId=N` | Available time slots |
| `POST` | `/api/bookings` | Create a new booking |
| `GET` | `/api/bookings` | List all bookings |
| `GET` | `/api/bookings?status=confirmed` | Filter by status |
| `DELETE` | `/api/bookings/:id` | Cancel a booking |
| `GET` | `/api/stats` | Dashboard statistics |

### Create Booking — Request Body
```json
{
  "customerName": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1 555-0123",
  "date": "2025-12-20",
  "time": "10:00",
  "serviceId": 1,
  "notes": "No strong scents please"
}
```

---

## 🔌 Real-time Events (Socket.IO)

| Event | Direction | Payload |
|-------|-----------|---------|
| `booking:new` | Server → Client | Full booking object |
| `booking:cancelled` | Server → Client | Updated booking object |

Open two browser tabs to see real-time updates in action!

---

## 📤 GitHub — Initial Upload

```bash
# Initialize git in the project folder
cd spa-ticket-booking-system
git init

# Add all files
git add .

# Create initial commit
git commit -m "feat: initial spa ticket booking system"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/spa-ticket-booking-system.git

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## 🔄 How to Update & Modify

After making changes to your code:

```bash
# Check what changed
git status

# Stage your changes
git add .

# Commit with a descriptive message
git commit -m "feat: add new spa service"

# Push to GitHub
git push
```

### Common Modifications

**Add a new spa service:**
Edit the `SPA_SERVICES` array in `server.js` and add a matching icon in `public/js/app.js`.

**Change time slots:**
Edit the `TIME_SLOTS` array in `server.js`.

**Modify styling:**
Edit `public/css/styles.css` — all design tokens are defined as CSS custom properties in `:root`.

---

## 🚀 Deployment Options

### Render
1. Push to GitHub
2. Create a new Web Service on [render.com](https://render.com)
3. Connect your GitHub repo
4. Set **Build Command:** `npm install`
5. Set **Start Command:** `npm start`

### Railway
1. Push to GitHub
2. Create a new project on [railway.app](https://railway.app)
3. Deploy from your GitHub repo

### Glitch
1. Import from GitHub on [glitch.com](https://glitch.com)
2. The app will auto-start

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| Node.js | Runtime environment |
| Express | HTTP server & REST API |
| Socket.IO | Real-time WebSocket communication |
| UUID | Unique booking ID generation |
| HTML5/CSS3/JS | Frontend UI |
| JSON File | Persistent data storage |

---

## 📄 License

MIT License — free to use, modify, and distribute.
