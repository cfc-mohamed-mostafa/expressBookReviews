const express = require('express');
const jwt = require('jsonwebtoken');
const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const books = require('./booksdb');

const hashPassword = promisify(scrypt);
const authenticated = express.Router();
const users = new Map();
const tokenSecret = process.env.JWT_SECRET || randomBytes(32);
const dummySalt = randomBytes(16);
const dummyHash = randomBytes(64);

function validCredentials(username, password) {
  return typeof username === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(username) &&
    typeof password === 'string' && Buffer.byteLength(password, 'utf8') >= 8 &&
    Buffer.byteLength(password, 'utf8') <= 128;
}

async function registerUser(req, res, next) {
  const { username, password } = req.body || {};
  if (!validCredentials(username, password)) {
    return res.status(400).json({ message: 'Provide a valid username and a password of 8 to 128 bytes.' });
  }
  if (users.has(username)) return res.status(409).json({ message: 'Username already registered.' });
  try {
    const salt = randomBytes(16);
    const passwordHash = await hashPassword(password, salt, 64);
    if (users.has(username)) return res.status(409).json({ message: 'Username already registered.' });
    users.set(username, { salt, passwordHash });
    res.status(201).json({ message: 'User registered successfully.' });
  } catch (error) {
    next(error);
  }
}

authenticated.post('/login', async (req, res, next) => {
  const { username, password } = req.body || {};
  if (!validCredentials(username, password)) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }
  try {
    const user = users.get(username);
    const hash = await hashPassword(password, user?.salt || dummySalt, 64);
    if (!timingSafeEqual(hash, user?.passwordHash || dummyHash) || !user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }
    req.session.regenerate(error => {
      if (error) return next(error);
      req.session.accessToken = jwt.sign({ sub: username }, tokenSecret, {
        algorithm: 'HS256', expiresIn: '1h'
      });
      req.session.save(error => {
        if (error) return next(error);
        res.json({ message: 'Login successful.' });
      });
    });
  } catch (error) {
    next(error);
  }
});

function requireLogin(req, res, next) {
  try {
    const claims = jwt.verify(req.session?.accessToken, tokenSecret, { algorithms: ['HS256'] });
    if (!users.has(claims.sub)) return res.status(401).json({ message: 'Please log in.' });
    req.username = claims.sub;
    next();
  } catch {
    res.status(401).json({ message: 'Please log in.' });
  }
}

function getReviews(req, res, next) {
  const { isbn } = req.params;
  if (!Object.hasOwn(books, isbn)) return res.status(404).json({ message: 'Book not found.' });
  req.reviews = books[isbn].reviews;
  next();
}

authenticated.put('/auth/review/:isbn', getReviews, (req, res) => {
  const review = req.body?.review ?? req.query.review;
  if (typeof review !== 'string' || review.trim().length === 0 || review.length > 2000) {
    return res.status(400).json({ message: 'Provide a review of 1 to 2000 characters.' });
  }
  const exists = Object.hasOwn(req.reviews, req.username);
  Object.defineProperty(req.reviews, req.username, {
    value: review.trim(), enumerable: true, writable: true, configurable: true
  });
  res.json({ message: exists ? 'Review updated successfully.' : 'Review added successfully.', reviews: req.reviews });
});

authenticated.delete('/auth/review/:isbn', getReviews, (req, res) => {
  if (!Object.hasOwn(req.reviews, req.username)) {
    return res.status(404).json({ message: 'No review to delete for this user.' });
  }
  delete req.reviews[req.username];
  res.json({ message: 'Review deleted successfully.', reviews: req.reviews });
});

module.exports = { authenticated, registerUser, requireLogin };
