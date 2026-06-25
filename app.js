// StudyCard — app.js
// Student profile CRUD with the Sophisticated Playful design system

// ============================================================
// Data
// ============================================================

let students = [];
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    students = JSON.parse(window.localStorage.getItem('studycard_students') || '[]');
  } catch (e) {
    console.error("Failed to load students from localStorage:", e);
  }
}
let curr     = null;
let editing  = false;

// ============================================================
// Helpers
// ============================================================

function save() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem('studycard_students', JSON.stringify(students));
    } catch (e) {
      console.error("Failed to save students to localStorage:", e);
    }
  }
}

function makeId() {
  return 'STU-' + Math.random().toString(16).slice(2, 6).toUpperCase();
}

function grab(id) {
  return document.getElementById(id);
}

function initials(name) {
  let parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function avatarClasses(idx) {
  let slot = idx % 8;
  return { colour: 'ac-' + slot, bg: 'ab-' + slot };
}

function gpaInfo(raw) {
  let val = parseFloat(raw);
  if (isNaN(val)) return { cls: '', label: '—' };
  let label = val.toFixed(2);
  if (val >= 4.5) return { cls: 'gpa-great', label };
  if (val >= 3.5) return { cls: 'gpa-good',  label };
  if (val >= 2.5) return { cls: 'gpa-avg',   label };
  return { cls: 'gpa-low', label };
}

let toastTimer;
function toast(msg, emoji) {
  let box = grab('toast');
  clearTimeout(toastTimer);
  box.textContent = emoji ? emoji + '  ' + msg : msg;
  box.classList.add('show');
  toastTimer = setTimeout(() => box.classList.remove('show'), 2600);
}

function friendlyDate(ts) {
  return new Date(ts).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function tickClock() {
  let now = new Date();
  let h   = now.getHours().toString().padStart(2, '0');
  let m   = now.getMinutes().toString().padStart(2, '0');
  grab('clock').textContent = h + ':' + m;
}

// ============================================================
// Page navigation
// ============================================================

function go(pageId) {
  document.querySelectorAll('.page').forEach(p => {
    if (p.id === pageId) {
      p.classList.remove('slide-out');
      p.classList.add('active');
    } else {
      p.classList.remove('active');
      p.classList.add('slide-out');
    }
  });


}

// ============================================================
// Chip counts
// ============================================================



// ============================================================
// Render — home page student list
// ============================================================

function render(query) {
  let list    = grab('student-list');
  let empty   = grab('empty-state');
  let noRes   = grab('no-results');
  let alert   = grab('hero-alert-text');
  let shownBadge = grab('shown-count');

  query = (query || '').toLowerCase().trim();

  // Apply search/filter query
  let shown = query
    ? students.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.dept.toLowerCase().includes(query) ||
        (s.level + 'l').includes(query) ||
        (s.level + ' level').includes(query) ||
        s.level.toString().includes(query)
      )
    : students;

  list.innerHTML = '';

  // Update stats
  grab('total-count').textContent = students.length;
  let depts = new Set(students.map(s => s.dept.toLowerCase().trim()));
  grab('dept-count').textContent = depts.size;

  let gpas = students.map(s => parseFloat(s.gpa)).filter(n => !isNaN(n));
  grab('avg-gpa').textContent = gpas.length
    ? (gpas.reduce((a, b) => a + b, 0) / gpas.length).toFixed(2)
    : '—';


  shownBadge.textContent = shown.length;

  // Hero alert text
  if (students.length === 0) {
    alert.textContent = 'Tap + to add your first student profile.';
  } else {
    let best = [...students].sort((a, b) => (parseFloat(b.gpa) || 0) - (parseFloat(a.gpa) || 0))[0];
    alert.textContent = `Top student: ${best.name} — keep it up! 🌟`;
  }

  // Empty state
  if (students.length === 0) {
    empty.hidden = false;
    noRes.hidden = true;
    return;
  }

  empty.hidden = true;

  if (shown.length === 0) {
    noRes.hidden = false;
    return;
  }

  noRes.hidden = true;

  shown.forEach((s, i) => {
    let idx = students.indexOf(s);
    let { colour, bg } = avatarClasses(idx);
    let { cls, label } = gpaInfo(s.gpa);

    let avatarHtml = s.photo
      ? `<img class="feed-avatar" src="${s.photo}" alt="${s.name}" onerror="this.outerHTML='<div class=\\'feed-initial ${colour} ${bg}\\'>${initials(s.name)}</div>'">`
      : `<div class="feed-initial ${colour} ${bg}">${initials(s.name)}</div>`;

    let gpaHtml = label !== '—'
      ? `<span class="gpa-tag ${cls}">${label} GPA</span>`
      : '';

    let card = document.createElement('div');
    card.className = 'feed-card';
    card.setAttribute('role', 'listitem');
    card.setAttribute('aria-label', s.name + ', ' + s.dept);
    card.style.animationDelay = (i * 40) + 'ms';

    card.innerHTML = `
      <div class="feed-icon ${bg}">${avatarHtml}</div>
      <div class="feed-info">
        <div class="feed-name">${s.name}</div>
        <div class="feed-meta">${s.dept} · ${s.level}L</div>
        ${gpaHtml}
      </div>
      <button class="feed-btn" aria-label="View ${s.name}'s profile">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M6 4L12 9L6 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    `;

    card.addEventListener('click', () => openProfile(s.id));
    list.appendChild(card);
  });
}

// ============================================================
// Profile view
// ============================================================

function openProfile(id) {
  let s = students.find(s => s.id === id);
  if (!s) return;
  curr = s;

  let idx = students.indexOf(s);
  let { colour, bg } = avatarClasses(idx);
  let { cls, label }  = gpaInfo(s.gpa);
  let body = grab('profile-body');

  let heroAvatar = s.photo
    ? `<img class="hero-avatar-img" src="${s.photo}" alt="${s.name}" onerror="this.outerHTML='<div class=\\'hero-avatar-initials ${bg}\\'>${initials(s.name)}</div>'">`
    : `<div class="hero-avatar-initials ${bg}" style="font-size:30px;font-weight:900;color:#fff;width:90px;height:90px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid rgba(255,255,255,0.25);box-shadow:0 4px 24px rgba(0,0,0,.3)">${initials(s.name)}</div>`;

  let gpaChip = label !== '—'
    ? `<span class="profile-chip red-chip">GPA ${label}</span>`
    : '';

  body.innerHTML = `
    <!-- Hero banner -->
    <div class="profile-hero">
      <div class="profile-hero-blob" aria-hidden="true"></div>
      <div class="hero-avatar-wrap">${heroAvatar}</div>
      <h2 class="hero-profile-name">${s.name}</h2>
      <p class="hero-profile-dept">${s.dept}</p>
      <div class="hero-profile-chips">
        <span class="profile-chip">${s.level} Level</span>
        ${s.gender ? `<span class="profile-chip">${s.gender}</span>` : ''}
        ${gpaChip}
      </div>
    </div>

    <!-- Bento metric grid -->
    <div class="profile-bento">
      <div class="profile-bento-card">
        <span class="bento-label">GPA</span>
        <div class="bento-content">
          <div class="bento-circle">📊</div>
          <span class="bento-value">${label !== '—' ? label : '—'} / 5</span>
        </div>
      </div>
      <div class="profile-bento-card">
        <span class="bento-label">LEVEL</span>
        <div class="bento-content">
          <div class="bento-circle">🎓</div>
          <span class="bento-value">${s.level}L</span>
        </div>
      </div>
      <div class="profile-bento-card">
        <span class="bento-label">AGE</span>
        <div class="bento-content">
          <div class="bento-circle">🎂</div>
          <span class="bento-value">${s.age} yrs</span>
        </div>
      </div>
      <div class="profile-bento-card">
        <span class="bento-label">GENDER</span>
        <div class="bento-content">
          <div class="bento-circle">👤</div>
          <span class="bento-value">${s.gender || '—'}</span>
        </div>
      </div>
    </div>

    <!-- Contact info -->
    <div class="profile-section">
      <p class="profile-section-label">Contact</p>
      <div class="p-info-row">
        <span class="p-info-key">Email</span>
        <span class="p-info-val" style="font-size:12px">${s.email}</span>
      </div>
      ${s.phone ? `
      <div class="p-info-row">
        <span class="p-info-key">Phone</span>
        <span class="p-info-val">${s.phone}</span>
      </div>` : ''}
    </div>

    <!-- Academic info -->
    <div class="profile-section">
      <p class="profile-section-label">Academic</p>
      <div class="p-info-row">
        <span class="p-info-key">Department</span>
        <span class="p-info-val">${s.dept}</span>
      </div>
      <div class="p-info-row">
        <span class="p-info-key">Student ID</span>
        <span class="p-info-val" style="font-family:monospace;font-size:12px">${s.id}</span>
      </div>
    </div>

    <!-- Footer -->
    <div class="profile-section profile-footer-section">
      <p class="profile-added-date">Added on ${friendlyDate(s.createdAt)}</p>
    </div>
  `;

  go('pg-view');
}

// ============================================================
// Form — open, close, fill, clear, validate
// ============================================================

function openForm(mode, student) {
  editing = mode === 'edit';
  curr    = student || null;

  grab('form-heading').textContent = editing ? 'Edit Student' : 'New Student';
  grab('save-btn').textContent     = '';

  let icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('width', '18'); icon.setAttribute('height', '18');
  icon.setAttribute('viewBox', '0 0 18 18'); icon.setAttribute('fill', 'none');
  let path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M3 9L7.5 13.5L15 5');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.4');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  icon.appendChild(path);
  grab('save-btn').appendChild(icon);

  let txt = document.createTextNode(editing ? ' Save Changes' : ' Save Student');
  grab('save-btn').appendChild(txt);

  editing && student ? fill(student) : clearForm();

  let overlay = grab('form-overlay');
  overlay.hidden = false;
  overlay.offsetHeight; // force reflow for animation
}

