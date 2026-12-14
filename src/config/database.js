const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const os = require('os');

// Support custom DB_PATH, writable temp directory for serverless (Vercel/AWS), or project root
const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : (process.env.VERCEL || process.env.LAMBDA_TASK_ROOT
      ? path.join(os.tmpdir(), 'hospital.db')
      : path.join(__dirname, '..', '..', 'hospital.db'));

const db = new DatabaseSync(dbPath);

// Enable foreign keys and initialize tables
function initDatabase() {
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      icon TEXT,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      qualification TEXT NOT NULL,
      experience_years INTEGER NOT NULL,
      fee REAL NOT NULL,
      rating REAL DEFAULT 4.8,
      available_days TEXT NOT NULL,
      time_start TEXT NOT NULL,
      time_end TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      avatar_url TEXT,
      opd_room TEXT DEFAULT 'Block A - Room 101',
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_no TEXT NOT NULL UNIQUE,
      doctor_id INTEGER NOT NULL,
      patient_name TEXT NOT NULL,
      patient_age INTEGER NOT NULL,
      patient_gender TEXT NOT NULL,
      patient_phone TEXT NOT NULL,
      patient_email TEXT NOT NULL,
      patient_state TEXT DEFAULT 'Delhi (NCT)',
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      symptoms TEXT,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hospital_settings (
      setting_key TEXT PRIMARY KEY,
      setting_value TEXT NOT NULL,
      category TEXT NOT NULL,
      label TEXT NOT NULL,
      description TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_appointments_date_doc ON appointments (doctor_id, appointment_date);
    CREATE INDEX IF NOT EXISTS idx_appointments_phone ON appointments (patient_phone);
    CREATE INDEX IF NOT EXISTS idx_appointments_ref ON appointments (reference_no);
  `);

  // Safe migrations for existing databases
  try {
    db.exec("ALTER TABLE appointments ADD COLUMN patient_state TEXT DEFAULT 'Delhi (NCT)';");
  } catch (e) {
    // Column already exists
  }

  try {
    db.exec("ALTER TABLE doctors ADD COLUMN opd_room TEXT;");
  } catch (e) {
    // Column already exists
  }
}

initDatabase();

module.exports = db;
