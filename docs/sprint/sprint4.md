[Polski](#polski) | [English](#english)

---

## Polski

# Sprint 4

### Cel sprintu

Rozwinąć funkcje treningowe GymApp: umożliwić użytkownikom zarządzanie własnymi planami, rozpoczęcie
aktywnego treningu i zapisywanie ukończonych sesji w historii. Rozbudować raporty i statystyki
postępów oraz obsługę uwierzytelniania chronionych endpointów.

### Zakres sprintu

#### 1. Plany treningowe

- Umożliwić tworzenie i zarządzanie własnymi planami treningowymi.
- Zapisywać plany użytkownika w bazie danych i ograniczyć dostęp do nich zgodnie z uprawnieniami.
- Wykorzystywać przykładowe plany treningowe przygotowane w ramach projektu.

#### 2. Aktywne treningi i historia

- Umożliwić rozpoczęcie treningu na podstawie wybranego planu.
- Obsłużyć przebieg aktywnego treningu w interfejsie.
- Zapisywać zakończone treningi w historii użytkownika.

#### 3. Raporty i statystyki

- Rozbudować raporty o statystyki treningowe i postępy użytkownika.
- Opierać wyświetlane dane na zapisanej historii treningów i koncie użytkownika.

#### 4. Uwierzytelnianie

- Zabezpieczyć endpointy wymagające uwierzytelnienia za pomocą middleware.
- Obsłużyć tworzenie tokenu JWT po stronie backendu oraz jego dekodowanie i wykorzystanie
  w aplikacji frontendowej.

#### 5. CI/CD i dokumentacja

- Przygotować i sprawdzić GitHub Actions dla kontroli CI/CD.
- Przygotować dokumentację Sprintu 4.

### Przygotowane funkcje i elementy

- Dostosowanie bazy danych do planów treningowych i śledzenia treningów.
- Połączenie formularzy feedbacku z GitHub Issues w repozytorium projektu.
- Szczegóły ćwiczeń i statystyki postępów.
- Przykładowe plany treningowe.

---

## English

# Sprint 4

### Sprint goal

Expand GymApp's workout features by enabling users to manage their own plans, start active workouts
and save completed sessions to their history. Improve reports and progress statistics, and support
authentication for protected endpoints.

### Sprint scope

#### 1. Workout plans

- Enable users to create and manage their own workout plans.
- Persist user plans in the database and restrict access according to ownership.
- Use the sample workout plans prepared for the project.

#### 2. Active workouts and history

- Allow users to start a workout based on a selected plan.
- Support the active workout flow in the interface.
- Save completed workouts to the user's history.

#### 3. Reports and statistics

- Expand reports with workout statistics and user progress.
- Base displayed data on saved workout history and the authenticated account.

#### 4. Authentication

- Protect endpoints requiring authentication with middleware.
- Handle JWT creation on the backend and token decoding and use in the frontend application.

#### 5. CI/CD and documentation

- Set up and verify GitHub Actions for CI/CD checks.
- Prepare the Sprint 4 documentation.

### Prepared features and components

- Database adaptation for workout plans and workout tracking.
- Feedback forms connected to GitHub Issues in the project repository.
- Exercise details and progress statistics.
- Sample workout plans.
