const STORAGE_KEY = 'student_sms_students_v1';

const DEMO_STUDENTS = [
  { id: '1', rollNo: 'CS2026-014', fullName: 'Aarav Mehta', email: 'aarav.mehta@student.edu', branch: 'Computer Science', semester: 6, attendance: 94.5, cgpa: 9.24, status: 'Active' },
  { id: '2', rollNo: 'EE2026-008', fullName: 'Elena Rostova', email: 'elena.rostova@student.edu', branch: 'Electrical Eng.', semester: 4, attendance: 89.0, cgpa: 8.85, status: 'Active' },
  { id: '3', rollNo: 'EC2025-031', fullName: 'Marcus Vance', email: 'marcus.vance@student.edu', branch: 'Electronics & Comm.', semester: 8, attendance: 100, cgpa: 8.12, status: 'NOC' },
  { id: '4', rollNo: 'ME2026-019', fullName: 'Priya Nair', email: 'priya.nair@student.edu', branch: 'Mechanical Eng.', semester: 5, attendance: 91.2, cgpa: 8.62, status: 'Active' },
  { id: '5', rollNo: 'ME2025-004', fullName: 'Julian Brooks', email: 'julian.brooks@student.edu', branch: 'Mechanical Eng.', semester: 6, attendance: 48.0, cgpa: 5.45, status: 'Inactive' }
];

const $ = (id) => document.getElementById(id);
let students = loadStudents();
let editingId = null;

function loadStudents() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {}
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_STUDENTS));
  return [...DEMO_STUDENTS];
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getAttendance(s) {
  return s.status === 'NOC' ? 100 : Number(s.attendance);
}

function render() {
  const q = $('searchInput').value.trim().toLowerCase();
  const branch = $('branchFilter').value;
  const status = $('statusFilter').value;

  const visible = students.filter((s) => {
    const matchText = !q || s.fullName.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    return matchText && (branch === 'all' || s.branch === branch) && (status === 'all' || s.status === status);
  });

  // Update KPIs
  const total = students.length;
  const avgCgpa = total ? students.reduce((sum, s) => sum + Number(s.cgpa), 0) / total : 0;
  const avgAtt = total ? students.reduce((sum, s) => sum + getAttendance(s), 0) / total : 0;
  const active = students.filter((s) => s.status === 'Active').length;
  const noc = students.filter((s) => s.status === 'NOC').length;

  $('kpiTotal').textContent = total;
  $('kpiCgpa').textContent = avgCgpa.toFixed(2);
  $('kpiAttendance').textContent = `${avgAtt.toFixed(1)}%`;
  $('kpiStanding').textContent = `${active} / ${noc}`;

  // Render Table
  $('emptyMsg').hidden = visible.length > 0;
  $('tableBody').innerHTML = visible.map((s) => `
    <tr>
      <td><strong>${escapeHtml(s.rollNo)}</strong></td>
      <td>${escapeHtml(s.fullName)}<span class="sub-text">${escapeHtml(s.email)}</span></td>
      <td>${escapeHtml(s.branch)}<span class="sub-text">Sem ${s.semester}</span></td>
      <td>${getAttendance(s).toFixed(1)}%${s.status === 'NOC' ? ' (Auto)' : ''}</td>
      <td>${Number(s.cgpa).toFixed(2)}</td>
      <td><span class="badge badge-${s.status.toLowerCase()}">${escapeHtml(s.status)}</span></td>
      <td class="actions">
        <button class="btn btn-sm" data-action="edit" data-id="${s.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${s.id}">Delete</button>
      </td>
    </tr>
  `).join('');
}

function syncNocAttendance() {
  const isNoc = $('status').value === 'NOC';
  $('attendance').readOnly = isNoc;
  if (isNoc) $('attendance').value = 100;
}

function openModal(id = null) {
  editingId = id;
  $('formError').textContent = '';

  if (id) {
    const s = students.find((item) => item.id === id);
    if (!s) return;
    $('modalTitle').textContent = 'Edit Student';
    $('rollNo').value = s.rollNo;
    $('fullName').value = s.fullName;
    $('email').value = s.email;
    $('branch').value = s.branch;
    $('semester').value = s.semester;
    $('attendance').value = s.attendance;
    $('cgpa').value = s.cgpa;
    $('status').value = s.status;
  } else {
    $('modalTitle').textContent = 'Add Student';
    $('studentForm').reset();
    $('status').value = 'Active';
  }

  syncNocAttendance();
  $('studentModal').hidden = false;
  $('rollNo').focus();
}

function closeModal() {
  $('studentModal').hidden = true;
  editingId = null;
}

$('studentForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const rollNo = $('rollNo').value.trim().toUpperCase();
  const fullName = $('fullName').value.trim();
  const email = $('email').value.trim().toLowerCase();
  const branch = $('branch').value;
  const semester = Number($('semester').value);
  const status = $('status').value;
  const attendance = status === 'NOC' ? 100 : Number($('attendance').value);
  const cgpa = Number($('cgpa').value);

  const duplicate = students.some((s) => s.rollNo.toLowerCase() === rollNo.toLowerCase() && s.id !== editingId);
  if (!rollNo || !fullName || !email || !branch || !semester) return ($('formError').textContent = 'All fields are required.');
  if (duplicate) return ($('formError').textContent = 'Roll number already exists.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return ($('formError').textContent = 'Enter a valid email.');
  if (attendance < 0 || attendance > 100 || cgpa < 0 || cgpa > 10) return ($('formError').textContent = 'Check attendance (0–100) and CGPA (0–10).');

  const record = { id: editingId || String(Date.now()), rollNo, fullName, email, branch, semester, attendance, cgpa, status };
  students = editingId ? students.map((s) => (s.id === editingId ? record : s)) : [record, ...students];

  saveStudents();
  closeModal();
  render();
});

$('tableBody').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit') openModal(id);
  if (action === 'delete' && confirm('Delete this student record?')) {
    students = students.filter((s) => s.id !== id);
    saveStudents();
    render();
  }
});

$('addBtn').addEventListener('click', () => openModal());
$('cancelBtn').addEventListener('click', closeModal);
$('status').addEventListener('change', syncNocAttendance);
$('searchInput').addEventListener('input', render);
$('branchFilter').addEventListener('change', render);
$('statusFilter').addEventListener('change', render);
$('studentModal').addEventListener('click', (e) => { if (e.target === $('studentModal')) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('studentModal').hidden) closeModal(); });

render();