function closeForm() {
  grab('form-overlay').hidden = true;
  clearForm();
}

function fill(s) {
  grab('f-name').value    = s.name   || '';
  grab('f-age').value     = s.age    || '';
  grab('f-gender').value  = s.gender || '';
  grab('f-dept').value    = s.dept   || '';
  grab('f-level').value   = s.level  || '100';
  grab('f-gpa').value     = s.gpa !== undefined ? s.gpa : '';
  grab('f-email').value   = s.email  || '';
  grab('f-phone').value   = s.phone  || '';
  grab('photo-url').value = (s.photo && !s.photo.startsWith('data:')) ? s.photo : '';

  if (s.photo) {
    let thumb = grab('photo-thumb');
    thumb.src    = s.photo;
    thumb.hidden = false;
    let ph = grab('photo-ring').querySelector('.photo-placeholder');
    if (ph) ph.style.display = 'none';
  } else {
    resetThumb();
  }
}

function clearForm() {
  grab('student-form').reset();
  grab('photo-url').value = '';
  resetThumb();
  clearErrors();
}

function resetThumb() {
  let thumb = grab('photo-thumb');
  thumb.hidden = true;
  thumb.src    = '';
  let ph = grab('photo-ring').querySelector('.photo-placeholder');
  if (ph) ph.style.display = '';
}

