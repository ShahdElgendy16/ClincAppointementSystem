var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var connected = require("./config/db");

var DoctorsRoutes = require("./routes/doctor.routes");
var PatientsRoutes = require("./routes/patient.routes");
var AppointmentRoutes = require("./routes/appointment.routes");
var errorHandler = require("./middleware/errorHandler");
var { createDemoRouter } = require("./demo");

var app = express();

// With MONGO_URL set (local / real deployment) use MongoDB as before.
// Without it (free live demo) serve seeded in-memory demo data.
var useDemoData = !process.env.MONGO_URL;
if (!useDemoData) {
  connected();
}

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

if (useDemoData) {
  app.use('/', createDemoRouter());
} else {
  app.get('/health', function (req, res) {
    res.json({ status: 'ok', mode: 'mongodb' });
  });
  app.get('/', function (req, res) {
    res.json({
      message: 'Clinic Appointment System API',
      endpoints: ['/doctors', '/patients', '/appointments', '/health']
    });
  });
  app.use('/doctors', DoctorsRoutes);
  app.use('/patients', PatientsRoutes);
  app.use('/appointments', AppointmentRoutes);
}

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

app.use(errorHandler);

module.exports = app;
