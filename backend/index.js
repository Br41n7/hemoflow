require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const db = require('./db');
const { isDonorEligible, calculateExpirationDate, isExpired } = require('./utils/eligibility');
const { getCompatibleDonors } = require('./utils/matching');
const { validateDonor, validateInventory, validateRequest, validateTempLog } = require('./middleware/validate');
const { writeLimiter, generalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

// Security headers
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

app.use(cors({ origin: FRONTEND_ORIGIN, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type'] }));
app.use(express.json({ limit: '50kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(generalLimiter);

// Health check
app.get('/api/health', (req, res) => {
  let dbStatus = 'ok';
  try { db.prepare('SELECT 1').get(); } catch { dbStatus = 'error'; }
  res.json({ status: dbStatus === 'ok' ? 'healthy' : 'degraded', db: dbStatus, uptime: Math.floor(process.uptime()), timestamp: new Date().toISOString() });
});

// Stats
app.get('/api/stats', (req, res, next) => {
  try {
    const totalDonors = db.prepare('SELECT COUNT(*) as c FROM donors').get().c;
    const totalAvailable = db.prepare("SELECT COUNT(*) as c FROM inventory WHERE status = 'Available'").get().c;
    const pendingRequests = db.prepare("SELECT COUNT(*) as c FROM requests WHERE status = 'Pending'").get().c;
    const expiringSoon = db.prepare("SELECT COUNT(*) as c FROM inventory WHERE status = 'Available' AND julianday(expiration_date) - julianday('now') <= 7").get().c;
    res.json({ totalDonors, totalAvailable, pendingRequests, expiringSoon });
  } catch (err) { next(err); }
});

// ─── DONORS ─────────────────────────────────────────────────────────────────
app.get('/api/donors', (req, res, next) => {
  try {
    const { search, blood_type, page = 1, limit = 50 } = req.query;
    const offset = (Math.max(1, parseInt(page)) - 1) * Math.min(100, parseInt(limit));
    const pageSize = Math.min(100, parseInt(limit));
    let query = 'SELECT * FROM donors WHERE 1=1';
    const params = [];
    if (search) { query += ' AND (full_name LIKE ? OR contact_info LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (blood_type) { query += ' AND blood_type = ?'; params.push(blood_type); }
    const total = db.prepare(query.replace('SELECT *', 'SELECT COUNT(*) as c')).get(...params).c;
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);
    const donors = db.prepare(query).all(...params).map(donor => ({
      ...donor,
      is_eligible: isDonorEligible(donor.last_donation_date) && donor.medical_eligibility === 1,
    }));
    res.json({ data: donors, total, page: parseInt(page), limit: pageSize });
  } catch (err) { next(err); }
});

app.get('/api/donors/:id', (req, res, next) => {
  try {
    const donor = db.prepare('SELECT * FROM donors WHERE id = ?').get(req.params.id);
    if (!donor) return res.status(404).json({ error: 'Donor not found' });
    res.json({ ...donor, is_eligible: isDonorEligible(donor.last_donation_date) && donor.medical_eligibility === 1 });
  } catch (err) { next(err); }
});

app.post('/api/donors', writeLimiter, validateDonor, (req, res, next) => {
  try {
    const { full_name, dob, gender, blood_type, contact_info, last_donation_date, medical_eligibility } = req.body;
    const info = db.prepare(`INSERT INTO donors (full_name, dob, gender, blood_type, contact_info, last_donation_date, medical_eligibility) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(full_name.trim(), dob, gender || 'Other', blood_type, contact_info.trim(), last_donation_date || null, medical_eligibility === false ? 0 : 1);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Donor registered' });
  } catch (err) { next(err); }
});

app.put('/api/donors/:id', writeLimiter, validateDonor, (req, res, next) => {
  try {
    const donor = db.prepare('SELECT id FROM donors WHERE id = ?').get(req.params.id);
    if (!donor) return res.status(404).json({ error: 'Donor not found' });
    const { full_name, dob, gender, blood_type, contact_info, last_donation_date, medical_eligibility } = req.body;
    db.prepare(`UPDATE donors SET full_name=?, dob=?, gender=?, blood_type=?, contact_info=?, last_donation_date=?, medical_eligibility=? WHERE id=?`)
      .run(full_name.trim(), dob, gender || 'Other', blood_type, contact_info.trim(), last_donation_date || null, medical_eligibility === false ? 0 : 1, req.params.id);
    res.json({ message: 'Donor updated' });
  } catch (err) { next(err); }
});

app.delete('/api/donors/:id', writeLimiter, (req, res, next) => {
  try {
    const donor = db.prepare('SELECT id FROM donors WHERE id = ?').get(req.params.id);
    if (!donor) return res.status(404).json({ error: 'Donor not found' });
    db.prepare('UPDATE inventory SET donor_id = NULL WHERE donor_id = ?').run(req.params.id);
    db.prepare('DELETE FROM donors WHERE id = ?').run(req.params.id);
    res.json({ message: 'Donor deleted' });
  } catch (err) { next(err); }
});

// ─── INVENTORY ───────────────────────────────────────────────────────────────
app.get('/api/inventory', (req, res, next) => {
  try {
    const { status, blood_type, component_type, expiring_in_days } = req.query;
    let query = "SELECT * FROM inventory WHERE status != 'Fulfilled'";
    const params = [];
    if (status) { query += ' AND status = ?'; params.push(status); }
    if (blood_type) { query += ' AND blood_type = ?'; params.push(blood_type); }
    if (component_type) { query += ' AND component_type = ?'; params.push(component_type); }
    if (expiring_in_days) { query += " AND julianday(expiration_date) - julianday('now') <= ? AND status = 'Available'"; params.push(parseInt(expiring_in_days)); }
    query += ' ORDER BY expiration_date ASC';
    const inventory = db.prepare(query).all(...params).map(item => {
      if (isExpired(item.expiration_date) && item.status === 'Available') {
        db.prepare("UPDATE inventory SET status = 'Expired' WHERE id = ?").run(item.id);
        return { ...item, status: 'Expired' };
      }
      return item;
    });
    res.json(inventory);
  } catch (err) { next(err); }
});

app.post('/api/inventory', writeLimiter, validateInventory, (req, res, next) => {
  try {
    const { blood_type, component_type, collection_date, donor_id } = req.body;
    const expiration_date = calculateExpirationDate(collection_date, component_type);
    const info = db.prepare(`INSERT INTO inventory (blood_type, component_type, collection_date, expiration_date, donor_id) VALUES (?, ?, ?, ?, ?)`)
      .run(blood_type, component_type, collection_date, expiration_date, donor_id || null);
    if (donor_id) db.prepare('UPDATE donors SET last_donation_date = ? WHERE id = ?').run(collection_date, donor_id);
    res.status(201).json({ id: info.lastInsertRowid, expiration_date });
  } catch (err) { next(err); }
});

app.patch('/api/inventory/:id/status', writeLimiter, (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Available', 'Expired', 'Quarantine'];
    if (!allowed.includes(status)) return res.status(422).json({ error: `status must be one of: ${allowed.join(', ')}` });
    const item = db.prepare('SELECT id FROM inventory WHERE id = ?').get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Inventory item not found' });
    db.prepare('UPDATE inventory SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ message: 'Status updated' });
  } catch (err) { next(err); }
});

// ─── REQUESTS ────────────────────────────────────────────────────────────────
app.get('/api/requests', (req, res, next) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM requests';
    const params = [];
    if (status) { query += ' WHERE status = ?'; params.push(status); }
    query += " ORDER BY CASE urgency WHEN 'Critical' THEN 1 WHEN 'Urgent' THEN 2 ELSE 3 END, request_date DESC";
    res.json(db.prepare(query).all(...params));
  } catch (err) { next(err); }
});

app.post('/api/requests', writeLimiter, validateRequest, (req, res, next) => {
  try {
    const { patient_name, blood_type, units, urgency } = req.body;
    const info = db.prepare(`INSERT INTO requests (patient_name, blood_type, units, urgency) VALUES (?, ?, ?, ?)`)
      .run(patient_name.trim(), blood_type, parseInt(units), urgency);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (err) { next(err); }
});

app.post('/api/requests/:id/fulfill', writeLimiter, (req, res, next) => {
  try {
    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (request.status !== 'Pending') return res.status(400).json({ error: `Request is already ${request.status.toLowerCase()}` });

    const compatibleTypes = getCompatibleDonors(request.blood_type);
    const placeholders = compatibleTypes.map(() => '?').join(',');
    const availableBags = db.prepare(`SELECT * FROM inventory WHERE blood_type IN (${placeholders}) AND status = 'Available' ORDER BY expiration_date ASC LIMIT ?`)
      .all(...compatibleTypes, request.units);

    if (availableBags.length < request.units) {
      return res.status(400).json({ error: 'Insufficient compatible inventory', available: availableBags.length, required: request.units });
    }

    db.transaction(() => {
      availableBags.forEach(bag => db.prepare("UPDATE inventory SET status = 'Fulfilled' WHERE id = ?").run(bag.id));
      db.prepare("UPDATE requests SET status = 'Fulfilled' WHERE id = ?").run(req.params.id);
    })();

    res.json({ message: 'Request fulfilled successfully', bags: availableBags });
  } catch (err) { next(err); }
});

app.patch('/api/requests/:id/cancel', writeLimiter, (req, res, next) => {
  try {
    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (request.status !== 'Pending') return res.status(400).json({ error: 'Only pending requests can be cancelled' });
    db.prepare("UPDATE requests SET status = 'Cancelled' WHERE id = ?").run(req.params.id);
    res.json({ message: 'Request cancelled' });
  } catch (err) { next(err); }
});

// ─── TEMPERATURE ─────────────────────────────────────────────────────────────
app.get('/api/temperature', (req, res, next) => {
  try {
    const { unit_id, limit = 50 } = req.query;
    let query = 'SELECT * FROM temperature_logs';
    const params = [];
    if (unit_id) { query += ' WHERE unit_id = ?'; params.push(unit_id); }
    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(Math.min(500, parseInt(limit)));
    res.json(db.prepare(query).all(...params));
  } catch (err) { next(err); }
});

app.post('/api/temperature', writeLimiter, validateTempLog, (req, res, next) => {
  try {
    const { unit_id, temperature } = req.body;
    db.prepare('INSERT INTO temperature_logs (unit_id, temperature) VALUES (?, ?)').run(unit_id.trim(), parseFloat(temperature));
    res.status(201).json({ message: 'Temperature logged' });
  } catch (err) { next(err); }
});

// 404 + error handler
app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }));
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[HemoFlow] Server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
});

module.exports = app;
