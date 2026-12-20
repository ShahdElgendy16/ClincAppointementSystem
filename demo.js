// Demo mode: used only when MONGO_URL is not set (e.g. the free live demo).
// Data is seeded in memory and is ephemeral - it resets when the server
// restarts or a new serverless instance starts. With MONGO_URL set, the
// real MongoDB routes in app.js are used instead.
const express = require('express');

function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const doctors = [
  { _id: 'doctor-1', name: 'Dr. Sara Ahmed', specialization: 'Cardiology', email: 'sara.ahmed@clinic.example', phone: '01000000001', experience: 10, availableDays: ['Sunday', 'Tuesday', 'Thursday'] },
  { _id: 'doctor-2', name: 'Dr. Omar Khaled', specialization: 'Dermatology', email: 'omar.khaled@clinic.example', phone: '01000000002', experience: 7, availableDays: ['Monday', 'Wednesday'] },
  { _id: 'doctor-3', name: 'Dr. Mona Hassan', specialization: 'Pediatrics', email: 'mona.hassan@clinic.example', phone: '01000000003', experience: 12, availableDays: ['Saturday', 'Monday', 'Wednesday'] },
];

const patients = [
  { _id: 'patient-1', name: 'Demo Patient One', age: 29, gender: 'female', phone: '01011111111', email: 'patient.one@example.com', medicalHistory: 'No chronic conditions (demo data)' },
  { _id: 'patient-2', name: 'Demo Patient Two', age: 41, gender: 'male', phone: '01022222222', email: 'patient.two@example.com', medicalHistory: 'Seasonal allergies (demo data)' },
];

let appointments = [
  { _id: 'appointment-1', doctor: 'doctor-1', patient: 'patient-1', date: futureDate(2), time: '10:00', reason: 'Routine heart checkup', status: 'scheduled' },
  { _id: 'appointment-2', doctor: 'doctor-3', patient: 'patient-2', date: futureDate(3), time: '12:30', reason: 'Follow-up visit', status: 'scheduled' },
];

let seq = 100;
const nextId = (prefix) => prefix + '-' + (++seq);

function populate(a) {
  return {
    ...a,
    doctor: doctors.find((d) => d._id === a.doctor) || a.doctor,
    patient: patients.find((p) => p._id === a.patient) || a.patient,
  };
}

function crud(router, path, collection, required) {
  router.get(path, (req, res) => res.json({ message: 'success', data: collection }));
  router.get(path + '/:id', (req, res) => {
    const item = collection.find((x) => x._id === req.params.id);
    if (!item) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'success', data: item });
  });
  router.post(path, (req, res) => {
    const missing = required.filter((f) => req.body[f] === undefined || req.body[f] === '');
    if (missing.length) return res.status(400).json({ message: 'Missing required fields: ' + missing.join(', ') });
    const item = { _id: nextId(path.slice(1, -1)), ...req.body };
    collection.push(item);
    res.status(201).json({ message: 'Created successfully (demo data)', data: item });
  });
  router.put(path + '/:id', (req, res) => {
    const item = collection.find((x) => x._id === req.params.id);
    if (!item) return res.status(404).json({ message: 'Not found' });
    Object.assign(item, req.body, { _id: item._id });
    res.json({ message: 'Updated successfully (demo data)', data: item });
  });
  router.delete(path + '/:id', (req, res) => {
    const i = collection.findIndex((x) => x._id === req.params.id);
    if (i === -1) return res.status(404).json({ message: 'Not found' });
    collection.splice(i, 1);
    res.json({ message: 'Deleted successfully (demo data)' });
  });
}

function createDemoRouter() {
  const router = express.Router();

  router.get('/health', (req, res) => res.json({ status: 'ok', mode: 'demo', data: 'ephemeral in-memory seed' }));

  crud(router, '/doctors', doctors, ['name', 'specialization', 'email', 'phone']);
  crud(router, '/patients', patients, ['name', 'age', 'gender', 'phone']);

  router.get('/appointments', (req, res) =>
    res.json({ message: 'success', data: appointments.map(populate) }));

  router.get('/appointments/:id', (req, res) => {
    const a = appointments.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ message: 'Appointment not found' });
    res.json({ message: 'success', data: populate(a) });
  });

  router.post('/appointments', (req, res) => {
    const { doctor, patient, date, time, reason } = req.body;
    if (!doctor || !patient || !date || !time)
      return res.status(400).json({ message: 'doctor, patient, date and time are required' });
    if (!doctors.some((d) => d._id === doctor))
      return res.status(404).json({ message: 'Doctor not found' });
    if (!patients.some((p) => p._id === patient))
      return res.status(404).json({ message: 'Patient not found' });
    const day = new Date(date).toISOString().slice(0, 10);
    const conflict = appointments.some((a) =>
      a.doctor === doctor && a.time === time &&
      new Date(a.date).toISOString().slice(0, 10) === day && a.status !== 'cancelled');
    if (conflict)
      return res.status(409).json({ message: 'Doctor already has an appointment at this date and time' });
    const a = { _id: nextId('appointment'), doctor, patient, date: new Date(date).toISOString(), time, reason: reason || '', status: 'scheduled' };
    appointments.push(a);
    res.status(201).json({ message: 'Appointment booked successfully (demo data)', data: populate(a) });
  });

  router.put('/appointments/:id', (req, res) => {
    const a = appointments.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ message: 'Appointment not found' });
    Object.assign(a, req.body, { _id: a._id });
    res.json({ message: 'Appointment updated successfully (demo data)', data: populate(a) });
  });

  router.delete('/appointments/:id', (req, res) => {
    const i = appointments.findIndex((x) => x._id === req.params.id);
    if (i === -1) return res.status(404).json({ message: 'Appointment not found' });
    appointments.splice(i, 1);
    res.json({ message: 'Appointment deleted successfully (demo data)' });
  });

  router.get('/', (req, res) => res.type('html').send(HOME_PAGE));
  return router;
}

