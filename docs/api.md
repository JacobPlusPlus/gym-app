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

| Metoda | Endpoint         | Opis                                  |
| ------ | ---------------- | ------------------------------------- |
| GET    | `/api/exercises` | Pobiera listę ćwiczeń                 |
| GET    | `/api/plans`     | Pobiera plany treningowe z ćwiczeniami |
| POST   | `/api/workouts`  | Zapisuje ukończony trening i jego serie |
| GET    | `/api/reports`   | Pobiera dane do raportów treningowych |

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

Zwraca plany użytkownika demo (`user_id = 1`) wraz z ćwiczeniami, liczbą planowanych serii i powtórzeń.

**Przykładowa odpowiedź – 200 OK:**

```json
[
  {
    "id": 1,
    "name": "Day 1",
    "exercises": [
      {
        "id": 3,
        "name": "Barbell Bench Press",
        "muscleGroup": "Chest",
        "sets": 4,
        "reps": 8
      }
    ]
  }
]
```

## 5. Zapisywanie wykonanego treningu

### POST `/api/workouts`

Zapisuje trening w tabeli `workouts` i każdą wykonaną serię w `workout_sets`. Plan musi należeć do użytkownika demo, a ćwiczenia muszą być częścią wybranego planu. Zapis treningu i serii jest transakcyjny.

**Przykładowe żądanie:**

```json
{
  "planId": 1,
  "workoutDate": "2026-12-10",
  "durationMin": 58,
  "exercises": [
    {
      "exerciseId": 3,
      "sets": [
        { "reps": 8, "weightKg": 70 },
        { "reps": 7, "weightKg": 70 }
      ]
    }
  ]
}
```

`workoutDate` musi być datą w formacie `YYYY-MM-DD`; `durationMin` liczbą całkowitą od 1 do 1440. Każde ćwiczenie musi zawierać co najmniej jedną serię, a seria dodatnią liczbę powtórzeń i ciężar od 0 do 999.99 kg.

**Odpowiedź – 201 Created:**

```json
{ "id": 4 }
```

**Błędy:** `400 Bad Request` dla nieprawidłowych danych lub ćwiczeń spoza planu, `404 Not Found` gdy plan nie istnieje lub nie należy do użytkownika, `500 Internal Server Error` gdy zapis się nie powiedzie.

## 6. Raporty treningowe

### GET `/api/reports`

Pobiera dane wykorzystywane do wyświetlania statystyk i historii treningów.

**Parametry:** brak.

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

## 7. Obsługa błędów

API wykorzystuje standardowe kody statusu HTTP:

| Kod                         | Znaczenie                                                       |
| --------------------------- | --------------------------------------------------------------- |
| `200 OK`                    | Żądanie zakończone powodzeniem                                  |
| `201 Created`               | Trening został zapisany                                         |
| `400 Bad Request`           | Przekazane dane treningu są nieprawidłowe                       |
| `404 Not Found`             | Wybrany plan nie istnieje lub nie należy do użytkownika         |
| `500 Internal Server Error` | Błąd podczas przetwarzania żądania lub pobierania danych z bazy |

W przypadku błędu backend zwraca odpowiedź JSON zawierającą pole `error` z opisem problemu.

## 8. Komunikacja z frontendem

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

## 9. Aktualne ograniczenia API

- API udostępnia żądania GET oraz zapis ukończonego treningu przez POST `/api/workouts`.
- Nie zaimplementowano jeszcze uwierzytelniania użytkowników.
- Endpointy planów, treningów i raportów korzystają ze stałego identyfikatora użytkownika `USER_ID = 1`.
- Edycja i usuwanie treningów nie są dostępne.

---

## English

## 1. Overview

The GymApp API allows the frontend to retrieve data from the backend. Communication uses HTTPS (self-signed certificate from `certs/`), and data is transferred in JSON format.

**Base URL:** `https://localhost:3000`

When calling it with `curl`, point it at the certificate: `curl --cacert certs/localhost.pem https://localhost:3000/api/exercises`.

All endpoints use the `/api` prefix.

## 2. Available Endpoints

| Method | Endpoint         | Description                   |
| ------ | ---------------- | ----------------------------- |
| GET    | `/api/exercises` | Retrieves the exercise list   |
| GET    | `/api/plans`     | Retrieves workout plans and their exercises |
| POST   | `/api/workouts`  | Saves a completed workout and its sets |
| GET    | `/api/reports`   | Retrieves workout report data |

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

Returns the demo user's plans (`user_id = 1`) with exercises and their planned set and repetition counts.

**Example response – 200 OK:**

```json
[
  {
    "id": 1,
    "name": "Day 1",
    "exercises": [
      {
        "id": 3,
        "name": "Barbell Bench Press",
        "muscleGroup": "Chest",
        "sets": 4,
        "reps": 8
      }
    ]
  }
]
```

## 5. Saving a Completed Workout

### POST `/api/workouts`

Saves a workout in `workouts` and each completed set in `workout_sets`. The selected plan must belong to the demo user, and each exercise must be included in that plan. The workout and its sets are saved in one transaction.

**Example request:**

```json
{
  "planId": 1,
  "workoutDate": "2026-12-10",
  "durationMin": 58,
  "exercises": [
    {
      "exerciseId": 3,
      "sets": [
        { "reps": 8, "weightKg": 70 },
        { "reps": 7, "weightKg": 70 }
      ]
    }
  ]
}
```

`workoutDate` must be a valid `YYYY-MM-DD` date; `durationMin` must be an integer from 1 to 1440. Each exercise must include at least one set. Each set must have a positive repetition count and a weight from 0 to 999.99 kg.

**Response – 201 Created:**

```json
{ "id": 4 }
```

**Errors:** `400 Bad Request` for invalid data or exercises not in the plan, `404 Not Found` if the plan does not exist or is not owned by the user, and `500 Internal Server Error` if saving fails.

## 6. Workout Reports

### GET `/api/reports`

Retrieves data used to display workout statistics and workout history.

**Parameters:** none.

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

## 7. Error Handling

The API uses standard HTTP status codes:

| Code                        | Description                                                                |
| --------------------------- | -------------------------------------------------------------------------- |
| `200 OK`                    | Request completed successfully                                             |
| `201 Created`               | Workout was saved                                                          |
| `400 Bad Request`           | Workout data is invalid                                                    |
| `404 Not Found`             | Selected plan does not exist or is not owned by the user                   |
| `500 Internal Server Error` | An error occurred while processing the request or retrieving database data |

When an error occurs, the backend returns a JSON response containing an `error` field with a description.

## 8. Frontend Communication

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

## 9. Current API Limitations

- The API supports GET requests and saving a completed workout through POST `/api/workouts`.
- User authentication has not been implemented.
- The plans, workouts and reports endpoints use the fixed user identifier `USER_ID = 1`.
- Workouts cannot currently be edited or deleted.
