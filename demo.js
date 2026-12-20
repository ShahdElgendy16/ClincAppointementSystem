const express = require('express');

function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const doctors = [
  { _id: 'doctor-1', name: 'Dr. Sara Ahmed', specialization: 'Cardiology', email: 'sara.ahmed@clinic.example', phone: '01000000001', experience: 10, availableDays: ['Sunday', 'Tuesday', 'Thursday'] },
  { _id: 'doctor-2', name: 'Dr. Omar Khaled', specialization: 'Dermatology', email: 'omar.khaled@clinic.example', phone: '01000000002', experience: 7, availableDays: ['Monday', 'Wednesday'] },
  { _id: 'doctor-3', name: 'Dr. Mona Hassan', specialization: 'Pediatrics', email: 'mona.hassan@clinic.example', phone: '01000000003', experience: 12, availableDays: ['Saturday', 'Monday', 'Wednesday'] }
];

const patients = [
  { _id: 'patient-1', name: 'Demo Patient One', age: 29, gender: 'female', phone: '01011111111', email: 'patient.one@example.com', medicalHistory: 'No chronic conditions (demo data)' },
  { _id: 'patient-2', name: 'Demo Patient Two', age: 41, gender: 'male', phone: '01022222222', email: 'patient.two@example.com', medicalHistory: 'Seasonal allergies (demo data)' }
];

const appointments = [
  { _id: 'appointment-1', doctor: 'doctor-1', patient: 'patient-1', date: futureDate(2), time: '10:00', status: 'scheduled', notes: 'Routine heart checkup', reason: 'Routine heart checkup' },
  { _id: 'appointment-2', doctor: 'doctor-3', patient: 'patient-2', date: futureDate(3), time: '12:30', status: 'scheduled', notes: 'Follow-up visit', reason: 'Follow-up visit' }
];

let seq = 100;
const nextId = (prefix) => prefix + '-' + (++seq);

function populate(a) {
  return Object.assign({}, a, {
    doctor: doctors.find((d) => d._id === a.doctor) || a.doctor,
    patient: patients.find((p) => p._id === a.patient) || a.patient
  });
}

function crud(router, path, collection, required, label) {
  router.get(path, (req, res) => res.json(collection));
  router.get(path + '/:id', (req, res) => {
    const item = collection.find((x) => x._id === req.params.id);
    if (!item) return res.status(404).json({ message: label + ' not found' });
    res.json(item);
  });
  router.post(path, (req, res) => {
    const missing = required.filter((f) => req.body[f] === undefined || req.body[f] === '');
    if (missing.length) return res.status(400).json({ message: 'Missing required fields: ' + missing.join(', ') });
    const item = Object.assign({ _id: nextId(path.slice(1, -1)) }, req.body);
    collection.push(item);
    res.status(201).json(item);
  });
  router.put(path + '/:id', (req, res) => {
    const item = collection.find((x) => x._id === req.params.id);
    if (!item) return res.status(404).json({ message: label + ' not found' });
    Object.assign(item, req.body, { _id: item._id });
    res.json(item);
  });
  router.delete(path + '/:id', (req, res) => {
    const i = collection.findIndex((x) => x._id === req.params.id);
    if (i === -1) return res.status(404).json({ message: label + ' not found' });
    collection.splice(i, 1);
    res.json({ message: label + ' deleted successfully' });
  });
}

function createDemoRouter() {
  const router = express.Router();
  router.get('/health', (req, res) => res.json({ status: 'ok', mode: 'demo', data: 'ephemeral in-memory seed' }));
  crud(router, '/doctors', doctors, ['name', 'specialization', 'email', 'phone'], 'Doctor');
  crud(router, '/patients', patients, ['name', 'age', 'gender', 'phone'], 'Patient');

  router.get('/appointments', (req, res) => {
    const list = req.query.status ? appointments.filter((a) => a.status === req.query.status) : appointments;
    res.json(list.map(populate));
  });
  router.get('/appointments/:id', (req, res) => {
    const a = appointments.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ message: 'appointment not found' });
    res.json(populate(a));
  });
  router.post('/appointments', (req, res) => {
    const body = req.body;
    if (!body.doctor || !body.patient || !body.date || !body.time)
      return res.status(400).json({ message: 'doctor, patient, date and time are required' });
    if (!doctors.some((d) => d._id === body.doctor))
      return res.status(404).json({ message: 'Doctor not found' });
    if (!patients.some((p) => p._id === body.patient))
      return res.status(404).json({ message: 'patient not found' });
    const day = new Date(body.date).toISOString().slice(0, 10);
    const conflict = appointments.some((a) => a.doctor === body.doctor && a.time === body.time && new Date(a.date).toISOString().slice(0, 10) === day && a.status !== 'cancelled');
    if (conflict) return res.status(409).json({ message: 'Doctor is already booked at this date and time' });
    const a = {
      _id: nextId('appointment'), doctor: body.doctor, patient: body.patient,
      date: new Date(body.date).toISOString(), time: body.time,
      status: body.status || 'scheduled', notes: body.notes || body.reason || '',
      reason: body.reason || body.notes || ''
    };
    appointments.push(a);
    res.status(201).json(populate(a));
  });
  router.put('/appointments/:id', (req, res) => {
    const a = appointments.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ message: 'appointment not found' });
    Object.assign(a, req.body, { _id: a._id });
    res.json(populate(a));
  });
  router.delete('/appointments/:id', (req, res) => {
    const i = appointments.findIndex((x) => x._id === req.params.id);
    if (i === -1) return res.status(404).json({ message: 'appointment not found' });
    appointments.splice(i, 1);
    res.json({ message: 'Appointment deleted successfully' });
  });
  return router;
}

module.exports = { createDemoRouter };
