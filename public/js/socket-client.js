/**
 * ============================================
 *  SOCKET CLIENT — Real-time Connection
 * ============================================
 *  Shared Socket.IO client module used by both
 *  the booking page and admin dashboard.
 * ============================================
 */

/**
 * SpaSocket — Manages the Socket.IO connection
 * and provides event registration for real-time updates.
 */
const SpaSocket = (() => {
  let socket = null;
  const listeners = {};

  /**
   * Initialize the Socket.IO connection and
   * set up status indicator updates.
   */
  function init() {
    socket = io();

    // Update connection status indicator in the navbar
    socket.on('connect', () => {
      updateConnectionStatus(true);
      console.log('🔌 Connected to real-time server');
    });

    socket.on('disconnect', () => {
      updateConnectionStatus(false);
      console.log('🔌 Disconnected from server');
    });

    // Forward booking events to registered listeners
    socket.on('booking:new', (booking) => {
      console.log('📡 New booking received:', booking.customerName);
      emit('booking:new', booking);
    });

    socket.on('booking:cancelled', (booking) => {
      console.log('📡 Booking cancelled:', booking.customerName);
      emit('booking:cancelled', booking);
    });
  }

  /**
   * Update the connection status dot and label in the navbar.
   * @param {boolean} connected - Whether the socket is connected
   */
  function updateConnectionStatus(connected) {
    const dot = document.getElementById('connectionDot');
    const status = document.getElementById('connectionStatus');

    if (dot) {
      dot.classList.toggle('connected', connected);
    }

    if (status) {
      const label = status.querySelector('span:not(.connection-dot)');
      if (label) {
        label.textContent = connected ? 'Live' : 'Reconnecting…';
      }
    }
  }

  /**
   * Register a callback for a specific event.
   * @param {string} event - Event name
   * @param {Function} callback - Handler function
   */
  function on(event, callback) {
    if (!listeners[event]) {
      listeners[event] = [];
    }
    listeners[event].push(callback);
  }

  /**
   * Emit a local event to all registered listeners.
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  function emit(event, data) {
    if (listeners[event]) {
      listeners[event].forEach(cb => cb(data));
    }
  }

  return { init, on };
})();

// Auto-initialize when script loads
document.addEventListener('DOMContentLoaded', () => {
  SpaSocket.init();
});

/**
 * Toast — Global toast notification system.
 * Used across booking page and admin dashboard.
 */
const Toast = (() => {
  const TOAST_DURATION = 4000;

  /**
   * Show a toast notification.
   * @param {string} title - Bold title text
   * @param {string} message - Description text
   * @param {'success'|'error'|'info'} type - Toast variant
   */
  function show(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = { success: '✅', error: '❌', info: '📡' };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || '📡'}</span>
      <div class="toast-content">
        <strong>${escapeHtml(title)}</strong>
        <small>${escapeHtml(message)}</small>
      </div>
      <div class="toast-progress"></div>
    `;

    container.appendChild(toast);

    // Auto-remove after duration
    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, TOAST_DURATION);
  }

  /**
   * Escape HTML entities to prevent XSS in toast content.
   * @param {string} str - Raw string
   * @returns {string} Escaped string
   */
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { show };
})();

/**
 * NavToggle — Mobile navigation hamburger menu handler.
 */
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');

  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
    });
  }
});