const HOME_PAGE = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clinic Appointment System - Live Demo</title>
<style>
body{font-family:system-ui,Arial,sans-serif;margin:0;background:#f4f7fb;color:#16324f}
header{background:#0b6e99;color:#fff;padding:28px 20px}
main{max-width:960px;margin:0 auto;padding:20px}
.card{background:#fff;border-radius:12px;padding:18px;margin:16px 0;box-shadow:0 2px 10px rgba(0,0,0,.08)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
label{display:block;margin:10px 0 4px;font-weight:600}
select,input{width:100%;padding:10px;border:1px solid #b9c9d6;border-radius:8px;box-sizing:border-box}
button{background:#0b6e99;color:#fff;border:0;padding:12px 20px;border-radius:8px;cursor:pointer;margin-top:14px;font-size:16px}
.note{background:#fff7e0;border:1px solid #e5c15c;padding:12px;border-radius:8px}
a{color:#0b6e99} #msg{font-weight:700;margin-top:12px}
</style></head><body>
<header><h1>Clinic Appointment System</h1>
<p>Node.js, Express, MongoDB, Mongoose and Zod - live demo</p></header>
<main>
<p class="note">Demo mode: seeded sample doctors, patients and appointments are stored in memory only and reset when the server restarts. Do not enter real personal or medical data.</p>
<section class="card"><h2>Doctors</h2><div id="doctors" class="grid">Loading...</div></section>
<section class="card"><h2>Book a demo appointment</h2>
<form id="book">
<label for="doctor">Doctor</label><select id="doctor" required></select>
<label for="patient">Patient</label><select id="patient" required></select>
<label for="date">Date</label><input id="date" type="date" required>
<label for="time">Time</label><input id="time" type="time" required>
<label for="reason">Reason</label><input id="reason" placeholder="Routine checkup">
<button type="submit">Book appointment</button><p id="msg" role="status"></p>
</form></section>
<section class="card"><h2>Appointments</h2><div id="appointments">Loading...</div></section>
<section class="card"><h2>API</h2><p>
<a href="/doctors">/doctors</a> - <a href="/patients">/patients</a> -
<a href="/appointments">/appointments</a> - <a href="/health">/health</a></p></section>
</main>
<script>
async function getJson(u){const r=await fetch(u);return r.json();}
async function load(){
  const d=await getJson('/doctors'),p=await getJson('/patients'),a=await getJson('/appointments');
  document.getElementById('doctors').innerHTML=d.data.map(x=>'<div class="card"><strong>'+x.name+'</strong><br>'+x.specialization+'<br>'+x.experience+' years experience<br>'+(x.availableDays||[]).join(', ')+'</div>').join('');
  document.getElementById('doctor').innerHTML=d.data.map(x=>'<option value="'+x._id+'">'+x.name+' - '+x.specialization+'</option>').join('');
  document.getElementById('patient').innerHTML=p.data.map(x=>'<option value="'+x._id+'">'+x.name+'</option>').join('');
  document.getElementById('appointments').innerHTML=a.data.length?a.data.map(x=>'<p><strong>'+x.doctor.name+'</strong> with '+x.patient.name+' - '+new Date(x.date).toLocaleDateString()+' at '+x.time+' ('+x.status+')<br>'+(x.reason||'')+'</p>').join(''):'No appointments yet.';
}
document.getElementById('book').addEventListener('submit',async(e)=>{
  e.preventDefault();
  const body={doctor:doctor.value,patient:patient.value,date:date.value,time:time.value,reason:reason.value};
  const r=await fetch('/appointments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();
  document.getElementById('msg').textContent=j.message||('Status '+r.status);
  if(r.ok) load();
});
load();
</script></body></html>`;

module.exports = { createDemoRouter };
