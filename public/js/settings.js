// Hospital System Settings Controller (Client-Side)

const SETTINGS_CACHE_KEY = 'aarogyacare_gh_settings_v1';
let currentSettings = {};

// Synchronously apply cached settings on script load to avoid theme/brand flash
(function hydrateCachedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw);
      if (cached && typeof cached === 'object') {
        currentSettings = cached;
        if (cached.theme_variant && cached.theme_variant !== 'emerald') {
          document.documentElement.setAttribute('data-theme', cached.theme_variant);
        }
        if (cached.ui_density === 'compact') {
          document.documentElement.setAttribute('data-density', 'compact');
        }
      }
    }
  } catch (e) {
    // Ignore localStorage unavailability
  }
})();

function saveSettingsCache(settingsObj) {
  try {
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settingsObj || {}));
  } catch (e) {
    // Ignore storage quota errors
  }
}

async function loadHospitalSettings(applyImmediately = true) {
  try {
    const res = await fetch('/api/settings');
    const data = await res.json();
    if (data.success && data.data) {
      currentSettings = data.data.flat || {};
      AppState.settings = currentSettings;
      saveSettingsCache(currentSettings);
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

  // 1. Light-green theme palette preset & UI spacing density
  const theme = s.theme_variant || 'emerald';
  if (theme === 'emerald') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }

  const density = s.ui_density || 'comfortable';
  if (density === 'compact') {
    document.documentElement.setAttribute('data-density', 'compact');
  } else {
    document.documentElement.removeAttribute('data-density');
  }

  // 2. Top Emergency Bar visibility & contact numbers
  const topBar = document.getElementById('top-info-bar');
  if (topBar) {
    topBar.style.display = s.show_emergency_bar === 'false' ? 'none' : 'block';
  }

  const ambText = s.emergency_ambulance || '108 / 112';
  const casText = s.casualty_helpline || '1800-112-999';
  const opdLabel = s.opd_timings_label || 'Mon – Sat (8:00 AM – 8:00 PM)';
  const accreditation = s.accreditation_text || 'NABH Accredited • Ayushman Bharat PM-JAY Partner';

  const topAmbEl = document.getElementById('top-ambulance-links');
  if (topAmbEl) {
    const nums = ambText.split('/').map(n => n.trim()).filter(Boolean);
    topAmbEl.innerHTML = nums.map(n => `<a href="tel:${n.replace(/[^0-9+]/g, '')}">${n}</a>`).join(' / ');
  }

  const topCasEl = document.getElementById('top-casualty-link');
  if (topCasEl) {
    topCasEl.textContent = casText;
    topCasEl.href = `tel:${casText.replace(/[^0-9+]/g, '')}`;
  }
  const topOpdEl = document.getElementById('top-opd-timings');
  if (topOpdEl) topOpdEl.textContent = `⏰ OPD Timings: ${opdLabel}`;

  const topAccEl = document.getElementById('top-accreditation-text');
  if (topAccEl) topAccEl.textContent = `🏛️ ${accreditation}`;

  // 3. Branding across Splash, Navbar, Hero, Home Emergency Banner, Summary & Footer
  const brandName = s.hospital_name || 'AarogyaCare';
  const badgeCode = s.hospital_badge || 'GH';
  const subtitle = s.hospital_subtitle || 'Government & General Hospital • India';
  const campus = s.campus_address || 'District GH Medical Campus, India';
  const email = s.support_email || 'appointments@aarogyacare.in';

  const splashTitleEl = document.getElementById('splash-brand-title');
  if (splashTitleEl) {
    splashTitleEl.innerHTML = `${brandName} <span style="background: var(--primary); color: white; padding: 0.2rem 0.6rem; border-radius: 8px; font-size: 1.5rem; vertical-align: middle;">${badgeCode}</span>`;
  }
  const splashSubEl = document.getElementById('splash-brand-subtitle');
  if (splashSubEl) splashSubEl.textContent = subtitle;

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

  const heroSubEl = document.getElementById('hero-subtitle-text');
  if (heroSubEl && s.hero_subtitle) heroSubEl.textContent = s.hero_subtitle;

  const emergTitleEl = document.getElementById('home-emergency-title');
  if (emergTitleEl && s.emergency_banner_title) emergTitleEl.textContent = s.emergency_banner_title;

  const emergDescEl = document.getElementById('home-emergency-desc');
  if (emergDescEl && s.emergency_banner_desc) emergDescEl.textContent = s.emergency_banner_desc;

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

  const receiptHeaderEl = document.getElementById('receipt-hospital-title');
  if (receiptHeaderEl) receiptHeaderEl.textContent = `${brandName} ${badgeCode} Medical Center`;

  // 4. Booking Constraints, Default State, Currency & Arrival Notice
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
  if (stateSelect && typeof bookingData !== 'undefined' && !bookingData.patientState) {
    stateSelect.value = defaultState;
    const sumState = document.getElementById('sum-state');
    if (sumState) sumState.textContent = defaultState;
  }

  const currency = s.currency_symbol || '₹';
  const admFeeHeader = document.getElementById('adm-fee-header');
  if (admFeeHeader) admFeeHeader.textContent = `Fee (${currency.trim()})`;
  const admDocFeeHeader = document.getElementById('adm-doc-fee-header');
  if (admDocFeeHeader) admDocFeeHeader.textContent = `Fee (${currency.trim()})`;

  const regFee = parseFloat(s.opd_registration_fee || '0') || 0;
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

  if (typeof setupDatePicker === 'function') setupDatePicker();
  if (typeof updateSummaryCard === 'function') updateSummaryCard();

  // 5. Patient Portal & Official Slip Options
  const quickLookupRow = document.getElementById('quick-lookup-row');
  if (quickLookupRow) {
    quickLookupRow.style.display = s.show_quick_lookup_chips === 'false' ? 'none' : 'flex';
  }

  const barcodeEl = document.getElementById('receipt-barcode');
  if (barcodeEl) {
    barcodeEl.style.display = s.show_slip_barcode === 'false' ? 'none' : 'block';
  }

  const arrivalMins = parseInt(s.arrival_buffer_minutes || '15', 10) || 15;
  const slipNoteEl = document.getElementById('receipt-footer-note');
  if (slipNoteEl) {
    if (s.slip_footer_note) {
      slipNoteEl.textContent = s.slip_footer_note.replace(/15 minutes/i, `${arrivalMins} minutes`);
    } else {
      slipNoteEl.textContent = `Please arrive at the hospital reception ${arrivalMins} minutes prior to your consultation time with this reference slip.`;
    }
  }

  // Configure admin auto-refresh interval
  if (typeof configureAdminAutoRefresh === 'function') {
    configureAdminAutoRefresh(s.auto_refresh_admin !== 'false');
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
  setVal('set-hero-subtitle', 'hero_subtitle', '');
  setVal('set-accreditation-text', 'accreditation_text', 'NABH Accredited • Ayushman Bharat PM-JAY Partner');
  setVal('set-emergency-title', 'emergency_banner_title', '24x7 Emergency Trauma & Ambulance Service');
  setVal('set-emergency-desc', 'emergency_banner_desc', '');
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
  setVal('set-ui-density', 'ui_density', 'comfortable');
  setCheck('set-show-splash', 'show_splash_screen', true);
  setVal('set-splash-duration', 'splash_duration_ms', '1800');

  selectThemeSwatch(s.theme_variant || 'emerald', false);

  // Portal & Slip
  setCheck('set-allow-cancel', 'allow_patient_cancellation', true);
  setCheck('set-strict-phone', 'strict_indian_phone', true);
  setCheck('set-quick-chips', 'show_quick_lookup_chips', true);
  setCheck('set-slip-barcode', 'show_slip_barcode', true);
  setCheck('set-auto-refresh-admin', 'auto_refresh_admin', true);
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
    hero_subtitle: getVal('set-hero-subtitle'),
    accreditation_text: getVal('set-accreditation-text'),
    emergency_banner_title: getVal('set-emergency-title'),
    emergency_banner_desc: getVal('set-emergency-desc'),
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
    ui_density: getVal('set-ui-density') || 'comfortable',
    show_splash_screen: getChk('set-show-splash'),
    splash_duration_ms: getVal('set-splash-duration')
  };

  const portal = {
    allow_patient_cancellation: getChk('set-allow-cancel'),
    strict_indian_phone: getChk('set-strict-phone'),
    show_quick_lookup_chips: getChk('set-quick-chips'),
    show_slip_barcode: getChk('set-slip-barcode'),
    auto_refresh_admin: getChk('set-auto-refresh-admin'),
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
    saveSettingsCache(currentSettings);
    applyHospitalSettings(currentSettings);
    populateSettingsForm(currentSettings);

    // Refresh active views so currency/format/room updates reflect immediately
    if (typeof bookingData !== 'undefined' && bookingData.doctorId && bookingData.date && typeof loadDoctorSlots === 'function') {
      loadDoctorSlots(bookingData.doctorId, bookingData.date);
    }
    if (AppState.activeTab === 'doctors' && typeof loadDoctorsView === 'function') {
      loadDoctorsView();
    }
    if (AppState.activeTab === 'admin' && typeof loadAdminDashboard === 'function') {
      loadAdminDashboard();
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
      saveSettingsCache(currentSettings);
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
