# Database design

GymApp uses PostgreSQL for account and workout data. The schema and initial exercise catalog
are defined in `db/` and run when a new Docker database volume is initialized. The backend
migrates the plans schema and loads the shared workout presets on startup.

The schema has 7 tables.

## Tables

### users
People using the app. Accounts are created through the registration API.

| column | type | notes |
|---|---|---|
| id | serial | PK |
| username | varchar(50) | unique |
| email | varchar(100) | unique |
| password_hash | text | salted `scrypt` hash; never the plain-text password |
| weight_kg | numeric(5,2) | for the profile tab |
| height_cm | integer | |
| created_at | timestamp | default now() |

### auth_sessions
Active login sessions. The API stores only a SHA-256 hash of each random Bearer token.
Sessions expire after 7 days and are revoked when the user logs out.

| column | type | notes |
|---|---|---|
| id | bigserial | PK |
| user_id | integer | FK -> users, cascade delete |
| token_hash | char(64) | unique SHA-256 hash |
| expires_at | timestamptz | session expiry |
| created_at | timestamptz | default now() |

### exercises
Catalog of exercises (Exercises tab). It is shared, every user sees the same list.
Equipment and muscle group are just text, no extra tables for that.

The seed loads all 50 exercises from `frontend/src/data/exercises.json` and keeps the
same ids, so the frontend and the database point at the same exercise.

| column | type | notes |
|---|---|---|
| id | serial | PK, same id as in exercises.json |
| name | varchar(100) | e.g. "Barbell Bench Press" |
| equipment | varchar(50) | Barbell / Dumbbells / Cable / Bodyweight / Machine ... |
| muscle_group | varchar(50) | Legs / Back / Chest / Shoulders / Arms / Glutes / Core |
| image | varchar(100) | file name in frontend/src/assets/exercises |
| difficulty | varchar(20) | Beginner / Intermediate / Advanced |

### plans
One row = one card in the Workout tab. A plan with a null `user_id` is a shared preset;
a non-null `user_id` identifies a user's private plan.

| column | type | notes |
|---|---|---|
| id | serial | PK |
| user_id | integer, nullable | FK -> users, cascade delete; null for shared presets |
| name | varchar(100) | |
| slug | varchar(80), nullable | stable preset identifier; unique among shared presets |
| subtitle | varchar(120) | |
| category | varchar(40) | used by Workout filters |
| difficulty | varchar(20) | Beginner / Intermediate / Advanced |
| duration_min | integer | estimated duration in minutes |
| created_at | timestamp | |

### plan_exercises
Connects plans with exercises (many to many) and says how many sets/reps to do.
`position` is the order in the plan.

| column | type | notes |
|---|---|---|
| id | serial | PK |
| plan_id | integer | FK -> plans, cascade delete |
| exercise_id | integer | FK -> exercises |
| sets | integer | > 0 |
| reps | integer | > 0 |
| position | integer | unique inside one plan |

### workouts
One finished training. `plan_id` can be null, if the user deletes a plan we still
keep the workouts (ON DELETE SET NULL).

| column | type | notes |
|---|---|---|
| id | serial | PK |
| user_id | integer | FK -> users, cascade delete |
| plan_id | integer | FK -> plans, nullable |
| workout_date | date | |
| duration_min | integer | |
| notes | text | |

### workout_sets
Every single set done in a workout. The Raport tab is built from this table
(total weight, best set etc).

| column | type | notes |
|---|---|---|
| id | serial | PK |
| workout_id | integer | FK -> workouts, cascade delete |
| exercise_id | integer | FK -> exercises |
| set_number | integer | 1, 2, 3... |
| reps | integer | > 0 |
| weight_kg | numeric(5,2) | 0 for bodyweight exercises |

## Relations

- user has many private plans and workouts; shared presets have no owner
- user has many authentication sessions
- plan has many plan_exercises
- exercise can be in many plan_exercises and many workout_sets
- workout has many workout_sets
- workout optionally points to the plan it was based on

## Diagram

```mermaid
erDiagram
    users o|--o{ plans : "owns"
    users ||--o{ workouts : "does"
    users ||--o{ auth_sessions : "signs in with"
    plans ||--o{ plan_exercises : "contains"
    exercises ||--o{ plan_exercises : "used in"
    plans |o--o{ workouts : "based on"
    workouts ||--o{ workout_sets : "has"
    exercises ||--o{ workout_sets : "used in"

    users {
        int id PK
        varchar username
        varchar email
        text password_hash
        numeric weight_kg
        int height_cm
        timestamp created_at
    }
    auth_sessions {
        int id PK
        int user_id FK
        char token_hash
        timestamp expires_at
        timestamp created_at
    }
    exercises {
        int id PK
        varchar name
        varchar equipment
        varchar muscle_group
        varchar image
        varchar difficulty
    }
    plans {
        int id PK
        int user_id FK "nullable for presets"
        varchar name
        varchar slug "nullable; unique for presets"
        varchar subtitle
        varchar category
        varchar difficulty
        int duration_min
        timestamp created_at
    }
    plan_exercises {
        int id PK
        int plan_id FK
        int exercise_id FK
        int sets
        int reps
        int position
    }
    workouts {
        int id PK
        int user_id FK
        int plan_id FK
        date workout_date
        int duration_min
        text notes
    }
    workout_sets {
        int id PK
        int workout_id FK
        int exercise_id FK
        int set_number
        int reps
        numeric weight_kg
    }
```

## How the tabs use it

- **Workout** - reads shared presets and the signed-in user's plans through `GET /api/plans`.
  Plan exercises are joined with `exercises` for their names and muscle groups. Users can create
  private plans; a null `user_id` identifies a shared preset, while a non-null `user_id` identifies
  its owner. Preset slugs are unique only among shared presets; private plans have no slug. Users
  can permanently delete only their own plans; `plan_exercises` are removed by cascade, while linked
  workouts are retained with `plan_id` set to `NULL`.
- **Excersises** - reads `exercises`, filter by `muscle_group` / `equipment`
- **Raport** - sums `workout_sets` (reps * weight_kg) per workout / per week
- **Profile** - reads and updates `users`

New database volumes seed the shared exercise catalog; the backend loads 12 shared workout presets
on startup. No demo user or sample workout history is created. The backend creates `auth_sessions`
if missing and migrates `plans` without resetting or deleting an existing PostgreSQL volume.
