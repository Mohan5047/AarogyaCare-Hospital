// Hospital System Settings Controller (Client-Side)

let currentSettings = {};

async function loadHospitalSettings(applyImmediately = true) {
  try {
    const res = await fetch('/api/settings');
    const data = await res.json();
    if (data.success && data.data) {
      currentSettings = data.data.flat || {};
      AppState.settings = currentSettings;
      if (applyImmediately) {
        applyHospitalSettings(currentSettings);
      }
      populateSettingsForm(currentSettings);
      return currentSettings;
    }
  } catch (err) {
    console.error('Failed to load hospital settings:', err);
  }
  return currentSettings;
}

// Apply all dynamic settings across the live DOM
function applyHospitalSettings(s) {
  if (!s) return;

  // 1. Light-green theme palette preset
  const theme = s.theme_variant || 'emerald';
  if (theme === 'emerald') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }

  // 2. Top Emergency Bar visibility & contact numbers
  const topBar = document.getElementById('top-info-bar');
  if (topBar) {
    topBar.style.display = s.show_emergency_bar === 'false' ? 'none' : 'block';
  }

  const ambText = s.emergency_ambulance || '108 / 112';
  const casText = s.casualty_helpline || '1800-112-999';
  const opdLabel = s.opd_timings_label || 'Mon – Sat (8:00 AM – 8:00 PM)';

  const topCasEl = document.getElementById('top-casualty-link');
  if (topCasEl) {
    topCasEl.textContent = casText;
    topCasEl.href = `tel:${casText.replace(/[^0-9+]/g, '')}`;
  }
  const topOpdEl = document.getElementById('top-opd-timings');
  if (topOpdEl) topOpdEl.textContent = `⏰ OPD Timings: ${opdLabel}`;

  // 3. Branding across Navbar, Hero, Splash, Summary & Footer
  const brandName = s.hospital_name || 'AarogyaCare';
  const badgeCode = s.hospital_badge || 'GH';
  const subtitle = s.hospital_subtitle || 'Government & General Hospital • India';
  const campus = s.campus_address || 'District GH Medical Campus, India';
  const email = s.support_email || 'appointments@aarogyacare.in';

  const navBrandEl = document.getElementById('nav-brand-title');
  if (navBrandEl) {
    navBrandEl.innerHTML = `${brandName} <span style="background: var(--primary); color: white; padding: 0.1rem 0.45rem; border-radius: 6px; font-size: 0.78rem; vertical-align: middle; letter-spacing: 0.05em;">${badgeCode}</span>`;
  }
  const navSubEl = document.getElementById('nav-brand-subtitle');
  if (navSubEl) navSubEl.textContent = subtitle;

  const heroBadgeEl = document.getElementById('hero-badge-text');
  if (heroBadgeEl && s.hero_badge) heroBadgeEl.textContent = s.hero_badge;

  const heroTitleEl = document.getElementById('hero-title-text');
  if (heroTitleEl && s.hero_title) heroTitleEl.textContent = s.hero_title;

  const sumCampusEl = document.getElementById('sum-campus');
  if (sumCampusEl) sumCampusEl.textContent = campus;

  const footerBrandEl = document.getElementById('footer-brand-name');
  if (footerBrandEl) footerBrandEl.textContent = `${brandName} ${badgeCode}`;
  const footerAmbEl = document.getElementById('footer-ambulance');
  if (footerAmbEl) footerAmbEl.textContent = `${ambText} (24x7 Free)`;
  const footerCasEl = document.getElementById('footer-casualty');
  if (footerCasEl) footerCasEl.textContent = `${casText} (Toll-Free)`;
  const footerEmailEl = document.getElementById('footer-email');
  if (footerEmailEl) footerEmailEl.textContent = email;
  const footerCampusEl = document.getElementById('footer-campus');
  if (footerCampusEl) footerCampusEl.textContent = campus;

  // 4. Booking Constraints, Default State & Registration Fee
  const bookingPausedBanner = document.getElementById('booking-paused-banner');
  const submitBookingBtn = document.getElementById('btn-confirm-booking');
  const bookingsAllowed = s.allow_bookings !== 'false';
  if (bookingPausedBanner) {
    bookingPausedBanner.style.display = bookingsAllowed ? 'none' : 'block';
  }
  if (!bookingsAllowed && submitBookingBtn) {
    submitBookingBtn.disabled = true;
  }

  const defaultState = s.default_state || 'Delhi (NCT)';
  const stateSelect = document.getElementById('patient-state');
  if (stateSelect && !bookingData.patientState) {
    stateSelect.value = defaultState;
    const sumState = document.getElementById('sum-state');
    if (sumState) sumState.textContent = defaultState;
  }

  const regFee = parseFloat(s.opd_registration_fee || '0') || 0;
  const currency = s.currency_symbol || '₹';
  const sumRegEl = document.getElementById('sum-reg-fee');
  if (sumRegEl) {
    sumRegEl.textContent = regFee === 0 ? `${currency}0 (Free / Nil)` : `${currency}${regFee}`;
    sumRegEl.style.color = regFee === 0 ? 'var(--success)' : 'var(--primary-dark)';
  }

  const phoneInput = document.getElementById('patient-phone');
  if (phoneInput) {
    if (s.strict_indian_phone === 'false') {
      phoneInput.removeAttribute('pattern');
      phoneInput.removeAttribute('title');
    } else {
      phoneInput.setAttribute('pattern', '[0-9]{10}');
      phoneInput.setAttribute('title', 'Please enter a valid 10-digit Indian phone number');
    }
  }

  // Update date picker bounds if open
  if (typeof setupDatePicker === 'function') {
    setupDatePicker();
  }
  if (typeof updateSummaryCard === 'function') {
    updateSummaryCard();
  }

  // 5. Patient Portal Options
  const quickLookupRow = document.getElementById('quick-lookup-row');
  if (quickLookupRow) {
    quickLookupRow.style.display = s.show_quick_lookup_chips === 'false' ? 'none' : 'flex';
  }

  // 6. Consultation Slip Options
  const barcodeEl = document.getElementById('receipt-barcode');
  if (barcodeEl) {
    barcodeEl.style.display = s.show_slip_barcode === 'false' ? 'none' : 'block';
  }
  const slipNoteEl = document.getElementById('receipt-footer-note');
  if (slipNoteEl && s.slip_footer_note) {
    slipNoteEl.textContent = s.slip_footer_note;
  }
}

