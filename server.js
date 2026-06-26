/**
 * ============================================
 *  SPA TICKET BOOKING SYSTEM — Server
 * ============================================
 *  Express server with Socket.IO real-time
 *  updates and JSON file-based storage.
 * ============================================
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

// ── App & Server Setup ──────────────────────
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');

// ── Middleware ───────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Spa Services Data ───────────────────────
const SPA_SERVICES = [
  {
    id: 1,
    name: 'Swedish Massage',
    duration: 60,
    price: 89,
    description: 'A classic full-body massage using smooth, flowing strokes to promote deep relaxation and ease muscle tension.',
    image: 'swedish',
    category: 'Massage'
  },
  {
    id: 2,
    name: 'Hot Stone Therapy',
    duration: 75,
    price: 119,
    description: 'Heated volcanic basalt stones placed on key points melt away stress and restore energy flow throughout the body.',
    image: 'hotstone',
    category: 'Massage'
  },
  {
    id: 3,
    name: 'Aromatherapy Facial',
    duration: 45,
    price: 75,
    description: 'A luxurious facial using pure essential oils tailored to your skin type, leaving you radiant and refreshed.',
    image: 'facial',
    category: 'Facial'
  },
  {
    id: 4,
    name: 'Deep Tissue Massage',
    duration: 60,
    price: 99,
    description: 'Targeted deep-pressure techniques to release chronic muscle tension, knots, and areas of discomfort.',
    image: 'deeptissue',
    category: 'Massage'
  },
  {
    id: 5,
    name: "Couple's Retreat",
    duration: 90,
    price: 199,
    description: 'Share a blissful side-by-side massage experience with your partner in our private couples suite.',
    image: 'couples',
    category: 'Premium'
  },
  {
    id: 6,
    name: 'Detox Body Wrap',
    duration: 60,
    price: 109,
    description: 'A purifying full-body wrap using mineral-rich clay and seaweed to draw out toxins and nourish the skin.',
    image: 'bodywrap',
    category: 'Body Treatment'
  }
];

// ── Available Time Slots ────────────────────
const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30'
];

// ── Storage Helpers ─────────────────────────

/**
 * Ensures the data directory and bookings file exist.
 * Creates them with default values if missing.
 */
function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BOOKINGS_FILE)) {
    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

/**
 * Reads all bookings from the JSON file.
 * @returns {Array} Array of booking objects
 */
function readBookings() {
  ensureStorage();
  try {
    const data = fs.readFileSync(BOOKINGS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading bookings:', err.message);
    return [];
  }
}

/**
 * Writes the full bookings array to the JSON file.
 * @param {Array} bookings - Array of booking objects to persist
 */
function writeBookings(bookings) {
  ensureStorage();
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2), 'utf8');
}

// ── Validation Helpers ──────────────────────

/**
 * Validates a booking request body and returns
 * an array of error messages (empty = valid).
 */
function validateBooking(body) {
  const errors = [];

  if (!body.customerName || body.customerName.trim().length < 2) {
    errors.push('Name must be at least 2 characters.');
  }

  if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    errors.push('A valid email address is required.');
  }

  if (!body.phone || !/^[\d\s\-+()]{7,20}$/.test(body.phone)) {
    errors.push('A valid phone number is required.');
  }

  if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    errors.push('A valid date (YYYY-MM-DD) is required.');
  } else {
    const bookingDate = new Date(body.date + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (bookingDate < today) {
      errors.push('Booking date cannot be in the past.');
    }
  }

  if (!body.time || !TIME_SLOTS.includes(body.time)) {
    errors.push('Please select a valid time slot.');
  }

  if (!body.serviceId || !SPA_SERVICES.find(s => s.id === Number(body.serviceId))) {
    errors.push('Please select a valid spa service.');
  }

  return errors;
}

// ── API Routes ──────────────────────────────

/**
 * GET /api/services
 * Returns all available spa services/packages.
 */
app.get('/api/services', (req, res) => {
  res.json({ success: true, data: SPA_SERVICES });
});

/**
 * GET /api/slots?date=YYYY-MM-DD&serviceId=N
 * Returns available time slots for a given date and service,
 * filtering out already-booked slots.
 */
app.get('/api/slots', (req, res) => {
  const { date, serviceId } = req.query;

  if (!date || !serviceId) {
    return res.status(400).json({
      success: false,
      message: 'Both "date" and "serviceId" query parameters are required.'
    });
  }

  const bookings = readBookings();
  const bookedSlots = bookings
    .filter(b => b.date === date && b.serviceId === Number(serviceId) && b.status === 'confirmed')
    .map(b => b.time);

  const availableSlots = TIME_SLOTS.map(slot => ({
    time: slot,
    available: !bookedSlots.includes(slot)
  }));

  res.json({ success: true, data: availableSlots });
});

