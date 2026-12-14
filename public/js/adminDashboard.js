// Admin & Doctor Management Dashboard

let adminFilters = {
  search: '',
  status: '',
  date: ''
};

let adminDoctorsCache = [];
let adminDepartmentsCache = [];
let adminAppointmentsCache = [];
let adminRefreshTimer = null;

async function loadAdminDashboard() {
  await Promise.all([
    loadAdminStats(),
    loadAdminAppointments(),
    loadAdminDoctorsTable(),
    loadAdminDepartmentsTable()
  ]);
}

function configureAdminAutoRefresh(enabled) {
  if (adminRefreshTimer) {
    clearInterval(adminRefreshTimer);
    adminRefreshTimer = null;
  }
  if (enabled) {
    adminRefreshTimer = setInterval(() => {
      if (AppState.activeTab === 'admin') {
        loadAdminStats();
        loadAdminAppointments();
      }
    }, 30000);
  }
}

function switchAdminSubtab(subtab) {
  document.querySelectorAll('.admin-subtab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.subtab === subtab);
  });
  document.querySelectorAll('.admin-subpane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `admin-subpane-${subtab}`);
  });
}

// Fetch KPI metrics
async function loadAdminStats() {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    if (data.success) {
      const s = data.data;
      const currency = AppState?.settings?.currency_symbol || '₹';
      document.getElementById('adm-total-appts').textContent = s.totalAppointments || 0;
      document.getElementById('adm-today-appts').textContent = s.todayAppointments || 0;
      document.getElementById('adm-confirmed-appts').textContent = s.confirmedAppointments || 0;
      document.getElementById('adm-completed-appts').textContent = s.completedAppointments || 0;
      document.getElementById('adm-revenue').textContent = `${currency}${(s.totalRevenue || 0).toLocaleString('en-IN')}`;
    }
  } catch (err) {
    console.error('Failed to load admin stats:', err);
  }
}

// Fetch and render appointments list
async function loadAdminAppointments() {
  const tbody = document.getElementById('admin-table-body');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-muted);">Loading appointment records...</td></tr>';

  try {
    const params = new URLSearchParams();
    if (adminFilters.search) params.append('search', adminFilters.search);
    if (adminFilters.status) params.append('status', adminFilters.status);
    if (adminFilters.date) params.append('date', adminFilters.date);

    const res = await fetch(`/api/appointments?${params.toString()}`);
    const data = await res.json();

    if (!data.success || !data.data || data.data.length === 0) {
      adminAppointmentsCache = [];
      tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">No appointment records matching criteria.</td></tr>';
      return;
    }

    adminAppointmentsCache = data.data;
    const currency = AppState?.settings?.currency_symbol || '₹';

    tbody.innerHTML = data.data.map(appt => {
      let statusColor = '#065f46';
      let statusBg = '#d1fae5';
      if (appt.status === 'Completed') { statusColor = '#0369a1'; statusBg = '#e0f2fe'; }
      if (appt.status === 'Cancelled') { statusColor = '#991b1b'; statusBg = '#fee2e2'; }

      return `
        <tr>
          <td>
            <strong style="font-family: monospace; color: var(--primary);">${appt.reference_no}</strong><br>
            <small style="color: var(--text-light);">${appt.created_at ? appt.created_at.split(' ')[0] : ''}</small>
          </td>
          <td>
            <strong>${appt.patient_name}</strong> (${appt.patient_age}y, ${appt.patient_gender})<br>
            <small style="color: var(--text-muted);">${appt.patient_phone} • <span style="color: var(--primary-dark); font-weight: 600;">${appt.patient_state || 'India'}</span></small>
          </td>
          <td>
            <strong>${appt.doctor_name}</strong><br>
            <small style="color: var(--primary-dark); font-weight: 600;">${appt.department_name}</small>
          </td>
          <td>
            <div>📅 ${appt.appointment_date}</div>
            <div style="font-size: 0.82rem; color: var(--secondary); font-weight: 600;">⏰ ${appt.appointment_time}</div>
          </td>
          <td>
            <strong>${currency}${appt.fee}</strong>
          </td>
          <td>
            <select
              class="status-select"
              style="background: ${statusBg}; color: ${statusColor}; border-color: ${statusColor};"
              onchange="changeAppointmentStatus(${appt.id}, this.value)"
            >
              <option value="Confirmed" ${appt.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
              <option value="Completed" ${appt.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Cancelled" ${appt.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td>
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
              <button
                class="btn-table-edit"
                onclick="openRescheduleModal(${appt.id})"
                title="Reschedule date/slot or update notes"
              >
                📅 Edit
              </button>
              <button
                class="btn-cancel-appt"
                style="padding: 0.25rem 0.6rem; font-size: 0.78rem;"
                onclick="adminCancelAppointment(${appt.id})"
                ${appt.status === 'Cancelled' ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ''}
              >
                Cancel
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--danger); padding: 2rem;">Error fetching appointments.</td></tr>';
  }
}

// Change status via dropdown
async function changeAppointmentStatus(id, newStatus) {
  try {
    const res = await fetch(`/api/appointments/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });

    const data = await res.json();
    if (data.success) {
      showToast(`Status updated to ${newStatus}`, 'success');
      loadAdminStats();
      loadAdminAppointments();
    } else {
      showToast(data.message || 'Failed to update status', 'error');
    }
  } catch (err) {
    showToast('Network error while updating status', 'error');
  }
}