// ============================================================
// Validation
// ============================================================

function clearErrors() {
  ['name','age','dept','email'].forEach(key => {
    let err = grab('err-' + key);
    let fld = grab('f-' + key);
    if (err) err.textContent = '';
    if (fld) fld.classList.remove('has-err');
  });
}

function validate() {
  clearErrors();
  let ok = true;

  let name  = grab('f-name').value.trim();
  let age   = grab('f-age').value.trim();
  let dept  = grab('f-dept').value.trim();
  let email = grab('f-email').value.trim();

  if (!name || name.length < 2) {
    showErr('name', !name ? 'Name is required' : 'Too short');
    ok = false;
  }

  if (!age) {
    showErr('age', 'Age is required');
    ok = false;
  } else if (isNaN(age) || +age < 15 || +age > 60) {
    showErr('age', 'Enter 15–60');
    ok = false;
  }

  if (!dept) {
    showErr('dept', 'Department is required');
    ok = false;
  }

  if (!email) {
    showErr('email', 'Email is required');
    ok = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showErr('email', 'Invalid email address');
    ok = false;
  }

  return ok;
}

function showErr(key, msg) {
  let err = grab('err-' + key);
  let fld = grab('f-' + key);
  if (err) err.textContent = msg;
  if (fld) fld.classList.add('has-err');
}

// ============================================================
// CRUD
// ============================================================

function addStudent(data) {
  students.unshift(data);
  save();
  render(grab('search-box').value);
  toast('Student added!', '🎉');
}

