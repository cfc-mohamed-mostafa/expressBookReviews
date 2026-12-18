# Express Book Reviews

An Express API for the IBM Skills Network book review lab. The starter catalog, registrations, and reviews are stored in memory and reset when the server restarts. This is a local lab app, not a production service.

Run `npm ci` and `npm start` from `final_project`. The default address is `http://127.0.0.1:5000`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | List the catalog |
| GET | `/isbn/:isbn` | Get a book by ISBN |
| GET | `/author/:author` | Filter by author |
| GET | `/title/:title` | Filter by title |
| GET | `/review/:isbn` | Read a book's reviews |
| POST | `/register` | Register with a JSON username and password |
| POST | `/customer/login` | Sign in and start a session |
| PUT | `/customer/auth/review/:isbn` | Add or update your review, using `review` in JSON or the query string |
| DELETE | `/customer/auth/review/:isbn` | Delete your review |

The authenticated review routes use the session cookie returned at sign-in. For example, save the cookie with `curl -c cookies.txt` at login and send it back with `curl -b cookies.txt` for review requests.

The four Axios exercises are in `router/general.js`. The functions call the public API with promises or async/await and are also available through `/async/books`, `/async/isbn/:isbn`, `/async/author/:author`, and `/async/title/:title`.