// Populate all Settings tab fields
function populateSettingsForm(s) {
  if (!s) return;

  const setVal = (id, key, fallback = '') => {
    const el = document.getElementById(id);
    if (el) el.value = s[key] !== undefined ? s[key] : fallback;
  };
  const setCheck = (id, key, defaultTrue = true) => {
    const el = document.getElementById(id);
    if (el) el.checked = s[key] !== undefined ? s[key] === 'true' : defaultTrue;
  };

  // Branding & Emergency
  setVal('set-hospital-name', 'hospital_name', 'AarogyaCare');
  setVal('set-hospital-badge', 'hospital_badge', 'GH');
  setVal('set-hospital-subtitle', 'hospital_subtitle', 'Government & General Hospital • India');
  setVal('set-hero-badge', 'hero_badge', '');
  setVal('set-hero-title', 'hero_title', '');
  setVal('set-campus-address', 'campus_address', '');
  setVal('set-support-email', 'support_email', '');
  setVal('set-emergency-ambulance', 'emergency_ambulance', '108 / 112');
  setVal('set-casualty-helpline', 'casualty_helpline', '1800-112-999');
  setCheck('set-show-emergency-bar', 'show_emergency_bar', true);

  // Scheduling & Fees
  setVal('set-opd-timings', 'opd_timings_label', 'Mon – Sat (8:00 AM – 8:00 PM)');
  setVal('set-slot-duration', 'slot_duration_minutes', '30');
  setVal('set-advance-days', 'advance_booking_days', '30');
  setVal('set-reg-fee', 'opd_registration_fee', '0');
  setVal('set-arrival-buffer', 'arrival_buffer_minutes', '15');
  setCheck('set-allow-bookings', 'allow_bookings', true);

  // Regional, Language & Theme
  setVal('set-default-state', 'default_state', 'Delhi (NCT)');
  setVal('set-currency-symbol', 'currency_symbol', '₹');
  setVal('set-time-format', 'time_format', '12h');
  setVal('set-language-mode', 'language_mode', 'English Only');
  setVal('set-theme-variant', 'theme_variant', 'emerald');
  setCheck('set-show-splash', 'show_splash_screen', true);
  setVal('set-splash-duration', 'splash_duration_ms', '1800');

  selectThemeSwatch(s.theme_variant || 'emerald', false);

  // Portal & Slip
  setCheck('set-allow-cancel', 'allow_patient_cancellation', true);
  setCheck('set-strict-phone', 'strict_indian_phone', true);
  setCheck('set-quick-chips', 'show_quick_lookup_chips', true);
  setCheck('set-slip-barcode', 'show_slip_barcode', true);
  setVal('set-slip-note', 'slip_footer_note', '');
}

