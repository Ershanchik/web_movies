# Assignment 1 - Server-Side Programming Fundamentals with Node.js

**Student:** Yerulan Baimbet
**Group:** SE-2536
**Course:** Web Technologies 2 (Back End)
**Last digit of student ID / variant:** 2 - **Movies** (`/api/movies`, filter by `genre`)

## Project description

A small REST-style JSON API for managing movies, written in pure Node.js with no frameworks and no runtime dependencies. Clients can create, read, update, delete and filter movies. Data is stored in `data/movies.json`, so it survives a server restart.

## Technologies

- Node.js 22 or newer (CommonJS modules)
- Built-in modules only: `http`, `fs/promises`, `path`, `url` (the `URL` class), `crypto`
- Postman for testing, Git and GitHub for version control

## Project structure

```text
assignment1-movies/
├── src/
│   ├── server.js     # creates the server, logger, top-level error handling
│   ├── router.js     # matches method + path (and :id) to a handler
│   ├── handlers.js   # one function per endpoint
│   ├── storage.js    # readAll() / writeAll() with fs/promises
│   ├── validate.js   # validation rules for movies
│   └── utils.js      # sendJson(), sendError(), parseBody(), HttpError
├── data/
│   └── movies.json   # 7 sample movies
├── postman/
│   └── assignment1.postman_collection.json
├── package.json
├── .gitignore
└── README.md
```

## Installation

```bash
npm install
```

There are no dependencies, so this only prepares the project.

## Run the server

```bash
npm start
```

The server listens on `process.env.PORT`, or on port `3000` if it is not set:

```bash
PORT=4000 npm start
```

## Development mode

```bash
npm run dev
```

This uses `node --watch`, so the server restarts when a file changes.

## Movie fields

| Field | Type | Rules |
|---|---|---|
| `title` | string | required, not empty |
| `genre` | string | required, not empty |
| `year` | integer | optional, from 1888 to the current year |
| `rating` | number | optional, from 0 to 10 |
| `id` | string | set by the server (`crypto.randomUUID()`) |
| `createdAt` | ISO 8601 string | set by the server |
| `updatedAt` | ISO 8601 string | set by the server |

`id`, `createdAt`, `updatedAt` and any unknown fields sent by the client are ignored and not saved.

## API endpoints

| Method | Path | Action | Success | Errors |
|---|---|---|---|---|
| GET | `/` | API info | 200 | - |
| GET | `/api/movies` | List all movies, optional `?genre=<value>` | 200 | - |
| GET | `/api/movies/:id` | Get one movie | 200 | 404 |
| POST | `/api/movies` | Create a movie | 201 + `Location` header | 400 |
| PUT | `/api/movies/:id` | Replace a movie (all required fields) | 200 | 400, 404 |
| PATCH | `/api/movies/:id` | Update only the fields sent | 200 | 400, 404 |
| DELETE | `/api/movies/:id` | Delete a movie | 204, empty body | 404 |
| any | unknown path | - | - | 404 |
| any | known path, unsupported method | - | - | 405 + `Allow` header |
| any | unexpected server error | - | - | 500 |

For PUT and PATCH the server first checks that the movie exists (404) and only then checks the body (400).

## curl examples

```bash
# API info
curl http://localhost:3000/

# List all movies
curl http://localhost:3000/api/movies

# Filter by genre (case-insensitive, exact match)
curl "http://localhost:3000/api/movies?genre=sci-fi"

# Get one movie
curl http://localhost:3000/api/movies/<id>

# Create a movie (-i shows the Location header)
curl -i -X POST http://localhost:3000/api/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"Dune","genre":"Sci-Fi","year":2021,"rating":8.0}'

# Replace a movie
curl -X PUT http://localhost:3000/api/movies/<id> \
  -H "Content-Type: application/json" \
  -d '{"title":"Dune: Part One","genre":"Adventure","year":2021,"rating":8.1}'

# Update one field
curl -X PATCH http://localhost:3000/api/movies/<id> \
  -H "Content-Type: application/json" \
  -d '{"rating":9.5}'

# Delete a movie
curl -i -X DELETE http://localhost:3000/api/movies/<id>
```

On Windows PowerShell use `curl.exe` and put the JSON in a file (`-d "@body.json"`), or use Postman.

## Request body examples

POST or PUT:

```json
{
  "title": "Inception",
  "genre": "Sci-Fi",
  "year": 2010,
  "rating": 8.8
}
```

PATCH (any subset of the fields):

```json
{
  "rating": 9.0
}
```

## Response examples

One movie (`201`, `200`):

```json
{
  "data": {
    "id": "3f1c2a9e-7b4d-4c1e-9a2f-5d8e6b7c0a11",
    "title": "Inception",
    "genre": "Sci-Fi",
    "year": 2010,
    "rating": 8.8,
    "createdAt": "2026-12-20T10:15:30.000Z",
    "updatedAt": "2026-12-20T10:15:30.000Z"
  }
}
```

A list (`200`):

```json
{
  "count": 2,
  "data": []
}
```

## Error response examples

Validation error (`400`) - all problems are listed:

```json
{
  "error": {
    "status": 400,
    "message": "Validation failed",
    "details": [
      "title is required",
      "genre is required",
      "year must be an integer between 1888 and 2026",
      "rating must be a number between 0 and 10"
    ]
  }
}
```

Invalid JSON, empty body, or a body that is not a JSON object (`400`):

```json
{
  "error": {
    "status": 400,
    "message": "Invalid JSON in request body"
  }
}
```

Not found (`404`):

```json
{
  "error": {
    "status": 404,
    "message": "Movie not found"
  }
}
```

Method not allowed (`405`, with header `Allow: GET, POST`):

```json
{
  "error": {
    "status": 405,
    "message": "Method not allowed"
  }
}
```

Unexpected error (`500`) - the client never sees a stack trace; the details are only printed in the server console:

```json
{
  "error": {
    "status": 500,
    "message": "Internal server error"
  }
}
```

## How data is stored

- All movies live in `data/movies.json` as a JSON array.
- `src/storage.js` reads and writes the file with `fs/promises` and `async/await`. No synchronous file methods are used.
- If the file is missing, it is created with `[]` automatically.
- Every change (POST, PUT, PATCH, DELETE) is written to the file immediately, so the data is still there after a restart.
- The file starts with 7 sample movies.

## Request logging

Every request is printed to the console when the response is finished (`res.on('finish')`):

```text
[2026-12-20T10:15:30.000Z] POST /api/movies 201 - 12ms
```

## Testing with Postman

1. Start the server: `npm start`.
2. In Postman choose **Import** and select `postman/assignment1.postman_collection.json`.
3. The collection variable `baseUrl` is already set to `http://localhost:3000`.
4. Run the requests in order (or use the Collection Runner). The **POST** request saves the new movie id into the `movieId` variable, and the next requests use it.
5. The `Error cases` folder contains: invalid JSON (400), validation error (400), movie not found (404), unsupported method (405).

## AI usage statement

AI was used while developing and checking this project. I used Claude (Anthropic) to generate the first version of the code, the Postman collection and this README, and to run and review the tests. I read and checked the code and I can explain every file.
