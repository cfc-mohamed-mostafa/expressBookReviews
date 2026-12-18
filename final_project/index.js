const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
const { authenticated, requireLogin } = require('./router/auth_users');
const { general } = require('./router/general');

const app = express();
const port = Number(process.env.PORT || 5000);
const host = process.env.HOST || '127.0.0.1';
const useSecureCookies = process.env.NODE_ENV === 'production';
app.disable('x-powered-by');
app.set('json spaces', 2);
app.use(express.json({ limit: '16kb' }));
app.use('/customer', session({
  secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: useSecureCookies, maxAge: 60 * 60 * 1000 }
}));
app.use('/customer/auth', requireLogin);
app.use('/customer', authenticated);
app.use('/', general);
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({ message: status < 500 ? 'Invalid request.' : 'Internal server error.' });
});
app.listen(port, host, () => console.log(`Book Review API listening on ${host}:${port}`));
