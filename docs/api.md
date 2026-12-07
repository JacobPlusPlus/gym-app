# Dokumentacja API

[Polski](#polski) | [English](#english)

---

## Polski

## 1. Opis

API GymApp umożliwia frontendowi pobieranie danych z backendu. Komunikacja odbywa się przez HTTPS (samopodpisany certyfikat z `certs/`), a dane są przesyłane w formacie JSON.

**Adres bazowy:** `https://localhost:3000`

Przy wywołaniach z `curl` wskaż certyfikat: `curl --cacert certs/localhost.pem https://localhost:3000/api/exercises`.

Endpointy są dostępne pod prefiksem `/api`.

## 2. Dostępne endpointy

| Metoda | Endpoint            | Opis                                      |
| ------ | ------------------- | ----------------------------------------- |
| POST   | `/api/auth/register` | Tworzy konto i rozpoczyna sesję           |
| POST   | `/api/auth/login`    | Loguje i rozpoczyna sesję                 |
| GET    | `/api/auth/me`       | Pobiera profil zalogowanego użytkownika   |
| PATCH  | `/api/auth/me`       | Aktualizuje profil zalogowanego użytkownika |
| POST   | `/api/auth/logout`   | Kończy bieżącą sesję                      |
| GET    | `/api/exercises`     | Pobiera listę ćwiczeń                     |
| GET    | `/api/plans`         | Pobiera presety i plany zalogowanego użytkownika |
| POST   | `/api/plans`         | Tworzy plan dla zalogowanego użytkownika        |
| DELETE | `/api/plans/:id`     | Usuwa własny plan treningowy                   |
| GET    | `/api/reports`       | Pobiera raporty zalogowanego użytkownika  |
| POST   | `/api/feedback`      | Wysyła opinię jako issue w repozytorium GitHub |

### Uwierzytelnianie

Po rejestracji lub logowaniu API zwraca token sesji, ważny przez 7 dni. Przekazuj go w nagłówku
`Authorization: Bearer <token>` przy endpointach profilu, planów i raportów.

#### POST `/api/auth/register`

Żądanie JSON:

```json
{ "username": "Jakub", "email": "jakub@example.com", "password": "minimum-8-znakow" }
```

`username` ma 3–50 znaków, `email` musi być prawidłowy, a `password` ma 8–128 znaków.
Odpowiedź `201 Created` zawiera `{ "user": { ... }, "token": "..." }`.
Duplikat nazwy lub adresu e-mail zwraca `409 Conflict`; nieprawidłowe dane zwracają `400 Bad Request`.

#### POST `/api/auth/login`

Żądanie JSON: `{ "email": "jakub@example.com", "password": "..." }`.
Odpowiedź `200 OK` ma taki sam format jak rejestracja. Błędne dane logowania zwracają `401 Unauthorized`.

#### GET `/api/auth/me` i PATCH `/api/auth/me`

Oba endpointy wymagają tokenu Bearer. GET zwraca `{ "user": { ... } }`.
PATCH przyjmuje dowolne z pól `username`, `email`, `weightKg` i `heightCm`; pola wagi i wzrostu
mogą mieć wartość `null`. Odpowiedź zawiera zaktualizowany obiekt `user`.

Obiekt `user` zawiera pola `id`, `username`, `email`, `weightKg`, `heightCm` i `createdAt`.

#### POST `/api/auth/logout`

Wymaga tokenu Bearer i unieważnia bieżącą sesję. Zwraca `204 No Content`.

Chronione endpointy zwracają `401 Unauthorized`, gdy tokenu brakuje, wygasł lub został unieważniony.

### Opinie (feedback)

#### POST `/api/feedback`

Wymaga tokenu Bearer. Tworzy publiczne issue w repozytorium GitHub (bez nazwy użytkownika).

```json
{ "type": "bug", "message": "Minutnik zatrzymuje się po 5 minutach" }
```

`type` to `bug`, `idea` lub `other`, a `message` ma 10–2000 znaków. Issue dostaje etykietę `feedback`
oraz `bug` lub `enhancement`. Odpowiedź `201 Created`: `{ "number": 42, "url": "https://github.com/..." }`.

Błędy: `400` nieprawidłowe dane, `429` ponad 5 opinii na godzinę od jednego użytkownika (50 łącznie),
`503` brak `GITHUB_TOKEN` / `GITHUB_REPO` w `backend/.env`, `502` GitHub odrzucił żądanie.

## 3. Ćwiczenia

### GET `/api/exercises`

Pobiera wszystkie ćwiczenia z tabeli `exercises`, posortowane według identyfikatora.

**Parametry:** brak.

**Przykładowa odpowiedź – 200 OK:**

```json
[
  {
    "id": 1,
    "name": "Bench Press",
    "equipment": "Barbell",
    "muscleGroup": "Chest",
    "image": "bench-press.jpg",
    "difficulty": "Intermediate"
  }
]
```

Każdy element zawiera:

| Pole          | Typ    | Opis                                                   |
| ------------- | ------ | ------------------------------------------------------ |
| `id`          | number | Identyfikator ćwiczenia                                |
| `name`        | string | Nazwa ćwiczenia                                        |
| `equipment`   | string | Wymagany sprzęt                                        |
| `muscleGroup` | string | Grupa mięśniowa                                        |
| `image`       | string | Nazwa pliku obrazu (z `frontend/src/assets/exercises`) |
| `difficulty`  | string | Poziom trudności                                       |

**Błąd – 500 Internal Server Error:**

```json
{
  "error": "Database error"
}
```

## 4. Plany treningowe

### GET `/api/plans`

Wymaga tokenu Bearer. Zwraca 12 wspólnych presetów oraz prywatne plany bieżącego użytkownika.
Plany innych użytkowników nie są zwracane. `isPreset` ma wartość `true` dla presetów i `false`
dla prywatnych planów.

Przykładowa odpowiedź `200 OK`:

```json
[
  {
    "id": 1,
    "name": "Push — Classic Strength",
    "slug": "push-classic-strength",
    "subtitle": "Chest, shoulders, and triceps",
    "category": "Push",
    "difficulty": "Intermediate",
    "durationMin": 60,
    "isPreset": true,
    "items": [
      {
        "exerciseId": 3,
        "name": "Barbell Bench Press",
        "equipment": "Barbell",
        "muscleGroup": "Chest",
        "image": "barbell-bench-press.jpg",
        "difficulty": "Intermediate",
        "sets": 4,
        "reps": 6
      }
    ]
  }
]
```

Każdy plan zawiera metadane oraz `items` w kolejności wykonywania ćwiczeń. Każdy element zawiera
identyfikator i dane ćwiczenia oraz liczbę serii i wspólną liczbę powtórzeń dla każdej serii.

Brak lub nieprawidłowy token zwraca `401 Unauthorized`; błąd bazy danych zwraca `500 Internal Server Error`.

### POST `/api/plans`

Wymaga tokenu Bearer. Tworzy prywatny plan dla zalogowanego użytkownika. Właściciel jest ustalany
z sesji, a zapis planu i ćwiczeń odbywa się w jednej transakcji.

Przykładowe żądanie:

```json
{
  "name": "My Upper Body",
  "subtitle": "A personal workout",
  "category": "Upper Body",
  "difficulty": "Beginner",
  "durationMin": 45,
  "items": [
    { "exerciseId": 3, "sets": 3, "reps": 10 },
    { "exerciseId": 4, "sets": 2, "reps": 8 }
  ]
}
```

`name` jest wymagane (maks. 100 znaków), `subtitle` opcjonalne (maks. 120), `category` wymagane
(maks. 40), `difficulty` musi mieć wartość `Beginner`, `Intermediate` lub `Advanced`, a `durationMin`
musi być dodatnią liczbą całkowitą. `items` zawiera od 1 do 50 pozycji; każda wymaga istniejącego
`exerciseId` i dodatnich całkowitych `sets` oraz `reps`. Jedno `reps` określa wspólny cel dla
wszystkich serii danego ćwiczenia.

Odpowiedź `201 Created` zawiera utworzony plan z `slug: null`, `isPreset: false` oraz ćwiczeniami.
Błędne dane lub nieistniejące ID ćwiczenia zwracają `400 Bad Request`; brak albo nieprawidłowy token
zwraca `401 Unauthorized`.

### PUT `/api/plans/:id`

Wymaga tokenu Bearer. Aktualizuje prywatny plan należący do zalogowanego użytkownika. Właściciel nie
jest przyjmowany z body, a `user_id` i `slug` planu pozostają niezmienione. Preset, cudzy plan
i nieistniejący plan zwracają jednakowe `404 Not Found`; nieprawidłowe ID lub dane oraz nieistniejące
ID ćwiczeń zwracają `400 Bad Request`. Brak albo nieprawidłowy token zwraca `401 Unauthorized`.

Żądanie ma ten sam format co `POST /api/plans`. Metadane planu i jego ćwiczenia są aktualizowane
w jednej transakcji; `sets` i wspólne całkowite `reps` muszą być dodatnie. Sukces zwraca `200 OK`
z pełnym planem w takim samym formacie jak `GET /api/plans`. Błąd serwera zwraca `500`.

### DELETE `/api/plans/:id`

Wymaga tokenu Bearer. Trwale usuwa plan wyłącznie wtedy, gdy należy on do zalogowanego użytkownika.
Preset, cudzy plan i nieistniejący plan zwracają jednakowe `404 Not Found`; nieprawidłowe ID zwraca
`400 Bad Request`. Sukces zwraca `204 No Content`.

Wpisy `plan_exercises` są usuwane automatycznie. Powiązane sesje treningowe pozostają w bazie,
a ich `plan_id` jest ustawiane na `NULL`.

## 5. Raporty treningowe

### GET `/api/reports`

Pobiera dane wykorzystywane do wyświetlania statystyk i historii treningów użytkownika z aktywnej sesji.

**Wymagany nagłówek:** `Authorization: Bearer <token>`.

**Przykładowa odpowiedź – 200 OK:**

```json
{
  "summary": {
    "workouts": 12,
    "minutes": 840,
    "sets": 96,
    "reps": 720,
    "volume": "12500"
  },
  "workouts": [
    {
      "id": 1,
      "workoutDate": "2026-11-20",
      "planName": "Push Day",
      "durationMin": 60,
      "sets": 12
    }
  ],
  "weeklyActivity": [
    {
      "weekStart": "2026-11-16",
      "workouts": 3
    }
  ],
  "records": [
    {
      "name": "Bench Press",
      "bestWeight": "80"
    }
  ]
}
```

Przykład przedstawia strukturę odpowiedzi. Wartości są przykładowe.

**Uwaga:** `volume` i `bestWeight` są zwracane jako tekst (PostgreSQL zwraca typ `numeric` jako string). Przed obliczeniami zamień je przez `Number(...)`.

**Struktura odpowiedzi:**

| Pole             | Opis                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `summary`        | Podsumowanie aktywności treningowej                                                      |
| `workouts`       | Lista maksymalnie 8 ostatnich treningów                                                  |
| `weeklyActivity` | Liczba treningów w każdym z 8 tygodni, łącznie z bieżącym                                |
| `records`        | Maksymalnie 3 ćwiczenia z najwyższym zarejestrowanym ciężarem (bez ćwiczeń z ciężarem 0) |

**Pola `summary`:**

| Pole       | Typ    | Opis                                                        |
| ---------- | ------ | ----------------------------------------------------------- |
| `workouts` | number | Liczba treningów                                            |
| `minutes`  | number | Łączny czas treningów w minutach                            |
| `sets`     | number | Łączna liczba serii                                         |
| `reps`     | number | Łączna liczba powtórzeń                                     |
| `volume`   | string | Łączny tonaż (suma `reps × weight_kg`), zwracany jako tekst |

**Pola elementu `workouts`:**

| Pole          | Typ    | Opis                                  |
| ------------- | ------ | ------------------------------------- |
| `id`          | number | Identyfikator treningu                |
| `workoutDate` | string | Data treningu (`YYYY-MM-DD`)          |
| `planName`    | string | Nazwa planu lub `Independent workout` |
| `durationMin` | number | Czas treningu w minutach              |
| `sets`        | number | Liczba serii                          |

**Pola elementu `weeklyActivity`:**

| Pole        | Typ    | Opis                                     |
| ----------- | ------ | ---------------------------------------- |
| `weekStart` | string | Data rozpoczęcia tygodnia (`YYYY-MM-DD`) |
| `workouts`  | number | Liczba treningów w danym tygodniu        |

**Pola elementu `records`:**

| Pole         | Typ    | Opis                                                  |
| ------------ | ------ | ----------------------------------------------------- |
| `name`       | string | Nazwa ćwiczenia                                       |
| `bestWeight` | string | Największy zarejestrowany ciężar, zwracany jako tekst |

**Błąd – 500 Internal Server Error:**

```json
{
  "error": "Could not load workout reports"
}
```

## 6. Obsługa błędów

API wykorzystuje standardowe kody statusu HTTP:

| Kod                         | Znaczenie                                                       |
| --------------------------- | --------------------------------------------------------------- |
| `200 OK`                    | Żądanie zakończone powodzeniem                                  |
| `500 Internal Server Error` | Błąd podczas przetwarzania żądania lub pobierania danych z bazy |

W przypadku błędu backend zwraca odpowiedź JSON zawierającą pole `error` z opisem problemu.

## 7. Komunikacja z frontendem

Frontend korzysta z endpointów API za pomocą żądań `fetch()`.

W konfiguracji Vite ustawiono proxy:

- Żądania rozpoczynające się od `/api` są przekazywane do `https://localhost:3000`.
- Dzięki temu frontend może korzystać ze ścieżek względnych, np. `/api/exercises`.
  Przykład:

```javascript
const response = await fetch('/api/exercises');

if (!response.ok) {
  throw new Error('Failed to fetch exercises');
}

const exercises = await response.json();
```

## 8. Aktualne ograniczenia API

- API udostępnia rejestrację, logowanie, wylogowanie i edycję podstawowych danych profilu.
- Endpoint raportów odczytuje identyfikator z sesji i nie przyjmuje identyfikatora użytkownika od klienta.
- Właściciel może edytować prywatne plany przez `PUT /api/plans/:id`; zapisywanie i edycja
  ukończonych treningów nie są jeszcze dostępne przez API.

---

## English

## 1. Overview

The GymApp API allows the frontend to retrieve data from the backend. Communication uses HTTPS (self-signed certificate from `certs/`), and data is transferred in JSON format.

**Base URL:** `https://localhost:3000`

When calling it with `curl`, point it at the certificate: `curl --cacert certs/localhost.pem https://localhost:3000/api/exercises`.

All endpoints use the `/api` prefix.

## 2. Available Endpoints

| Method | Endpoint            | Description                                  |
| ------ | ------------------- | -------------------------------------------- |
| POST   | `/api/auth/register` | Creates an account and starts a session     |
| POST   | `/api/auth/login`    | Signs in and starts a session               |
| GET    | `/api/auth/me`       | Retrieves the authenticated user's profile  |
| PATCH  | `/api/auth/me`       | Updates the authenticated user's profile    |
| POST   | `/api/auth/logout`   | Ends the current session                    |
| GET    | `/api/exercises`     | Retrieves the exercise list                 |
| GET    | `/api/plans`         | Retrieves presets and the authenticated user's plans |
| POST   | `/api/plans`         | Creates a plan for the authenticated user        |
| DELETE | `/api/plans/:id`     | Deletes the authenticated user's own plan       |
| GET    | `/api/reports`       | Retrieves reports for the authenticated user |
| POST   | `/api/feedback`      | Sends feedback as an issue in the GitHub repository |

### Authentication

Registration and login return a session token valid for 7 days. Send it in the
`Authorization: Bearer <token>` header for profile, plan and report endpoints.

#### POST `/api/auth/register`

JSON request:

```json
{ "username": "Jakub", "email": "jakub@example.com", "password": "at-least-8-characters" }
```

`username` must be 3–50 characters, `email` must be valid, and `password` must be 8–128 characters.
The `201 Created` response contains `{ "user": { ... }, "token": "..." }`.
Duplicate usernames or emails return `409 Conflict`; invalid input returns `400 Bad Request`.

#### POST `/api/auth/login`

JSON request: `{ "email": "jakub@example.com", "password": "..." }`.
The `200 OK` response has the same structure as registration. Invalid credentials return `401 Unauthorized`.

#### GET `/api/auth/me` and PATCH `/api/auth/me`

Both endpoints require a Bearer token. GET returns `{ "user": { ... } }`.
PATCH accepts any of `username`, `email`, `weightKg` and `heightCm`; weight and height may be `null`.
The response contains the updated `user` object.

The `user` object contains `id`, `username`, `email`, `weightKg`, `heightCm` and `createdAt`.

#### POST `/api/auth/logout`

Requires a Bearer token and revokes the current session. Returns `204 No Content`.

Protected endpoints return `401 Unauthorized` when the token is missing, expired or revoked.

### Feedback

#### POST `/api/feedback`

Requires a Bearer token. Creates a public issue in the GitHub repository (without the username).

```json
{ "type": "bug", "message": "The workout timer stops after 5 minutes" }
```

`type` is `bug`, `idea` or `other`, and `message` must be 10–2000 characters. The issue is labelled
`feedback`, plus `bug` or `enhancement`. The `201 Created` response is `{ "number": 42, "url": "https://github.com/..." }`.

Errors: `400` invalid input, `429` more than 5 messages per hour from one user (50 in total),
`503` `GITHUB_TOKEN` / `GITHUB_REPO` missing from `backend/.env`, `502` GitHub refused the request.

## 3. Exercises

### GET `/api/exercises`

Retrieves all exercises from the `exercises` table, ordered by ID.

**Parameters:** none.

**Example response – 200 OK:**

```json
[
  {
    "id": 1,
    "name": "Bench Press",
    "equipment": "Barbell",
    "muscleGroup": "Chest",
    "image": "bench-press.jpg",
    "difficulty": "Intermediate"
  }
]
```

Each item contains:

| Field         | Type   | Description                                            |
| ------------- | ------ | ------------------------------------------------------ |
| `id`          | number | Exercise identifier                                    |
| `name`        | string | Exercise name                                          |
| `equipment`   | string | Required equipment                                     |
| `muscleGroup` | string | Target muscle group                                    |
| `image`       | string | Image file name (from `frontend/src/assets/exercises`) |
| `difficulty`  | string | Difficulty level                                       |

**Error – 500 Internal Server Error:**

```json
{
  "error": "Database error"
}
```

## 4. Workout Plans

### GET `/api/plans`

Requires a Bearer token. Returns the 12 shared presets and private plans belonging to the authenticated
user. Plans belonging to other users are not returned. Presets have `isPreset: true`; private plans
have `isPreset: false`.

Example `200 OK` response:

```json
[
  {
    "id": 1,
    "name": "Push — Classic Strength",
    "slug": "push-classic-strength",
    "subtitle": "Chest, shoulders, and triceps",
    "category": "Push",
    "difficulty": "Intermediate",
    "durationMin": 60,
    "isPreset": true,
    "items": [
      {
        "exerciseId": 3,
        "name": "Barbell Bench Press",
        "equipment": "Barbell",
        "muscleGroup": "Chest",
        "image": "barbell-bench-press.jpg",
        "difficulty": "Intermediate",
        "sets": 4,
        "reps": 6
      }
    ]
  }
]
```

Each plan contains its metadata and an `items` array ordered by exercise position. Each item contains
the exercise ID and details, plus the number of sets and a shared reps target for those sets.

A missing or invalid token returns `401 Unauthorized`; a database error returns `500 Internal Server Error`.

### POST `/api/plans`

Requires a Bearer token. Creates a private plan owned by the authenticated user. Ownership is derived
from the session, not the request body. The plan and its exercises are inserted in one transaction.

Example request:

```json
{
  "name": "My Upper Body",
  "subtitle": "A personal workout",
  "category": "Upper Body",
  "difficulty": "Beginner",
  "durationMin": 45,
  "items": [
    { "exerciseId": 3, "sets": 3, "reps": 10 },
    { "exerciseId": 4, "sets": 2, "reps": 8 }
  ]
}
```

`name` is required (max 100 characters), `subtitle` is optional (max 120), `category` is required
(max 40), `difficulty` must be `Beginner`, `Intermediate` or `Advanced`, and `durationMin` must be a
positive integer. `items` contains 1–50 entries; each needs an existing `exerciseId` and positive
integer `sets` and `reps`. A single `reps` value is the shared target for all sets of that exercise.

The `201 Created` response contains the new plan with `slug: null`, `isPreset: false` and its exercises.
Invalid data or unknown exercise IDs return `400 Bad Request`; a missing or invalid token returns
`401 Unauthorized`.

### PUT `/api/plans/:id`

Requires a Bearer token. Updates a private plan owned by the authenticated user. Ownership is never
accepted from the request body, and the plan's `user_id` and `slug` remain unchanged. A preset,
another user's plan and a missing plan return the same `404 Not Found`; an invalid ID, invalid data
or unknown exercise IDs return `400 Bad Request`. A missing or invalid token returns `401 Unauthorized`.

The request uses the same format as `POST /api/plans`. Plan metadata and exercises are updated in one
transaction; `sets` and the shared integer `reps` target must be positive. Success returns `200 OK`
with the complete plan in the same format as `GET /api/plans`. A server error returns `500`.

### DELETE `/api/plans/:id`

Requires a Bearer token. Permanently deletes a plan only when it belongs to the authenticated user.
A preset, another user's plan and a missing plan return the same `404 Not Found`; an invalid ID returns
`400 Bad Request`. Success returns `204 No Content`.

The plan's `plan_exercises` rows are deleted automatically. Linked workouts remain in the database
with `plan_id` set to `NULL`.

## 5. Workout Reports

### GET `/api/reports`

Retrieves workout statistics and history for the user with the active session.

**Required header:** `Authorization: Bearer <token>`.

**Example response – 200 OK:**

```json
{
  "summary": {
    "workouts": 12,
    "minutes": 840,
    "sets": 96,
    "reps": 720,
    "volume": "12500"
  },
  "workouts": [
    {
      "id": 1,
      "workoutDate": "2026-11-20",
      "planName": "Push Day",
      "durationMin": 60,
      "sets": 12
    }
  ],
  "weeklyActivity": [
    {
      "weekStart": "2026-11-16",
      "workouts": 3
    }
  ],
  "records": [
    {
      "name": "Bench Press",
      "bestWeight": "80"
    }
  ]
}
```

The example shows the response structure. The values are illustrative.

**Note:** `volume` and `bestWeight` are returned as text (PostgreSQL returns `numeric` as a string). Convert them with `Number(...)` before doing calculations.

**Response structure:**

| Field            | Description                                                                         |
| ---------------- | ----------------------------------------------------------------------------------- |
| `summary`        | Workout activity summary                                                            |
| `workouts`       | List of up to 8 most recent workouts                                                |
| `weeklyActivity` | Number of workouts in each of 8 weeks, including the current week                   |
| `records`        | Up to 3 exercises with the highest recorded weight (zero-weight exercises excluded) |

**`summary` fields:**

| Field      | Type   | Description                                                |
| ---------- | ------ | ---------------------------------------------------------- |
| `workouts` | number | Number of workouts                                         |
| `minutes`  | number | Total workout duration in minutes                          |
| `sets`     | number | Total number of sets                                       |
| `reps`     | number | Total number of repetitions                                |
| `volume`   | string | Total volume (sum of `reps × weight_kg`), returned as text |

**`workouts` item fields:**

| Field         | Type   | Description                        |
| ------------- | ------ | ---------------------------------- |
| `id`          | number | Workout identifier                 |
| `workoutDate` | string | Workout date (`YYYY-MM-DD`)        |
| `planName`    | string | Plan name or `Independent workout` |
| `durationMin` | number | Workout duration in minutes        |
| `sets`        | number | Number of sets                     |

**`weeklyActivity` item fields:**

| Field       | Type   | Description                         |
| ----------- | ------ | ----------------------------------- |
| `weekStart` | string | Week start date (`YYYY-MM-DD`)      |
| `workouts`  | number | Number of workouts during that week |

**`records` item fields:**

| Field        | Type   | Description                               |
| ------------ | ------ | ----------------------------------------- |
| `name`       | string | Exercise name                             |
| `bestWeight` | string | Highest recorded weight, returned as text |

**Error – 500 Internal Server Error:**

```json
{
  "error": "Could not load workout reports"
}
```

## 6. Error Handling

The API uses standard HTTP status codes:

| Code                        | Description                                                                |
| --------------------------- | -------------------------------------------------------------------------- |
| `200 OK`                    | Request completed successfully                                             |
| `500 Internal Server Error` | An error occurred while processing the request or retrieving database data |

When an error occurs, the backend returns a JSON response containing an `error` field with a description.

## 7. Frontend Communication

The frontend accesses API endpoints using `fetch()` requests.

Vite is configured with a proxy:

- Requests starting with `/api` are forwarded to `https://localhost:3000`.
- The frontend can use relative paths, for example `/api/exercises`.
  Example:

```javascript
const response = await fetch('/api/exercises');

if (!response.ok) {
  throw new Error('Failed to fetch exercises');
}

const exercises = await response.json();
```

## 8. Current API Limitations

- The API supports registration, sign-in, sign-out and editing basic profile details.
- The reports endpoint reads the user ID from the session and does not accept a client-supplied user ID.
- Plan owners can edit private plans with `PUT /api/plans/:id`; saving or editing completed workouts
  is not yet available through the API.