function updateStudent(id, data) {
  let idx = students.findIndex(s => s.id === id);
  if (idx === -1) return;
  students[idx] = { ...students[idx], ...data };
  save();
  render(grab('search-box').value);
  toast('Changes saved!', '✅');
}

function removeStudent(id) {
  students = students.filter(s => s.id !== id);
  save();
  render(grab('search-box').value);
  toast('Student removed', '🗑️');
}

// ============================================================
// Photo helpers
// ============================================================

function getPhoto() {
  let thumb = grab('photo-thumb');
  if (!thumb.hidden && thumb.src.startsWith('data:')) return thumb.src;
  return grab('photo-url').value.trim() || '';
}

// ============================================================
// Event listeners
// ============================================================

if (typeof window !== 'undefined') {
  // Clock
  tickClock();
  setInterval(tickClock, 30000);

  // Open form — header triggers
  grab('header-add').addEventListener('click', () => openForm('add'));

  // Close form
  grab('close-form').addEventListener('click', closeForm);
  grab('form-overlay').addEventListener('click', e => {
    if (e.target === grab('form-overlay')) closeForm();
  });

  // File photo pick
  grab('photo-pick').addEventListener('change', e => {
    let file = e.target.files[0];
    if (!file) return;
    let reader = new FileReader();
    reader.onload = ev => {
      let thumb = grab('photo-thumb');
      thumb.src    = ev.target.result;
      thumb.hidden = false;
      let ph = grab('photo-ring').querySelector('.photo-placeholder');
      if (ph) ph.style.display = 'none';
      grab('photo-url').value = '';
    };
    reader.readAsDataURL(file);
  });

  // URL photo
  grab('photo-url').addEventListener('input', e => {
    let url = e.target.value.trim();
    if (!url) { resetThumb(); return; }
    let thumb = grab('photo-thumb');
    thumb.src    = url;
    thumb.hidden = false;
    let ph = grab('photo-ring').querySelector('.photo-placeholder');
    if (ph) ph.style.display = 'none';
  });

  // Search
  grab('search-box').addEventListener('input', e => {
    let q = e.target.value;
    grab('clear-search').style.display = q ? '' : 'none';
    render(q);
  });

  grab('clear-search').addEventListener('click', () => {
    grab('search-box').value = '';
    grab('clear-search').style.display = 'none';
    render();
  });

  // Back button
  grab('back-home').addEventListener('click', () => {
    go('pg-home');
    curr = null;
  });

  // Edit from profile
  grab('edit-btn').addEventListener('click', () => {
    if (!curr) return;
    openForm('edit', curr);
  });

  // Delete from profile
  grab('delete-btn').addEventListener('click', () => {
    if (!curr) return;
    grab('del-overlay').hidden = false;
  });

  // Confirm delete
  grab('confirm-del').addEventListener('click', () => {
    if (!curr) return;
    let id = curr.id;
    grab('del-overlay').hidden = true;
    go('pg-home');
    removeStudent(id);
    curr = null;
  });

  // Cancel delete
  grab('cancel-del').addEventListener('click', () => {
    grab('del-overlay').hidden = true;
  });

  grab('del-overlay').addEventListener('click', e => {
    if (e.target === grab('del-overlay')) grab('del-overlay').hidden = true;
  });

  // Form submit
  grab('student-form').addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) return;

    let data = {
      name:   grab('f-name').value.trim(),
      age:    +grab('f-age').value,
      gender: grab('f-gender').value,
      dept:   grab('f-dept').value.trim(),
      level:  +grab('f-level').value,
      gpa:    grab('f-gpa').value !== '' ? +grab('f-gpa').value : '',
      email:  grab('f-email').value.trim(),
      phone:  grab('f-phone').value.trim(),
      photo:  getPhoto(),
    };

    if (editing && curr) {
      updateStudent(curr.id, data);
      curr = students.find(s => s.id === curr.id);
      closeForm();
      if (curr) openProfile(curr.id);
    } else {
      data.id        = makeId();
      data.createdAt = Date.now();
      addStudent(data);
      closeForm();
    }
  });

  // Clear error on input
  ['f-name','f-age','f-dept','f-email'].forEach(fid => {
    grab(fid).addEventListener('input', () => {
      grab(fid).classList.remove('has-err');
      let key = fid.replace('f-', '');
      let err = grab('err-' + key);
      if (err) err.textContent = '';
    });
  });

  // Boot
  render();
}
