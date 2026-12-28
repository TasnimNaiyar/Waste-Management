const API = '/api';
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

// Each page: api name, id column, and its form fields
const pages = {
  households: {
    title: 'Households', id: 'household_id',
    fields: [
      { name: 'owner_name', label: 'Owner name' },
      { name: 'address', label: 'Address' },
      { name: 'phone', label: 'Phone' },
      { name: 'ward_area', label: 'Ward / Area' },
      { name: 'registered_on', label: 'Registered on', type: 'date' }
    ]
  },
  points: {
    title: 'Collection Points', id: 'point_id',
    fields: [
      { name: 'location_name', label: 'Location name' },
      { name: 'waste_type', label: 'Waste type', type: 'select', options: ['Organic', 'Plastic', 'Paper', 'Metal', 'Glass'] },
      { name: 'bin_capacity', label: 'Bin capacity (litres)', type: 'number' },
      { name: 'household_id', label: 'Household', type: 'select', source: 'households', value: 'household_id', text: 'owner_name' }
    ]
  },
  drivers: {
    title: 'Drivers', id: 'driver_id',
    fields: [
      { name: 'driver_name', label: 'Driver name' },
      { name: 'license_number', label: 'License number' },
      { name: 'phone', label: 'Phone' },
      { name: 'experience_yrs', label: 'Experience (years)', type: 'number' }
    ]
  },
  vehicles: {
    title: 'Vehicles', id: 'vehicle_id',
    fields: [
      { name: 'reg_number', label: 'Registration no.' },
      { name: 'vehicle_type', label: 'Type', type: 'select', options: ['Truck', 'Mini-truck', 'Tipper'] },
      { name: 'capacity_kg', label: 'Capacity (kg)', type: 'number' },
      { name: 'driver_id', label: 'Driver', type: 'select', source: 'drivers', value: 'driver_id', text: 'driver_name' }
    ]
  },
  routes: {
    title: 'Routes', id: 'route_id',
    fields: [
      { name: 'route_name', label: 'Route name' },
      { name: 'area', label: 'Area' },
      { name: 'start_point', label: 'Start point' },
      { name: 'end_point', label: 'End point' },
      { name: 'distance_km', label: 'Distance (km)', type: 'number' }
    ]
  },
  route_points: {
    title: 'Route Points', id: 'route_point_id',
    fields: [
      { name: 'route_id', label: 'Route', type: 'select', source: 'routes', value: 'route_id', text: 'route_name' },
      { name: 'point_id', label: 'Collection point', type: 'select', source: 'points', value: 'point_id', text: 'location_name' },
      { name: 'stop_order', label: 'Stop order', type: 'number' },
      { name: 'est_minutes', label: 'Est. minutes', type: 'number' }
    ]
  },
  schedules: {
    title: 'Schedules', id: 'schedule_id',
    fields: [
      { name: 'route_id', label: 'Route', type: 'select', source: 'routes', value: 'route_id', text: 'route_name' },
      { name: 'vehicle_id', label: 'Vehicle', type: 'select', source: 'vehicles', value: 'vehicle_id', text: 'reg_number' },
      { name: 'collection_day', label: 'Day', type: 'select', options: DAYS },
      { name: 'start_time', label: 'Start time', type: 'time' }
    ]
  }
};

let current = 'households';

// ---------- MENU ----------
function buildMenu() {
  const menu = document.getElementById('menu');
  menu.innerHTML = '';
  Object.keys(pages).forEach(key => {
    const b = document.createElement('button');
    b.textContent = pages[key].title;
    b.className = key === current ? 'active' : '';
    b.onclick = () => showPage(key);
    menu.appendChild(b);
  });
}

// ---------- SHOW A PAGE ----------
async function showPage(key) {
  current = key;
  buildMenu();
  document.getElementById('title').textContent = pages[key].title;
  await buildForm();
  await loadTable();
}

// ---------- FORM ----------
async function buildForm() {
  const page = pages[current];
  const form = document.getElementById('form');
  form.innerHTML = '';

  for (const f of page.fields) {
    let el;
    if (f.type === 'select') {
      el = document.createElement('select');
      el.innerHTML = `<option value="">-- ${f.label} --</option>`;
      if (f.options) {
        f.options.forEach(o => el.innerHTML += `<option value="${o}">${o}</option>`);
      } else {
        const res = await fetch(`${API}/${f.source}`);
        const list = await res.json();
        list.forEach(r => el.innerHTML += `<option value="${r[f.value]}">${r[f.text]}</option>`);
      }
    } else {
      el = document.createElement('input');
      el.type = f.type || 'text';
      el.placeholder = f.label;
      if (f.type === 'date' || f.type === 'time') el.title = f.label;
    }
    el.id = 'f_' + f.name;
    form.appendChild(el);
  }

  const btn = document.createElement('button');
  btn.textContent = 'Add';
  btn.onclick = addRecord;
  form.appendChild(btn);
}

// ---------- TABLE ----------
async function loadTable() {
  const page = pages[current];
  const res = await fetch(`${API}/${current}`);
  const rows = await res.json();
  const head = document.getElementById('head');
  const body = document.getElementById('body');

  if (!res.ok) {
    head.innerHTML = '';
    body.innerHTML = `<tr><td>Error: ${rows.error}</td></tr>`;
    return;
  }
  if (rows.length === 0) {
    head.innerHTML = '';
    body.innerHTML = '<tr><td>No records yet.</td></tr>';
    return;
  }

  const cols = Object.keys(rows[0]);
  head.innerHTML = '<tr>' + cols.map(c => `<th>${c.replace(/_/g, ' ')}</th>`).join('') + '<th></th></tr>';
  body.innerHTML = rows.map(r =>
    '<tr>' +
    cols.map(c => `<td>${r[c] ?? '-'}</td>`).join('') +
    `<td><button class="del" onclick="deleteRecord(${r[page.id]})">Delete</button></td></tr>`
  ).join('');
}

// ---------- ADD ----------
async function addRecord() {
  const data = {};
  pages[current].fields.forEach(f => {
    data[f.name] = document.getElementById('f_' + f.name).value;
  });

  const res = await fetch(`${API}/${current}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const result = await res.json();
  if (!res.ok) { alert('Error: ' + result.error); return; }
  showPage(current);
}

// ---------- DELETE ----------
async function deleteRecord(id) {
  if (!confirm('Delete this record?')) return;
  const res = await fetch(`${API}/${current}/${id}`, { method: 'DELETE' });
  const result = await res.json();
  if (!res.ok) { alert('Error: ' + result.error); return; }
  loadTable();
}

showPage('households');