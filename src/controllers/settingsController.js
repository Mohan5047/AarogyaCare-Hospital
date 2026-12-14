const db = require('../config/database');
const DEFAULT_SETTINGS = require('../config/defaultSettings');

const VALID_SETTING_KEYS = new Set(DEFAULT_SETTINGS.map(s => s.setting_key));

// Helper to build structured settings response
function buildSettingsPayload() {
  const rows = db.prepare(`
    SELECT setting_key, setting_value, category, label, description, updated_at
    FROM hospital_settings
    ORDER BY category ASC, rowid ASC
  `).all();

  const flat = {};
  const grouped = {};

  for (const row of rows) {
    flat[row.setting_key] = row.setting_value;
    if (!grouped[row.category]) {
      grouped[row.category] = [];
    }
    grouped[row.category].push(row);
  }

  return { flat, grouped, items: rows };
}

// Helper for other controllers to read a single setting with fallback
exports.getSettingValue = (key, fallback = '') => {
  try {
    const row = db.prepare('SELECT setting_value FROM hospital_settings WHERE setting_key = ?').get(key);
    return row ? row.setting_value : fallback;
  } catch (err) {
    return fallback;
  }
};

exports.getAllSettings = (req, res) => {
  try {
    res.json({
      success: true,
      data: buildSettingsPayload()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSettings = (req, res) => {
  try {
    const updates = req.body && req.body.settings ? req.body.settings : req.body;

    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid settings payload. Expected an object of key-value pairs.'
      });
    }

    const entries = Object.entries(updates).filter(([key]) => VALID_SETTING_KEYS.has(key));
    if (entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid setting keys provided.'
      });
    }

    // Validate numeric constraints where applicable
    for (const [key, rawVal] of entries) {
      const val = String(rawVal).trim();
      if (key === 'slot_duration_minutes') {
        const mins = parseInt(val, 10);
        if (![15, 20, 30, 45, 60].includes(mins)) {
          return res.status(400).json({ success: false, message: 'Slot duration must be 15, 20, 30, 45, or 60 minutes.' });
        }
      }
      if (key === 'advance_booking_days') {
        const days = parseInt(val, 10);
        if (isNaN(days) || days < 1 || days > 180) {
          return res.status(400).json({ success: false, message: 'Advance booking window must be between 1 and 180 days.' });
        }
      }
      if (key === 'opd_registration_fee') {
        const fee = parseFloat(val);
        if (isNaN(fee) || fee < 0 || fee > 5000) {
          return res.status(400).json({ success: false, message: 'OPD registration fee must be between ₹0 and ₹5000.' });
        }
      }
      if (key === 'splash_duration_ms') {
        const ms = parseInt(val, 10);
        if (isNaN(ms) || ms < 400 || ms > 5000) {
          return res.status(400).json({ success: false, message: 'Splash duration must be between 400ms and 5000ms.' });
        }
      }
      if (key === 'language_mode' && val !== 'English Only') {
        return res.status(400).json({ success: false, message: 'Language mode must remain English Only per system policy.' });
      }
      if (key === 'time_format' && !['12h', '24h'].includes(val)) {
        return res.status(400).json({ success: false, message: 'Time format must be 12h or 24h.' });
      }
      if (key === 'ui_density' && !['comfortable', 'compact'].includes(val)) {
        return res.status(400).json({ success: false, message: 'UI density must be comfortable or compact.' });
      }
    }

    const updateStmt = db.prepare(`
      UPDATE hospital_settings
      SET setting_value = ?, updated_at = datetime('now', 'localtime')
      WHERE setting_key = ?
    `);

    db.exec('BEGIN');
    try {
      for (const [key, rawVal] of entries) {
        updateStmt.run(String(rawVal).trim(), key);
      }
      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    res.json({
      success: true,
      message: `Updated ${entries.length} hospital setting(s) successfully.`,
      data: buildSettingsPayload()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.resetSettings = (req, res) => {
  try {
    const upsertStmt = db.prepare(`
      INSERT INTO hospital_settings (setting_key, setting_value, category, label, description, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now', 'localtime'))
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        category = excluded.category,
        label = excluded.label,
        description = excluded.description,
        updated_at = excluded.updated_at
    `);

    db.exec('BEGIN');
    try {
      for (const s of DEFAULT_SETTINGS) {
        upsertStmt.run(s.setting_key, s.setting_value, s.category, s.label, s.description || '');
      }
      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    res.json({
      success: true,
      message: 'All hospital settings restored to defaults.',
      data: buildSettingsPayload()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
