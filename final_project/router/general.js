const express = require('express');
const axios = require('axios');
const books = require('./booksdb');
const { registerUser } = require('./auth_users');
const general = express.Router();

const match = (left, right) => left.toLowerCase() === right.trim().toLowerCase();
function filterBooks(field, value) {
  return Object.fromEntries(Object.entries(books).filter(([, book]) => match(book[field], value)));
}
function findBook(isbn) {
  return Object.hasOwn(books, isbn) ? books[isbn] : undefined;
}

// The public routes below read the starter catalog directly.
general.post('/register', registerUser);
general.get('/', (req, res) => res.json(books));
general.get('/isbn/:isbn', (req, res) => {
  const book = findBook(req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  res.json(book);
});
general.get('/author/:author', (req, res) => res.json(filterBooks('author', req.params.author)));
general.get('/title/:title', (req, res) => res.json(filterBooks('title', req.params.title)));
general.get('/review/:isbn', (req, res) => {
  const book = findBook(req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  res.json(book.reviews);
});

// The four lab exercises call the public API over HTTP using Axios.
const api = axios.create({
  baseURL: `http://127.0.0.1:${process.env.PORT || 5000}`,
  proxy: false,
  timeout: 3000,
  maxRedirects: 0
});
async function getAllBooks() {
  const response = await api.get('/');
  return response.data;
}
function getBooksByISBN(isbn) {
  return api.get(`/isbn/${encodeURIComponent(isbn)}`).then(response => response.data);
}
function getBooksByAuthor(author) {
  return api.get(`/author/${encodeURIComponent(author)}`).then(response => response.data);
}
async function getBooksByTitle(title) {
  const response = await api.get(`/title/${encodeURIComponent(title)}`);
  return response.data;
}
function asyncRoute(fetchBooks, param) {
  return async (req, res) => {
    try {
      res.json(await fetchBooks(param ? req.params[param] : undefined));
    } catch (error) {
      const status = error.response?.status;
      if (status === 404) return res.status(404).json(error.response.data);
      res.status(502).json({ message: 'Could not retrieve books from the catalog.' });
    }
  };
}
general.get('/async/books', asyncRoute(getAllBooks));
general.get('/async/isbn/:isbn', asyncRoute(getBooksByISBN, 'isbn'));
general.get('/async/author/:author', asyncRoute(getBooksByAuthor, 'author'));
general.get('/async/title/:title', asyncRoute(getBooksByTitle, 'title'));

module.exports = { general, getAllBooks, getBooksByISBN, getBooksByAuthor, getBooksByTitle };