/**
 * POST /api/bookings
 * Creates a new booking after validation and conflict checks.
 * Broadcasts the new booking via Socket.IO.
 */
app.post('/api/bookings', (req, res) => {
  // Validate input
  const errors = validateBooking(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  const bookings = readBookings();
  const serviceId = Number(req.body.serviceId);

  // Check for double-booking conflicts
  const conflict = bookings.find(
    b => b.date === req.body.date &&
         b.time === req.body.time &&
         b.serviceId === serviceId &&
         b.status === 'confirmed'
  );

  if (conflict) {
    return res.status(409).json({
      success: false,
      errors: ['This time slot is already booked. Please choose another.']
    });
  }

  // Build booking object
  const service = SPA_SERVICES.find(s => s.id === serviceId);
  const booking = {
    id: uuidv4(),
    customerName: req.body.customerName.trim(),
    email: req.body.email.trim().toLowerCase(),
    phone: req.body.phone.trim(),
    date: req.body.date,
    time: req.body.time,
    serviceId: serviceId,
    serviceName: service.name,
    servicePrice: service.price,
    serviceDuration: service.duration,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    notes: req.body.notes ? req.body.notes.trim() : ''
  };

  // Persist
  bookings.push(booking);
  writeBookings(bookings);

  // Broadcast to all connected clients
  io.emit('booking:new', booking);

  console.log(`✅ New booking: ${booking.customerName} — ${booking.serviceName} on ${booking.date} at ${booking.time}`);

  res.status(201).json({ success: true, data: booking });
});

/**
 * GET /api/bookings
 * Returns all bookings, sorted newest first.
 * Supports optional ?status=confirmed|cancelled filter.
 */
app.get('/api/bookings', (req, res) => {
  let bookings = readBookings();

  // Optional status filter
  if (req.query.status) {
    bookings = bookings.filter(b => b.status === req.query.status);
  }

  // Sort newest first
  bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ success: true, data: bookings });
});

/**
 * DELETE /api/bookings/:id
 * Cancels a booking by setting its status to "cancelled".
 * Broadcasts the cancellation via Socket.IO.
 */
app.delete('/api/bookings/:id', (req, res) => {
  const bookings = readBookings();
  const index = bookings.findIndex(b => b.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found.'
    });
  }

  bookings[index].status = 'cancelled';
  bookings[index].cancelledAt = new Date().toISOString();
  writeBookings(bookings);

  // Broadcast cancellation
  io.emit('booking:cancelled', bookings[index]);

  console.log(`❌ Booking cancelled: ${bookings[index].customerName} — ${bookings[index].serviceName}`);

  res.json({ success: true, data: bookings[index] });
});

/**
 * GET /api/stats
 * Returns aggregate statistics for the admin dashboard.
 */
app.get('/api/stats', (req, res) => {
  const bookings = readBookings();
  const confirmed = bookings.filter(b => b.status === 'confirmed');

  const today = new Date().toISOString().split('T')[0];
  const todayBookings = confirmed.filter(b => b.date === today);

  // Revenue calculation
  const totalRevenue = confirmed.reduce((sum, b) => sum + (b.servicePrice || 0), 0);

  // Most popular service
  const serviceCounts = {};
  confirmed.forEach(b => {
    serviceCounts[b.serviceName] = (serviceCounts[b.serviceName] || 0) + 1;
  });
  const popularService = Object.entries(serviceCounts)
    .sort((a, b) => b[1] - a[1])[0];

  res.json({
    success: true,
    data: {
      totalBookings: confirmed.length,
      todayBookings: todayBookings.length,
      totalRevenue,
      popularService: popularService ? { name: popularService[0], count: popularService[1] } : null,
      cancelledCount: bookings.filter(b => b.status === 'cancelled').length
    }
  });
});

// ── Socket.IO Connection Handling ───────────
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// ── Start Server ────────────────────────────
ensureStorage();
server.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║    🧖  SPA TICKET BOOKING SYSTEM            ║');
  console.log('║──────────────────────────────────────────────║');
  console.log(`║    Server running on http://localhost:${PORT}   ║`);
  console.log('║                                              ║');
  console.log('║    📋 Booking Page:  /                       ║');
  console.log('║    🔧 Admin Panel:   /admin.html             ║');
  console.log('║    📡 API Base:      /api/                   ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
});