function selectThemeSwatch(themeName, previewNow = true) {
  const hiddenInput = document.getElementById('set-theme-variant');
  if (hiddenInput) hiddenInput.value = themeName;

  document.querySelectorAll('.theme-swatch').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.themeChoice === themeName);
  });

  if (previewNow) {
    if (themeName === 'emerald') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', themeName);
    }
  }
}

function collectSettingsFromForm(category = 'all') {
  const getVal = (id) => document.getElementById(id)?.value ?? '';
  const getChk = (id) => (document.getElementById(id)?.checked ? 'true' : 'false');

  const branding = {
    hospital_name: getVal('set-hospital-name'),
    hospital_badge: getVal('set-hospital-badge'),
    hospital_subtitle: getVal('set-hospital-subtitle'),
    hero_badge: getVal('set-hero-badge'),
    hero_title: getVal('set-hero-title'),
    campus_address: getVal('set-campus-address'),
    support_email: getVal('set-support-email'),
    emergency_ambulance: getVal('set-emergency-ambulance'),
    casualty_helpline: getVal('set-casualty-helpline'),
    show_emergency_bar: getChk('set-show-emergency-bar')
  };

  const scheduling = {
    opd_timings_label: getVal('set-opd-timings'),
    slot_duration_minutes: getVal('set-slot-duration'),
    advance_booking_days: getVal('set-advance-days'),
    opd_registration_fee: getVal('set-reg-fee'),
    arrival_buffer_minutes: getVal('set-arrival-buffer'),
    allow_bookings: getChk('set-allow-bookings')
  };

  const localization = {
    default_state: getVal('set-default-state'),
    currency_symbol: getVal('set-currency-symbol'),
    time_format: getVal('set-time-format'),
    language_mode: 'English Only',
    theme_variant: getVal('set-theme-variant') || 'emerald',
    show_splash_screen: getChk('set-show-splash'),
    splash_duration_ms: getVal('set-splash-duration')
  };

  const portal = {
    allow_patient_cancellation: getChk('set-allow-cancel'),
    strict_indian_phone: getChk('set-strict-phone'),
    show_quick_lookup_chips: getChk('set-quick-chips'),
    show_slip_barcode: getChk('set-slip-barcode'),
    slip_footer_note: getVal('set-slip-note')
  };

  if (category === 'branding') return branding;
  if (category === 'scheduling') return scheduling;
  if (category === 'localization') return localization;
  if (category === 'portal') return portal;

  return { ...branding, ...scheduling, ...localization, ...portal };
}

async function saveSettings(category = 'all') {
  const payload = collectSettingsFromForm(category);

  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: payload })
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      showToast(data.message || 'Failed to save settings', 'error');
      return;
    }

    currentSettings = data.data.flat;
    AppState.settings = currentSettings;
    applyHospitalSettings(currentSettings);
    populateSettingsForm(currentSettings);

    // Refresh active doctor slots if user selected a doctor & date
    if (bookingData && bookingData.doctorId && bookingData.date && typeof loadDoctorSlots === 'function') {
      loadDoctorSlots(bookingData.doctorId, bookingData.date);
    }

    showToast(data.message || 'Settings updated successfully!', 'success');
  } catch (err) {
    showToast('Network error while saving settings', 'error');
  }
}

async function resetAllSettings() {
  if (!confirm('Restore every hospital, scheduling, regional, and portal setting back to factory defaults?')) {
    return;
  }

  try {
    const res = await fetch('/api/settings/reset', { method: 'POST' });
    const data = await res.json();
    if (data.success && data.data) {
      currentSettings = data.data.flat;
      AppState.settings = currentSettings;
      applyHospitalSettings(currentSettings);
      populateSettingsForm(currentSettings);
      showToast('All settings restored to factory defaults', 'info');
    } else {
      showToast(data.message || 'Failed to reset settings', 'error');
    }
  } catch (err) {
    showToast('Network error while resetting settings', 'error');
  }
}
