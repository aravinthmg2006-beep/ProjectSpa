/**
 * ============================================
 *  ADMIN DASHBOARD — Booking Management
 * ============================================
 *  Handles statistics, bookings table,
 *  search/filter, cancellation, and real-time
 *  updates for the admin panel.
 * ============================================
 */

document.addEventListener('DOMContentLoaded', () => {

  // ── State ─────────────────────────────────
  let allBookings = [];
  let currentFilter = 'all';
  let searchQuery = '';

  // ── DOM References ────────────────────────
  const tableBody = document.getElementById('bookingsTableBody');
  const searchInput = document.getElementById('searchInput');
  const filterGroup = document.getElementById('filterGroup');
  const confirmOverlay = document.getElementById('confirmOverlay');
  const confirmYes = document.getElementById('confirmYes');
  const confirmNo = document.getElementById('confirmNo');
  const confirmMessage = document.getElementById('confirmMessage');

  let cancelTargetId = null;  // ID of booking pending cancellation

  // ══════════════════════════════════════════
  //  LOAD DATA
  // ══════════════════════════════════════════

  /**
   * Fetch all bookings and stats from the API.
   * Called on page load and after mutations.
   */
  async function loadDashboard() {
    await Promise.all([loadStats(), loadBookings()]);
  }

  /**
   * Fetch aggregate statistics and update stat cards.
   */
  async function loadStats() {
    try {
      const res = await fetch('/api/stats');
      const json = await res.json();
      const stats = json.data;

      document.getElementById('statTotalBookings').textContent = stats.totalBookings;
      document.getElementById('statTodayBookings').textContent = stats.todayBookings;
      document.getElementById('statRevenue').textContent = `$${stats.totalRevenue.toLocaleString()}`;
      document.getElementById('statPopularService').textContent =
        stats.popularService ? stats.popularService.name : '—';
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }

  /**
   * Fetch all bookings and render the table.
   */
  async function loadBookings() {
    try {
      const res = await fetch('/api/bookings');
      const json = await res.json();
      allBookings = json.data;
      renderTable();
    } catch (err) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state">
              <div class="empty-icon">⚠️</div>
              <h3>Failed to load bookings</h3>
              <p>Please refresh the page.</p>
            </div>
          </td>
        </tr>
      `;
      console.error('Failed to load bookings:', err);
    }
  }

  // ══════════════════════════════════════════
  //  TABLE RENDERING
  // ══════════════════════════════════════════

  /**
   * Render the bookings table with current
   * search and filter applied.
   */
  function renderTable() {
    const filtered = getFilteredBookings();

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state">
              <div class="empty-icon">📭</div>
              <h3>No bookings found</h3>
              <p>${searchQuery ? 'Try a different search term.' : 'Bookings will appear here once customers start booking.'}</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered.map(booking => {
      // Format date for display
      const dateObj = new Date(booking.date + 'T00:00:00');
      const formattedDate = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const isConfirmed = booking.status === 'confirmed';

      return `
        <tr id="row-${booking.id}">
          <td>
            <strong>${escapeHtml(booking.customerName)}</strong><br>
            <small style="color: var(--color-text-on-dark-muted);">${escapeHtml(booking.email)}</small>
          </td>
          <td>${escapeHtml(booking.serviceName)}</td>
          <td>${formattedDate}</td>
          <td>${booking.time}</td>
          <td>$${booking.servicePrice}</td>
          <td>
            <span class="status-badge ${booking.status}">
              ${booking.status === 'confirmed' ? '● Confirmed' : '○ Cancelled'}
            </span>
          </td>
          <td>
            ${isConfirmed ? `
              <button class="btn-cancel-small" data-id="${booking.id}" data-name="${escapeHtml(booking.customerName)}">
                Cancel
              </button>
            ` : '—'}
          </td>
        </tr>
      `;
    }).join('');

    // Attach cancel button handlers
    tableBody.querySelectorAll('.btn-cancel-small').forEach(btn => {
      btn.addEventListener('click', () => {
        openConfirmDialog(btn.dataset.id, btn.dataset.name);
      });
    });
  }

  /**
   * Apply search and filter to the bookings list.
   * @returns {Array} Filtered bookings
   */
  function getFilteredBookings() {
    let filtered = [...allBookings];

    // Apply status/date filter
    const today = new Date().toISOString().split('T')[0];

    switch (currentFilter) {
      case 'confirmed':
        filtered = filtered.filter(b => b.status === 'confirmed');
        break;
      case 'cancelled':
        filtered = filtered.filter(b => b.status === 'cancelled');
        break;
      case 'today':
        filtered = filtered.filter(b => b.date === today && b.status === 'confirmed');
        break;
    }

    // Apply search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(b =>
        b.customerName.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.serviceName.toLowerCase().includes(q) ||
        b.phone.includes(q)
      );
    }

    return filtered;
  }

  // ══════════════════════════════════════════
  //  SEARCH & FILTER
  // ══════════════════════════════════════════

  // Debounced search input handler
  let searchTimeout;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      searchQuery = searchInput.value.trim();
      renderTable();
    }, 250);
  });

  // Filter button handlers
  filterGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    currentFilter = btn.dataset.filter;

    // Update active state
    filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    renderTable();
  });

  // ══════════════════════════════════════════
  //  BOOKING CANCELLATION
  // ══════════════════════════════════════════

  /**
   * Open the confirmation dialog for cancelling a booking.
   * @param {string} bookingId - UUID of the booking to cancel
   * @param {string} customerName - Name for display in the dialog
   */
  function openConfirmDialog(bookingId, customerName) {
    cancelTargetId = bookingId;
    confirmMessage.textContent = `Are you sure you want to cancel ${customerName}'s booking? This action cannot be undone.`;
    confirmOverlay.classList.add('active');
  }

  /**
   * Close the confirmation dialog.
   */
  function closeConfirmDialog() {
    cancelTargetId = null;
    confirmOverlay.classList.remove('active');
  }

  // Confirm cancel — send DELETE request
  confirmYes.addEventListener('click', async () => {
    if (!cancelTargetId) return;

    confirmYes.textContent = 'Cancelling…';
    confirmYes.disabled = true;

    try {
      const res = await fetch(`/api/bookings/${cancelTargetId}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        Toast.show('Error', 'Failed to cancel booking.', 'error');
      }

      // Reload data (real-time event will also fire)
      await loadDashboard();
      Toast.show('Booking Cancelled', 'The booking has been cancelled successfully.', 'success');

    } catch (err) {
      Toast.show('Connection Error', 'Could not reach the server.', 'error');
      console.error('Cancel error:', err);
    } finally {
      confirmYes.textContent = 'Cancel It';
      confirmYes.disabled = false;
      closeConfirmDialog();
    }
  });

  // Keep Booking button
  confirmNo.addEventListener('click', closeConfirmDialog);

  // Close on overlay click
  confirmOverlay.addEventListener('click', (e) => {
    if (e.target === confirmOverlay) closeConfirmDialog();
  });

  // ══════════════════════════════════════════
  //  REAL-TIME EVENT HANDLERS
  // ══════════════════════════════════════════

  /**
   * When a new booking comes in via Socket.IO,
   * add it to the table with a highlight animation
   * and update statistics.
   */
  SpaSocket.on('booking:new', async (booking) => {
    Toast.show(
      'New Booking! 🎉',
      `${booking.customerName} booked ${booking.serviceName} for ${booking.date} at ${booking.time}`,
      'success'
    );

    // Refresh data from server to ensure consistency
    await loadDashboard();

    // Highlight the new row
    const newRow = document.getElementById(`row-${booking.id}`);
    if (newRow) {
      newRow.classList.add('new-row');
      setTimeout(() => newRow.classList.remove('new-row'), 2000);
    }
  });

  /**
   * When a booking is cancelled via Socket.IO,
   * refresh the table and stats.
   */
  SpaSocket.on('booking:cancelled', async (booking) => {
    await loadDashboard();
  });

  // ══════════════════════════════════════════
  //  UTILITIES
  // ══════════════════════════════════════════

  /**
   * Escape HTML entities to prevent XSS.
   * @param {string} str - Raw string
   * @returns {string} Escaped HTML
   */
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Initialize ────────────────────────────
  loadDashboard();

});