// Cancel appointment from admin
async function adminCancelAppointment(id) {
  if (!confirm('Are you sure you want to cancel this appointment?')) return;

  try {
    const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast('Appointment cancelled successfully', 'success');
      loadAdminStats();
      loadAdminAppointments();
    }
  } catch (err) {
    showToast('Failed to cancel appointment', 'error');
  }
}

// Admin filter handlers
function onAdminSearchInput(val) {
  adminFilters.search = val.trim();
  loadAdminAppointments();
}

function onAdminStatusFilter(val) {
  adminFilters.status = val;
  loadAdminAppointments();
}

function onAdminDateFilter(val) {
  adminFilters.date = val;
  loadAdminAppointments();
}

function clearAdminFilters() {
  document.getElementById('admin-search-input').value = '';
  document.getElementById('admin-status-filter').value = '';
  document.getElementById('admin-date-filter').value = '';
  adminFilters = { search: '', status: '', date: '' };
  loadAdminAppointments();
}

// Export / Print current appointments roster to CSV
function exportAdminTable() {
  const tbody = document.getElementById('admin-table-body');
  if (!tbody || tbody.innerText.includes('No appointment records')) {
    showToast('No appointment records to export', 'error');
    return;
  }

  try {
    const rows = Array.from(tbody.querySelectorAll('tr'));
    if (rows.length === 0) {
      showToast('No records available to export', 'error');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Reference No,Patient Name,Phone,State,Doctor,Department,Date,Time,Fee (INR),Status\n';

    rows.forEach(r => {
      const cols = r.querySelectorAll('td');
      if (cols.length >= 6) {
        const ref = cols[0].querySelector('strong')?.textContent || '';
        const patientFull = cols[1].querySelector('strong')?.textContent || '';
        const contactState = cols[1].querySelector('small')?.textContent || '';
        const docName = cols[2].querySelector('strong')?.textContent || '';
        const dept = cols[2].querySelector('small')?.textContent || '';
        const date = cols[3].querySelector('div:first-child')?.textContent?.replace('📅', '').trim() || '';
        const time = cols[3].querySelector('div:last-child')?.textContent?.replace('⏰', '').trim() || '';
        const fee = cols[4].querySelector('strong')?.textContent?.replace('₹', '').trim() || '';
        const status = cols[5].querySelector('select')?.value || '';

        csvContent += `"${ref}","${patientFull}","${contactState}","${docName}","${dept}","${date}","${time}","${fee}","${status}"\n`;
      }
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AarogyaCare_GH_Roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Appointment roster exported to CSV successfully', 'success');
  } catch (err) {
    showToast('Failed to export roster', 'error');
  }
}

// Helper to ensure departments are loaded
async function ensureAdminDepartments() {
  if (!AppState.departments || AppState.departments.length === 0) {
    try {
      const res = await fetch('/api/departments');
      const data = await res.json();
      if (data.success) AppState.departments = data.data;
    } catch (e) {
      console.error('Failed to fetch departments:', e);
    }
  }
  return AppState.departments || [];
}

// Modal: Add New Doctor
async function openAddDoctorModal() {
  const depts = await ensureAdminDepartments();
  const select = document.getElementById('new-doc-dept');
  if (select) {
    select.innerHTML = '<option value="">-- Select Department --</option>';
    depts.forEach(d => {
      select.innerHTML += `<option value="${d.id}">${d.name}</option>`;
    });
  }
  document.getElementById('add-doctor-modal').classList.add('active');
}

function closeAddDoctorModal() {
  document.getElementById('add-doctor-modal').classList.remove('active');
  document.getElementById('add-doctor-form').reset();
}

async function submitNewDoctor(e) {
  e.preventDefault();

  const name = document.getElementById('new-doc-name').value.trim();
  const department_id = document.getElementById('new-doc-dept').value;
  const specialty = document.getElementById('new-doc-specialty').value.trim();
  const qualification = document.getElementById('new-doc-qual').value.trim();
  const experience_years = parseInt(document.getElementById('new-doc-exp').value, 10);
  const fee = parseFloat(document.getElementById('new-doc-fee').value);
  const available_days = document.getElementById('new-doc-days').value.trim();
  const time_start = document.getElementById('new-doc-start').value;
  const time_end = document.getElementById('new-doc-end').value;
  const opd_room = document.getElementById('new-doc-room')?.value.trim() || 'Block A - Room 110';
  const email = document.getElementById('new-doc-email').value.trim();
  const phone = document.getElementById('new-doc-phone').value.trim();

  if (!name || !department_id || !specialty || !qualification || !fee) {
    showToast('Please fill out all required doctor fields', 'error');
    return;
  }

  const payload = {
    name,
    department_id: parseInt(department_id, 10),
    specialty,
    qualification,
    experience_years: experience_years || 5,
    fee,
    available_days: available_days || 'Mon, Tue, Wed, Thu, Fri',
    time_start: time_start || '09:00',
    time_end: time_end || '17:00',
    opd_room,
    email,
    phone
  };

  try {
    const res = await fetch('/api/doctors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.success) {
      showToast('New Doctor successfully added!', 'success');
      closeAddDoctorModal();
      loadAdminStats();
      loadAdminDoctorsTable();
      loadDoctorsView();
    } else {
      showToast(data.message || 'Failed to add doctor', 'error');
    }
  } catch (err) {
    showToast('Network error while saving doctor', 'error');
  }
}

// ==================== MANAGE DOCTORS & SCHEDULES ====================
async function loadAdminDoctorsTable() {
  const tbody = document.getElementById('admin-doctors-tbody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/doctors');
    const data = await res.json();
    if (!data.success) return;

    adminDoctorsCache = data.data || [];
    if (adminDoctorsCache.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:2rem;">No doctors registered.</td></tr>';
      return;
    }

    const currency = AppState?.settings?.currency_symbol || '₹';
    tbody.innerHTML = adminDoctorsCache.map(doc => `
      <tr>
        <td>
          <strong>${doc.name}</strong><br>
          <small style="color: var(--text-muted);">${doc.qualification}</small>
        </td>
        <td>
          <strong>${doc.department_name}</strong><br>
          <small style="color: var(--primary);">${doc.specialty}</small>
        </td>
        <td>
          <span class="doc-room-tag" style="margin:0;">${doc.opd_room || `Block A - Room 10${doc.id}`}</span>
        </td>
        <td>
          <div style="font-size:0.84rem; font-weight:600;">${doc.available_days}</div>
          <small style="color: var(--secondary);">${doc.time_start} – ${doc.time_end}</small>
        </td>
        <td><strong>${currency}${doc.fee}</strong></td>
        <td>
          <div style="display:flex; gap:0.45rem;">
            <button class="btn-table-edit" onclick="openEditDoctorModal(${doc.id})">✏️ Edit</button>
            <button class="btn-cancel-appt" style="padding:0.25rem 0.6rem; font-size:0.78rem;" onclick="deleteDoctorRecord(${doc.id}, '${doc.name.replace(/'/g, "\\'")}')">Remove</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--danger); padding:2rem;">Failed to load doctors table.</td></tr>';
  }
}

async function openEditDoctorModal(doctorId) {
  const doc = adminDoctorsCache.find(d => d.id === doctorId);
  if (!doc) {
    showToast('Doctor record not found', 'error');
    return;
  }

  const depts = await ensureAdminDepartments();
  const select = document.getElementById('edit-doc-dept');
  if (select) {
    select.innerHTML = '';
    depts.forEach(d => {
      select.innerHTML += `<option value="${d.id}" ${d.id == doc.department_id ? 'selected' : ''}>${d.name}</option>`;
    });
  }

  document.getElementById('edit-doc-id').value = doc.id;
  document.getElementById('edit-doc-name').value = doc.name;
  document.getElementById('edit-doc-specialty').value = doc.specialty;
  document.getElementById('edit-doc-qual').value = doc.qualification;
  document.getElementById('edit-doc-exp').value = doc.experience_years;
  document.getElementById('edit-doc-fee').value = doc.fee;
  document.getElementById('edit-doc-days').value = doc.available_days;
  document.getElementById('edit-doc-start').value = doc.time_start;
  document.getElementById('edit-doc-end').value = doc.time_end;
  document.getElementById('edit-doc-room').value = doc.opd_room || `Block A - Room 10${doc.id}`;
  document.getElementById('edit-doc-email').value = doc.email || '';
  document.getElementById('edit-doc-phone').value = doc.phone || '';

  document.getElementById('edit-doctor-modal').classList.add('active');
}

function closeEditDoctorModal() {
  document.getElementById('edit-doctor-modal').classList.remove('active');
}

async function submitEditDoctor(e) {
  e.preventDefault();
  const id = document.getElementById('edit-doc-id').value;
  const payload = {
    name: document.getElementById('edit-doc-name').value.trim(),
    department_id: parseInt(document.getElementById('edit-doc-dept').value, 10),
    specialty: document.getElementById('edit-doc-specialty').value.trim(),
    qualification: document.getElementById('edit-doc-qual').value.trim(),
    experience_years: parseInt(document.getElementById('edit-doc-exp').value, 10),
    fee: parseFloat(document.getElementById('edit-doc-fee').value),
    available_days: document.getElementById('edit-doc-days').value.trim(),
    time_start: document.getElementById('edit-doc-start').value,
    time_end: document.getElementById('edit-doc-end').value,
    opd_room: document.getElementById('edit-doc-room').value.trim(),
    email: document.getElementById('edit-doc-email').value.trim(),
    phone: document.getElementById('edit-doc-phone').value.trim()
  };

  try {
    const res = await fetch(`/api/doctors/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      showToast('Doctor profile & fee updated!', 'success');
      closeEditDoctorModal();
      loadAdminDoctorsTable();
      loadAdminAppointments();
      loadDoctorsView();
    } else {
      showToast(data.message || 'Failed to update doctor', 'error');
    }
  } catch (err) {
    showToast('Network error while updating doctor', 'error');
  }
}

async function deleteDoctorRecord(id, name) {
  if (!confirm(`Remove ${name} from the hospital specialist directory? This will also remove linked appointments.`)) {
    return;
  }

  try {
    const res = await fetch(`/api/doctors/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message || 'Doctor removed', 'info');
      loadAdminStats();
      loadAdminDoctorsTable();
      loadAdminAppointments();
      loadDoctorsView();
    } else {
      showToast(data.message || 'Failed to remove doctor', 'error');
    }
  } catch (err) {
    showToast('Network error while removing doctor', 'error');
  }
}

// ==================== MANAGE DEPARTMENTS ====================
async function loadAdminDepartmentsTable() {
  const tbody = document.getElementById('admin-departments-tbody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/departments');
    const data = await res.json();
    if (!data.success) return;

    AppState.departments = data.data || [];
    adminDepartmentsCache = AppState.departments;
    tbody.innerHTML = AppState.departments.map(dept => `
      <tr>
        <td><strong>#${dept.id}</strong></td>
        <td><strong style="color: var(--primary-dark);">${dept.name}</strong></td>
        <td><small style="color: var(--text-muted);">${dept.description || ''}</small></td>
        <td><span class="status-badge status-confirmed">${dept.doctor_count || 0} Doctors</span></td>
        <td>
          <div style="display:flex; gap:0.45rem;">
            <button class="btn-table-edit" onclick="openEditDepartmentModal(${dept.id})">✏️ Edit</button>
            <button class="btn-cancel-appt" style="padding:0.25rem 0.6rem; font-size:0.78rem;" onclick="deleteDepartmentRecord(${dept.id}, '${dept.name.replace(/'/g, "\\'")}')">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--danger); padding:2rem;">Failed to load departments.</td></tr>';
  }
}

function openEditDepartmentModal(deptId) {
  const dept = adminDepartmentsCache.find(d => d.id === deptId);
  if (!dept) {
    showToast('Department record not found', 'error');
    return;
  }
  document.getElementById('edit-dept-id').value = dept.id;
  document.getElementById('edit-dept-name').value = dept.name;
  document.getElementById('edit-dept-desc').value = dept.description || '';
  document.getElementById('edit-dept-modal').classList.add('active');
}

function closeEditDepartmentModal() {
  document.getElementById('edit-dept-modal').classList.remove('active');
}

async function submitEditDepartment(e) {
  e.preventDefault();
  const id = document.getElementById('edit-dept-id').value;
  const name = document.getElementById('edit-dept-name').value.trim();
  const description = document.getElementById('edit-dept-desc').value.trim();

  try {
    const res = await fetch(`/api/departments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Department updated successfully!', 'success');
      closeEditDepartmentModal();
      loadAdminDepartmentsTable();
      loadAdminDoctorsTable();
      loadDoctorsView();
    } else {
      showToast(data.message || 'Failed to update department', 'error');
    }
  } catch (err) {
    showToast('Network error while updating department', 'error');
  }
}

async function deleteDepartmentRecord(id, name) {
  if (!confirm(`Delete department "${name}"? Only departments with zero assigned doctors can be removed.`)) {
    return;
  }
  try {
    const res = await fetch(`/api/departments/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message || 'Department deleted', 'info');
      loadAdminStats();
      loadAdminDepartmentsTable();
      loadDoctorsView();
    } else {
      showToast(data.message || 'Cannot delete department', 'error');
    }
  } catch (err) {
    showToast('Network error while deleting department', 'error');
  }
}

// ==================== RESCHEDULE / EDIT APPOINTMENT ====================
function openRescheduleModal(apptId) {
  const appt = adminAppointmentsCache.find(a => a.id === apptId);
  if (!appt) {
    showToast('Appointment record not found', 'error');
    return;
  }
  document.getElementById('resched-appt-id').value = appt.id;
  document.getElementById('resched-appt-ref').textContent = `${appt.reference_no} • ${appt.patient_name}`;
  document.getElementById('resched-date').value = appt.appointment_date;
  document.getElementById('resched-time').value = appt.appointment_time;
  document.getElementById('resched-symptoms').value = appt.symptoms || '';
  document.getElementById('reschedule-appt-modal').classList.add('active');
}

function closeRescheduleModal() {
  document.getElementById('reschedule-appt-modal').classList.remove('active');
}

async function submitRescheduleAppointment(e) {
  e.preventDefault();
  const id = document.getElementById('resched-appt-id').value;
  const payload = {
    appointment_date: document.getElementById('resched-date').value,
    appointment_time: document.getElementById('resched-time').value.trim(),
    symptoms: document.getElementById('resched-symptoms').value.trim()
  };

  try {
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      showToast('Appointment rescheduled successfully!', 'success');
      closeRescheduleModal();
      loadAdminStats();
      loadAdminAppointments();
    } else {
      showToast(data.message || 'Failed to reschedule appointment', 'error');
    }
  } catch (err) {
    showToast('Network error while rescheduling appointment', 'error');
  }
}

function openAddDepartmentModal() {
  document.getElementById('add-dept-modal').classList.add('active');
}

function closeAddDepartmentModal() {
  document.getElementById('add-dept-modal').classList.remove('active');
  document.getElementById('add-dept-form').reset();
}

async function submitNewDepartment(e) {
  e.preventDefault();
  const name = document.getElementById('new-dept-name').value.trim();
  const description = document.getElementById('new-dept-desc').value.trim();

  if (!name) {
    showToast('Please enter a department name', 'error');
    return;
  }

  try {
    const res = await fetch('/api/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Department "${name}" added!`, 'success');
      closeAddDepartmentModal();
      loadAdminStats();
      loadAdminDepartmentsTable();
      loadDoctorsView();
    } else {
      showToast(data.message || 'Failed to add department', 'error');
    }
  } catch (err) {
    showToast('Network error while adding department', 'error');
  }
}
