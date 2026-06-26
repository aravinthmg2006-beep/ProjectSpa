/**
 * ============================================
 *  SPA BOOKING APP — Main Booking Logic
 * ============================================
 *  Handles service rendering, multi-step booking
 *  modal, form validation, and API interactions
 *  for the public booking page.
 * ============================================
 */

document.addEventListener('DOMContentLoaded', () => {

  // ── Service Icon Mapping ──────────────────
  const SERVICE_ICONS = {
    1: '💆',  // Swedish Massage
    2: '🪨',  // Hot Stone Therapy
    3: '🌸',  // Aromatherapy Facial
    4: '💪',  // Deep Tissue Massage
    5: '💕',  // Couple's Retreat
    6: '🧴',  // Detox Body Wrap
  };

  // ── State ─────────────────────────────────
  let services = [];
  let selectedService = null;
  let selectedDate = '';
  let selectedTime = '';
  let currentStep = 1;

  // ── DOM References ────────────────────────
  const servicesGrid = document.getElementById('servicesGrid');
  const bookingModal = document.getElementById('bookingModal');
  const modalClose = document.getElementById('modalClose');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const btnNext = document.getElementById('btnNext');
  const btnBack = document.getElementById('btnBack');
  const modalFooter = document.getElementById('modalFooter');
  const dateInput = document.getElementById('bookingDate');
  const timeSlotsGrid = document.getElementById('timeSlotsGrid');
  const bookingSummary = document.getElementById('bookingSummary');
  const confirmationId = document.getElementById('confirmationId');

  // ══════════════════════════════════════════
  //  FETCH & RENDER SERVICES
  // ══════════════════════════════════════════

  /**
   * Fetch spa services from the API and render
   * them as interactive cards in the grid.
   */
  async function loadServices() {
    try {
      const res = await fetch('/api/services');
      const json = await res.json();
      services = json.data;
      renderServices();
    } catch (err) {
      servicesGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1;">
          <div class="empty-icon">⚠️</div>
          <h3>Unable to load services</h3>
          <p>Please refresh the page or try again later.</p>
        </div>
      `;
      console.error('Failed to load services:', err);
    }
  }

  /**
   * Render service cards into the grid.
   * Each card has a "Book Now" button that opens
   * the booking modal for that service.
   */
  function renderServices() {
    servicesGrid.innerHTML = services.map(service => `
      <div class="service-card" id="service-card-${service.id}">
        <div class="service-card-icon">${SERVICE_ICONS[service.id] || '✨'}</div>
        <div class="service-card-category">${escapeHtml(service.category)}</div>
        <h3>${escapeHtml(service.name)}</h3>
        <p>${escapeHtml(service.description)}</p>
        <div class="service-card-meta">
          <div class="price">$${service.price}<span>/session</span></div>
          <div class="duration">🕐 ${service.duration} min</div>
        </div>
        <button class="btn-book" data-service-id="${service.id}" id="book-btn-${service.id}">
          Book Now
        </button>
      </div>
    `).join('');

    // Attach click handlers to Book Now buttons
    servicesGrid.querySelectorAll('.btn-book').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.serviceId);
        openBookingModal(id);
      });
    });
  }

  // ══════════════════════════════════════════
  //  BOOKING MODAL CONTROLLER
  // ══════════════════════════════════════════

  /**
   * Open the booking modal for a specific service.
   * Resets the form and sets up Step 1.
   * @param {number} serviceId - The service to book
   */
  function openBookingModal(serviceId) {
    selectedService = services.find(s => s.id === serviceId);
    if (!selectedService) return;

    // Reset state
    selectedDate = '';
    selectedTime = '';
    currentStep = 1;

    // Reset form inputs
    dateInput.value = '';
    document.getElementById('customerName').value = '';
    document.getElementById('customerEmail').value = '';
    document.getElementById('customerPhone').value = '';
    document.getElementById('customerNotes').value = '';
    clearAllErrors();

    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;

    // Set max date to 60 days from now
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 60);
    dateInput.max = maxDate.toISOString().split('T')[0];

    // Reset time slots
    timeSlotsGrid.innerHTML = `
      <p style="grid-column: 1/-1; text-align: center; color: var(--color-text-on-dark-muted); font-size: 0.85rem;">
        Please select a date first
      </p>
    `;

    // Update modal header
    modalTitle.textContent = `Book: ${selectedService.name}`;
    modalSubtitle.textContent = `$${selectedService.price} · ${selectedService.duration} minutes`;

    // Show step 1
    goToStep(1);

    // Show modal
    bookingModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  /**
   * Close the booking modal and restore page scroll.
   */
  function closeBookingModal() {
    bookingModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  // Close modal on overlay click or close button
  modalClose.addEventListener('click', closeBookingModal);
  bookingModal.addEventListener('click', (e) => {
    if (e.target === bookingModal) closeBookingModal();
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bookingModal.classList.contains('active')) {
      closeBookingModal();
    }
  });

  // ══════════════════════════════════════════
  //  MULTI-STEP NAVIGATION
  // ══════════════════════════════════════════

  /**
   * Navigate to a specific step in the booking flow.
   * Updates progress indicators, step visibility,
   * and button labels.
   * @param {number} step - Step number (1–4)
   */
  function goToStep(step) {
    currentStep = step;

    // Update step visibility
    document.querySelectorAll('.booking-step').forEach(el => el.classList.remove('active'));
    document.getElementById(`step${step}`).classList.add('active');

    // Update progress indicators
    document.querySelectorAll('.progress-step').forEach(el => {
      const s = parseInt(el.dataset.step);
      el.classList.remove('active', 'completed');
      if (s === step) el.classList.add('active');
      if (s < step) el.classList.add('completed');
    });

    document.querySelectorAll('.progress-line').forEach((line, i) => {
      line.classList.toggle('completed', i + 1 < step);
    });

    // Update buttons
    btnBack.style.display = (step > 1 && step < 4) ? '' : 'none';

    if (step === 3) {
      btnNext.textContent = '✓ Confirm Booking';
      populateSummary();
    } else if (step === 4) {
      modalFooter.style.display = 'none';
    } else {
      btnNext.textContent = 'Continue →';
      modalFooter.style.display = '';
    }

    btnNext.disabled = false;
  }

  // Next button handler
  btnNext.addEventListener('click', async () => {
    if (currentStep === 1) {
      if (validateStep1()) goToStep(2);
    } else if (currentStep === 2) {
      if (validateStep2()) goToStep(3);
    } else if (currentStep === 3) {
      await submitBooking();
    }
  });

  // Back button handler
  btnBack.addEventListener('click', () => {
    if (currentStep > 1) goToStep(currentStep - 1);
  });

  // ══════════════════════════════════════════
  //  DATE & TIME SLOT HANDLING
  // ══════════════════════════════════════════

  /**
   * When the date input changes, fetch available
   * time slots for the selected date and service.
   */
  dateInput.addEventListener('change', async () => {
    selectedDate = dateInput.value;
    selectedTime = '';

    if (!selectedDate || !selectedService) return;

    // Show loading state
    timeSlotsGrid.innerHTML = '<div class="spinner" style="grid-column:1/-1;"></div>';

    try {
      const res = await fetch(`/api/slots?date=${selectedDate}&serviceId=${selectedService.id}`);
      const json = await res.json();
      renderTimeSlots(json.data);
    } catch (err) {
      timeSlotsGrid.innerHTML = `
        <p style="grid-column:1/-1; text-align:center; color: var(--color-error); font-size:0.85rem;">
          Failed to load time slots. Please try again.
        </p>
      `;
      console.error('Failed to load slots:', err);
    }
  });

  /**
   * Render time slot buttons in the grid.
   * @param {Array} slots - Array of {time, available} objects
   */
  function renderTimeSlots(slots) {
    timeSlotsGrid.innerHTML = slots.map(slot => `
      <button
        class="time-slot ${slot.available ? '' : 'unavailable'}"
        data-time="${slot.time}"
        ${slot.available ? '' : 'disabled'}
        title="${slot.available ? 'Available' : 'Already booked'}"
      >
        ${slot.time}
      </button>
    `).join('');

    // Attach click handlers
    timeSlotsGrid.querySelectorAll('.time-slot:not(.unavailable)').forEach(btn => {
      btn.addEventListener('click', () => {
        // Deselect all
        timeSlotsGrid.querySelectorAll('.time-slot').forEach(b => b.classList.remove('selected'));
        // Select this one
        btn.classList.add('selected');
        selectedTime = btn.dataset.time;
        hideError('timeError');
      });
    });
  }

  // ══════════════════════════════════════════
  //  FORM VALIDATION
  // ══════════════════════════════════════════

  /**
   * Validate Step 1: Date and time must be selected.
   * @returns {boolean} True if valid
   */
  function validateStep1() {
    let valid = true;

    if (!selectedDate) {
      showError('dateError', 'Please select a booking date.');
      valid = false;
    } else {
      hideError('dateError');
    }

    if (!selectedTime) {
      showError('timeError', 'Please select a time slot.');
      valid = false;
    } else {
      hideError('timeError');
    }

    return valid;
  }

  /**
   * Validate Step 2: Customer details form fields.
   * @returns {boolean} True if all fields are valid
   */
  function validateStep2() {
    let valid = true;
    const name = document.getElementById('customerName').value.trim();
    const email = document.getElementById('customerEmail').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();

    // Name validation
    if (name.length < 2) {
      showError('nameError', 'Name must be at least 2 characters.');
      document.getElementById('customerName').classList.add('error');
      valid = false;
    } else {
      hideError('nameError');
      document.getElementById('customerName').classList.remove('error');
    }

    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('emailError', 'Please enter a valid email address.');
      document.getElementById('customerEmail').classList.add('error');
      valid = false;
    } else {
      hideError('emailError');
      document.getElementById('customerEmail').classList.remove('error');
    }

    // Phone validation
    if (!/^[\d\s\-+()]{7,20}$/.test(phone)) {
      showError('phoneError', 'Please enter a valid phone number.');
      document.getElementById('customerPhone').classList.add('error');
      valid = false;
    } else {
      hideError('phoneError');
      document.getElementById('customerPhone').classList.remove('error');
    }

    return valid;
  }

  /**
   * Show a form error message.
   * @param {string} errorId - ID of the error <div>
   * @param {string} message - Error message text
   */
  function showError(errorId, message) {
    const el = document.getElementById(errorId);
    if (el) {
      el.textContent = message;
      el.classList.add('visible');
    }
  }

  /**
   * Hide a form error message.
   * @param {string} errorId - ID of the error <div>
   */
  function hideError(errorId) {
    const el = document.getElementById(errorId);
    if (el) {
      el.textContent = '';
      el.classList.remove('visible');
    }
  }

  /** Clear all form errors. */
  function clearAllErrors() {
    document.querySelectorAll('.form-error').forEach(el => {
      el.textContent = '';
      el.classList.remove('visible');
    });
    document.querySelectorAll('.form-input.error').forEach(el => {
      el.classList.remove('error');
    });
  }

  // Clear field errors on input
  ['customerName', 'customerEmail', 'customerPhone'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      document.getElementById(id).classList.remove('error');
      // Map field to error id
      const errorMap = {
        customerName: 'nameError',
        customerEmail: 'emailError',
        customerPhone: 'phoneError'
      };
      hideError(errorMap[id]);
    });
  });

  // ══════════════════════════════════════════
  //  BOOKING SUMMARY & SUBMISSION
  // ══════════════════════════════════════════

  /**
   * Populate the booking summary in Step 3 with
   * all selected details for user review.
   */
  function populateSummary() {
    const name = document.getElementById('customerName').value.trim();
    const email = document.getElementById('customerEmail').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();
    const notes = document.getElementById('customerNotes').value.trim();

    // Format the date for display
    const dateObj = new Date(selectedDate + 'T00:00:00');
    const formattedDate = dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    bookingSummary.innerHTML = `
      <div class="summary-row">
        <span class="summary-label">Service</span>
        <span class="summary-value">${escapeHtml(selectedService.name)}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Duration</span>
        <span class="summary-value">${selectedService.duration} minutes</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Date</span>
        <span class="summary-value">${formattedDate}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Time</span>
        <span class="summary-value">${selectedTime}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Name</span>
        <span class="summary-value">${escapeHtml(name)}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Email</span>
        <span class="summary-value">${escapeHtml(email)}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Phone</span>
        <span class="summary-value">${escapeHtml(phone)}</span>
      </div>
      ${notes ? `
      <div class="summary-row">
        <span class="summary-label">Notes</span>
        <span class="summary-value">${escapeHtml(notes)}</span>
      </div>` : ''}
      <div class="summary-row">
        <span class="summary-label" style="font-size: 1rem; font-weight: 600; color: var(--color-text-on-dark);">Total</span>
        <span class="summary-value summary-total">$${selectedService.price}</span>
      </div>
    `;
  }

  /**
   * Submit the booking to the API.
   * On success, shows the confirmation step.
   * On failure, displays error toasts.
   */
  async function submitBooking() {
    btnNext.disabled = true;
    btnNext.textContent = 'Booking…';

    const payload = {
      customerName: document.getElementById('customerName').value.trim(),
      email: document.getElementById('customerEmail').value.trim(),
      phone: document.getElementById('customerPhone').value.trim(),
      date: selectedDate,
      time: selectedTime,
      serviceId: selectedService.id,
      notes: document.getElementById('customerNotes').value.trim()
    };

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const json = await res.json();

      if (!res.ok) {
        // Show server-side validation errors
        const errors = json.errors || ['Booking failed. Please try again.'];
        errors.forEach(err => Toast.show('Booking Error', err, 'error'));
        btnNext.disabled = false;
        btnNext.textContent = '✓ Confirm Booking';
        return;
      }

      // Success — show confirmation
      const shortId = json.data.id.split('-')[0].toUpperCase();
      confirmationId.textContent = `Booking ID: #${shortId}`;

      Toast.show('Booking Confirmed!', `${selectedService.name} on ${selectedDate} at ${selectedTime}`, 'success');

      goToStep(4);

    } catch (err) {
      Toast.show('Connection Error', 'Could not reach the server. Please try again.', 'error');
      btnNext.disabled = false;
      btnNext.textContent = '✓ Confirm Booking';
      console.error('Booking submission error:', err);
    }
  }

  // ══════════════════════════════════════════
  //  REAL-TIME EVENT HANDLERS
  // ══════════════════════════════════════════

  /**
   * When another user makes a booking, show a
   * toast notification so all viewers are aware.
   */
  SpaSocket.on('booking:new', (booking) => {
    // Don't show toast if the modal is on step 4 (user just booked)
    if (bookingModal.classList.contains('active') && currentStep === 4) return;

    Toast.show(
      'New Booking! 🎉',
      `${booking.customerName} just booked ${booking.serviceName}`,
      'info'
    );
  });

  SpaSocket.on('booking:cancelled', (booking) => {
    Toast.show(
      'Booking Cancelled',
      `${booking.customerName}'s ${booking.serviceName} session was cancelled`,
      'error'
    );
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
  loadServices();

});
