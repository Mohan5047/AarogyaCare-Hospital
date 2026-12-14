const db = require('../config/database');
const { getSettingValue } = require('./settingsController');

// Helper to convert 24hr string "09:00" to minutes from midnight
function timeToMinutes(tStr) {
  const [h, m] = tStr.split(':').map(Number);
  return h * 60 + m;
}

// Helper to convert minutes from midnight to "09:00 AM" or "09:00" format
function minutesToTimeStr(totalMinutes, format = '12h') {
  const h24 = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const mStr = m < 10 ? '0' + m : String(m);
  if (format === '24h') {
    const h24Str = h24 < 10 ? '0' + h24 : String(h24);
    return `${h24Str}:${mStr}`;
  }
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const hStr = h12 < 10 ? '0' + h12 : String(h12);
  return `${hStr}:${mStr} ${ampm}`;
}

exports.getDepartments = (req, res) => {
  try {
    const departments = db.prepare(`
      SELECT d.*, COUNT(doc.id) as doctor_count
      FROM departments d
      LEFT JOIN doctors doc ON d.id = doc.department_id
      GROUP BY d.id
      ORDER BY d.name ASC
    `).all();

    res.json({ success: true, data: departments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDoctors = (req, res) => {
  try {
    const { department_id, search } = req.query;
    let query = `
      SELECT d.*, dept.name as department_name, dept.icon as department_icon
      FROM doctors d
      JOIN departments dept ON d.department_id = dept.id
      WHERE 1=1
    `;
    const params = [];

    if (department_id) {
      query += ' AND d.department_id = ?';
      params.push(department_id);
    }

    if (search) {
      query += ' AND (d.name LIKE ? OR d.specialty LIKE ? OR dept.name LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    query += ' ORDER BY d.rating DESC, d.experience_years DESC';

    const doctors = db.prepare(query).all(...params);
    res.json({ success: true, data: doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDoctorById = (req, res) => {
  try {
    const { id } = req.params;
    const doctor = db.prepare(`
      SELECT d.*, dept.name as department_name, dept.icon as department_icon
      FROM doctors d
      JOIN departments dept ON d.department_id = dept.id
      WHERE d.id = ?
    `).get(id);

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    res.json({ success: true, data: doctor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDoctorSlots = (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ success: false, message: 'Date query parameter is required (YYYY-MM-DD)' });
    }

    const doctor = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Validate date is within configured advance booking window
    const advanceDays = parseInt(getSettingValue('advance_booking_days', '30'), 10) || 30;
    const todayStr = new Date().toISOString().split('T')[0];
    const maxDateStr = new Date(Date.now() + advanceDays * 86400000).toISOString().split('T')[0];
    if (date < todayStr || date > maxDateStr) {
      return res.json({
        success: true,
        data: {
          doctor_id: doctor.id,
          date,
          day_of_week: '',
          is_working_day: false,
          message: `Date ${date} is outside the active booking window (${todayStr} to ${maxDateStr}).`,
          slots: []
        }
      });
    }

    // Check if the doctor is available on this day of week
    const targetDate = new Date(date + 'T00:00:00');
    const daysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDayStr = daysMap[targetDate.getDay()];

    const isAvailableOnDay = doctor.available_days
      .split(',')
      .map(d => d.trim().toLowerCase())
      .includes(currentDayStr.toLowerCase());

    if (!isAvailableOnDay) {
      return res.json({
        success: true,
        data: {
          doctor_id: doctor.id,
          date,
          day_of_week: currentDayStr,
          is_working_day: false,
          message: `${doctor.name} is not available on ${currentDayStr}s. Working days: ${doctor.available_days}`,
          slots: []
        }
      });
    }

    // Generate slots dynamically using configured hospital slot_duration_minutes & time_format
    const slotDuration = parseInt(getSettingValue('slot_duration_minutes', '30'), 10) || 30;
    const timeFormat = getSettingValue('time_format', '12h');
    const startMins = timeToMinutes(doctor.time_start);
    const endMins = timeToMinutes(doctor.time_end);
    const generatedSlots = [];

    for (let m = startMins; m + slotDuration <= endMins; m += slotDuration) {
      generatedSlots.push(minutesToTimeStr(m, timeFormat));
    }

    // Query existing booked slots for this doctor on this date
    const bookedRows = db.prepare(`
      SELECT appointment_time FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND status != 'Cancelled'
    `).all(id, date);

    const bookedTimes = new Set(bookedRows.map(r => r.appointment_time));

    const slotDetails = generatedSlots.map(timeStr => ({
      time: timeStr,
      available: !bookedTimes.has(timeStr)
    }));

    res.json({
      success: true,
      data: {
        doctor_id: doctor.id,
        date,
        day_of_week: currentDayStr,
        is_working_day: true,
        slots: slotDetails
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createDoctor = (req, res) => {
  try {
    const {
      name, department_id, specialty, qualification, experience_years,
      fee, available_days, time_start, time_end, email, phone, avatar_url, opd_room
    } = req.body;

    if (!name || !department_id || !specialty || !qualification || !fee) {
      return res.status(400).json({ success: false, message: 'Missing required doctor fields' });
    }

    const result = db.prepare(`
      INSERT INTO doctors (
        department_id, name, specialty, qualification, experience_years,
        fee, rating, available_days, time_start, time_end, email, phone, avatar_url, opd_room
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      department_id,
      name.trim(),
      specialty.trim(),
      qualification.trim(),
      experience_years || 1,
      parseFloat(fee),
      4.8,
      available_days || 'Mon, Tue, Wed, Thu, Fri',
      time_start || '09:00',
      time_end || '17:00',
      email ? email.trim() : '',
      phone ? phone.trim() : '',
      avatar_url || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      opd_room ? opd_room.trim() : 'Block A - Room 110'
    );

    res.status(201).json({
      success: true,
      message: 'Doctor added successfully',
      data: { id: result.lastInsertRowid }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateDoctor = (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const {
      name, department_id, specialty, qualification, experience_years,
      fee, available_days, time_start, time_end, email, phone, opd_room
    } = req.body;

    db.prepare(`
      UPDATE doctors SET
        name = ?, department_id = ?, specialty = ?, qualification = ?,
        experience_years = ?, fee = ?, available_days = ?, time_start = ?,
        time_end = ?, email = ?, phone = ?, opd_room = ?
      WHERE id = ?
    `).run(
      (name || existing.name).trim(),
      department_id ? parseInt(department_id, 10) : existing.department_id,
      (specialty || existing.specialty).trim(),
      (qualification || existing.qualification).trim(),
      experience_years !== undefined ? parseInt(experience_years, 10) : existing.experience_years,
      fee !== undefined ? parseFloat(fee) : existing.fee,
      (available_days || existing.available_days).trim(),
      time_start || existing.time_start,
      time_end || existing.time_end,
      email !== undefined ? email.trim() : existing.email,
      phone !== undefined ? phone.trim() : existing.phone,
      opd_room !== undefined ? opd_room.trim() : (existing.opd_room || `Block A - Room ${100 + existing.id}`),
      id
    );

    const updated = db.prepare(`
      SELECT d.*, dept.name as department_name
      FROM doctors d
      JOIN departments dept ON d.department_id = dept.id
      WHERE d.id = ?
    `).get(id);

    res.json({
      success: true,
      message: 'Doctor profile & schedule updated successfully',
      data: updated
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteDoctor = (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT id, name FROM doctors WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
    res.json({
      success: true,
      message: `${existing.name} removed from hospital directory`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createDepartment = (req, res) => {
  try {
    const { name, icon, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Department name is required' });
    }

    const dup = db.prepare('SELECT id FROM departments WHERE LOWER(name) = LOWER(?)').get(name.trim());
    if (dup) {
      return res.status(409).json({ success: false, message: 'Department already exists' });
    }

    const result = db.prepare(
      'INSERT INTO departments (name, icon, description) VALUES (?, ?, ?)'
    ).run(name.trim(), icon || 'stethoscope', (description || 'Specialized clinical care unit').trim());

    res.status(201).json({
      success: true,
      message: 'Department added successfully',
      data: { id: result.lastInsertRowid, name: name.trim() }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateDepartment = (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, description } = req.body;
    const existing = db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    if (name && name.trim().toLowerCase() !== existing.name.toLowerCase()) {
      const dup = db.prepare('SELECT id FROM departments WHERE LOWER(name) = LOWER(?) AND id != ?').get(name.trim(), id);
      if (dup) {
        return res.status(409).json({ success: false, message: 'Another department already uses this name' });
      }
    }

    db.prepare('UPDATE departments SET name = ?, icon = ?, description = ? WHERE id = ?').run(
      (name || existing.name).trim(),
      icon || existing.icon || 'stethoscope',
      description !== undefined ? description.trim() : existing.description,
      id
    );

    const updated = db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
    res.json({
      success: true,
      message: 'Department updated successfully',
      data: updated
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteDepartment = (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT id, name FROM departments WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    const docCount = db.prepare('SELECT COUNT(*) as count FROM doctors WHERE department_id = ?').get(id).count;
    if (docCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot remove "${existing.name}" while ${docCount} doctor(s) are assigned to it. Reassign or remove those doctors first.`
      });
    }

    db.prepare('DELETE FROM departments WHERE id = ?').run(id);
    res.json({
      success: true,
      message: `Department "${existing.name}" deleted successfully`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
