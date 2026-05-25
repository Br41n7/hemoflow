const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'blood_bank.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Donors Table
db.exec(`
  CREATE TABLE IF NOT EXISTS donors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    dob DATE NOT NULL,
    gender TEXT,
    blood_type TEXT NOT NULL,
    contact_info TEXT,
    last_donation_date DATE,
    medical_eligibility INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Inventory Table
db.exec(`
  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    blood_type TEXT NOT NULL,
    component_type TEXT NOT NULL, -- Whole Blood, PRBCs, Platelets
    collection_date DATE NOT NULL,
    expiration_date DATE NOT NULL,
    status TEXT DEFAULT 'Available', -- Available, Expired, Fulfilled
    donor_id INTEGER,
    FOREIGN KEY (donor_id) REFERENCES donors(id)
  )
`);

// Requests Table
db.exec(`
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_name TEXT NOT NULL,
    blood_type TEXT NOT NULL,
    units INTEGER NOT NULL,
    urgency TEXT NOT NULL, -- Critical, Urgent, Normal
    status TEXT DEFAULT 'Pending', -- Pending, Fulfilled, Cancelled
    request_date DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Temperature Logs Table
db.exec(`
  CREATE TABLE IF NOT EXISTS temperature_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id TEXT NOT NULL,
    temperature REAL NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

module.exports = db;
