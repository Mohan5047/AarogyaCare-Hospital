// Single source of truth for all AarogyaCare GH system settings
const DEFAULT_SETTINGS = [
  // 1. Hospital Identity & Branding
  {
    setting_key: 'hospital_name',
    setting_value: 'AarogyaCare',
    category: 'branding',
    label: 'Hospital Brand Name',
    description: 'Primary hospital title displayed across navbar, splash screen, and consultation slips'
  },
  {
    setting_key: 'hospital_badge',
    setting_value: 'GH',
    category: 'branding',
    label: 'Hospital Short Code (GH)',
    description: 'Short accreditation tag shown next to brand name'
  },
  {
    setting_key: 'hospital_subtitle',
    setting_value: 'Government & General Hospital • India',
    category: 'branding',
    label: 'Hospital Subtitle',
    description: 'Tagline shown under the main brand title'
  },
  {
    setting_key: 'hero_badge',
    setting_value: '🏥 Verified District GH Medical Network Across India',
    category: 'branding',
    label: 'Hero Banner Badge',
    description: 'Top badge inside the home hero banner'
  },
  {
    setting_key: 'hero_title',
    setting_value: 'Book Doctor Consultations at AarogyaCare GH',
    category: 'branding',
    label: 'Home Hero Headline',
    description: 'Main headline displayed on the landing page'
  },
  {
    setting_key: 'hero_subtitle',
    setting_value: 'Skip long GH OPD queues. Consult India\'s leading medical specialists from premier medical institutes (AIIMS, CMC, NIMHANS, PGIMER) at AarogyaCare Government & General Hospital (GH) with live slot availability, instant confirmation slips, and smart tracking.',
    category: 'branding',
    label: 'Home Hero Subtitle',
    description: 'Descriptive overview text below the hero headline'
  },
  {
    setting_key: 'accreditation_text',
    setting_value: 'NABH Accredited • Ayushman Bharat PM-JAY Partner',
    category: 'branding',
    label: 'Accreditation & Certifications',
    description: 'Hospital accreditation strip displayed in the top bar'
  },
  {
    setting_key: 'emergency_banner_title',
    setting_value: '24x7 Emergency Trauma & Ambulance Service',
    category: 'branding',
    label: 'Emergency Banner Title',
    description: 'Headline inside the Home page trauma & ambulance banner'
  },
  {
    setting_key: 'emergency_banner_desc',
    setting_value: 'Immediate medical dispatch, ICUs, and 24-hour casualty support across all District GH medical centers in India.',
    category: 'branding',
    label: 'Emergency Banner Description',
    description: 'Support copy inside the Home page emergency banner'
  },
  {
    setting_key: 'campus_address',
    setting_value: 'District GH Medical Campus, India',
    category: 'branding',
    label: 'Primary Campus Address',
    description: 'Hospital campus displayed on summaries and official receipts'
  },
  {
    setting_key: 'support_email',
    setting_value: 'appointments@aarogyacare.in',
    category: 'branding',
    label: 'Helpdesk Email',
    description: 'Official appointment support email shown in the footer'
  },
  {
    setting_key: 'emergency_ambulance',
    setting_value: '108 / 112',
    category: 'branding',
    label: 'Ambulance Emergency Numbers',
    description: 'Emergency toll-free ambulance numbers in header and banner'
  },
  {
    setting_key: 'casualty_helpline',
    setting_value: '1800-112-999',
    category: 'branding',
    label: 'GH Casualty Desk Helpline',
    description: '24x7 toll-free casualty helpline displayed in the top bar and footer'
  },
  {
    setting_key: 'show_emergency_bar',
    setting_value: 'true',
    category: 'branding',
    label: 'Show Top Emergency Bar',
    description: 'Toggle visibility of the top emergency helpline bar'
  },

  // 2. OPD Scheduling & Consultation Fees
  {
    setting_key: 'opd_timings_label',
    setting_value: 'Mon – Sat (8:00 AM – 8:00 PM)',
    category: 'scheduling',
    label: 'OPD Timings Display',
    description: 'Standard outpatient department operating hours text'
  },
  {
    setting_key: 'slot_duration_minutes',
    setting_value: '30',
    category: 'scheduling',
    label: 'Appointment Slot Duration (Minutes)',
    description: 'Interval length for doctor appointment slots (15, 20, 30, 45, or 60)'
  },
  {
    setting_key: 'advance_booking_days',
    setting_value: '30',
    category: 'scheduling',
    label: 'Advance Booking Window (Days)',
    description: 'Maximum number of days ahead patients can schedule a consultation'
  },
  {
    setting_key: 'opd_registration_fee',
    setting_value: '0',
    category: 'scheduling',
    label: 'GH OPD Registration Fee (₹)',
    description: 'Additional hospital registration surcharge in INR (0 = Free)'
  },
  {
    setting_key: 'arrival_buffer_minutes',
    setting_value: '15',
    category: 'scheduling',
    label: 'Pre-Visit Arrival Notice (Minutes)',
    description: 'How early patients are asked to arrive before their consultation slot'
  },
  {
    setting_key: 'allow_bookings',
    setting_value: 'true',
    category: 'scheduling',
    label: 'Online Slot Booking Active',
    description: 'Master switch to accept or temporarily pause online appointment bookings'
  },

  // 3. Regional, Language & Theme Preferences
  {
    setting_key: 'default_state',
    setting_value: 'Delhi (NCT)',
    category: 'localization',
    label: 'Default State / Union Territory',
    description: 'Pre-selected Indian State or UT in the booking wizard'
  },
  {
    setting_key: 'currency_symbol',
    setting_value: '₹',
    category: 'localization',
    label: 'Currency Symbol',
    description: 'Indian Rupee symbol displayed across fees and revenue KPIs'
  },
  {
    setting_key: 'time_format',
    setting_value: '12h',
    category: 'localization',
    label: 'Slot Time Format',
    description: 'Display appointment times in 12-hour AM/PM or 24-hour format'
  },
  {
    setting_key: 'language_mode',
    setting_value: 'English Only',
    category: 'localization',
    label: 'Interface Language Policy',
    description: 'Standard English medical portal nomenclature across all views'
  },
  {
    setting_key: 'theme_variant',
    setting_value: 'emerald',
    category: 'localization',
    label: 'Light Green Theme Preset',
    description: 'Choose between Medical Emerald, Clinical Teal-Green, or Herbal Sage palettes'
  },
  {
    setting_key: 'ui_density',
    setting_value: 'comfortable',
    category: 'localization',
    label: 'Interface Spacing Density',
    description: 'Comfortable standard layout or compact high-density tables and cards'
  },
  {
    setting_key: 'auto_refresh_admin',
    setting_value: 'true',
    category: 'portal',
    label: 'Auto-Refresh Admin Console (30s)',
    description: 'Automatically sync live appointment statistics and roster every 30 seconds'
  },
  {
    setting_key: 'show_splash_screen',
    setting_value: 'true',
    category: 'localization',
    label: 'Show Startup Splash Screen',
    description: 'Display animated hospital logo & brand splash loader on app open'
  },
  {
    setting_key: 'splash_duration_ms',
    setting_value: '1800',
    category: 'localization',
    label: 'Splash Screen Duration (ms)',
    description: 'Duration before transitioning from splash loader to home page'
  },

  // 4. Patient Portal & Official Slip Options
  {
    setting_key: 'allow_patient_cancellation',
    setting_value: 'true',
    category: 'portal',
    label: 'Allow Patient Self-Cancellation',
    description: 'Permit patients to cancel confirmed bookings directly from My Bookings'
  },
  {
    setting_key: 'strict_indian_phone',
    setting_value: 'true',
    category: 'portal',
    label: 'Enforce 10-Digit Indian Mobile Validation',
    description: 'Require valid 10-digit Indian mobile numbers during booking'
  },
  {
    setting_key: 'show_quick_lookup_chips',
    setting_value: 'true',
    category: 'portal',
    label: 'Show Quick Lookup Demo Chips',
    description: 'Show clickable sample reference IDs in Patient Portal for fast lookup'
  },
  {
    setting_key: 'show_slip_barcode',
    setting_value: 'true',
    category: 'portal',
    label: 'Show Barcode on Consultation Slip',
    description: 'Include hospital verification barcode header on printable OPD slips'
  },
  {
    setting_key: 'slip_footer_note',
    setting_value: 'Please arrive at the hospital reception 15 minutes prior to your consultation time with this reference slip.',
    category: 'portal',
    label: 'Consultation Slip Instructions',
    description: 'Footer instructions printed at the bottom of the patient OPD slip'
  }
];

module.exports = DEFAULT_SETTINGS;
