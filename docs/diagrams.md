# Tomoni diagrams

These show the full plan. Working now: accounts, and diary pages with text and pictures.
Still to build: voice and video, calendar, dashboard and the time capsule screens.
The database tables for all of them already exist.

## 1. Database schema

```mermaid
erDiagram
  USERS ||--o{ DIARY_ENTRIES : writes
  DIARY_ENTRIES ||--o{ ENTRY_MEDIA : has
  USERS ||--o{ CAPSULES : owns
  CAPSULES ||--|| CAPSULE_LETTERS : "locks letter"
  CAPSULES ||--o{ CAPSULE_ENTRIES : "locks copies"
  CAPSULE_ENTRIES ||--o{ CAPSULE_MEDIA : has
  CAPSULES ||--o{ CAPSULE_MEDIA : "locks files"

  USERS {
    uuid id PK "Supabase Auth"
    text email
    text display_name
  }
  DIARY_ENTRIES {
    uuid id PK
    uuid user_id FK
    text title "max 120"
    text body "max 5000"
    date entry_date "one per day"
    text mood
    timestamptz created_at
    timestamptz updated_at
  }
  ENTRY_MEDIA {
    uuid id PK
    uuid entry_id FK
    uuid user_id FK
    text kind "photo, voice, video"
    smallint position "3 photos max"
    text path "private file"
    smallint duration_seconds
    integer size_bytes
    timestamptz created_at
  }
  CAPSULES {
    uuid id PK
    uuid user_id FK
    text title "visible"
    timestamptz open_at "visible"
    timestamptz sealed_at "visible"
  }
  CAPSULE_LETTERS {
    uuid capsule_id PK, FK
    text letter "locked"
  }
  CAPSULE_ENTRIES {
    uuid id PK
    uuid capsule_id FK
    smallint position "locked"
    text title "locked"
    text body "locked"
    date entry_date "locked"
    text mood "locked"
  }
  CAPSULE_MEDIA {
    uuid id PK
    uuid capsule_id FK
    uuid capsule_entry_id FK
    text kind "locked"
    smallint position "locked"
    text path "locked"
    smallint duration_seconds "locked"
  }
```

- **Locked** means the database refuses to show it until `open_at`, using database time.
- Row Level Security is on for every app table. Users can only reach their own rows.
- Files are kept in two private buckets, `diary-media` and `capsule-media`.
- Capsule entries are copies, so there is no link back to `diary_entries`.

## 2. App workflow

```mermaid
flowchart TD
  A([Open Tomoni]) --> B{Logged in?}
  B -- No --> C[Log in, sign up or reset password]
  C --> D[Home]
  B -- Yes --> D
  D --> E[Diary]
  D --> F[Calendar]
  D --> G[Time capsule]
  D --> H[Graduation, by another member]
  E --> I{Page for this day?}
  I -- No --> J[Write using the vlog template]
  I -- Yes --> K[Read page]
  J --> L[Add pictures, voice or video]
  L --> M[(Save privately)]
  M --> K
  K -- Edit --> L
  K -- Delete --> N{Sure?}
  N -- Yes --> O[Page and files deleted]
  N -- No --> K
  F -- Click a day --> I
  G --> P[See capsule workflow]
```

## 3. Time capsule workflow

```mermaid
flowchart TD
  A([Make a capsule]) --> B[Write title and letter]
  B --> C[Pick diary entries]
  C --> D[Choose open date]
  D --> E{Review: all good?}
  E -- No --> B
  E -- Yes --> F[Copy files to locked storage]
  F --> G[(Seal in one database transaction)]
  G --> H{Success?}
  H -- No --> I[Nothing is sealed, copies removed]
  I --> E
  H -- Yes --> J[Sealed: title, date and countdown only]
  J --> K{Open date reached? Database time}
  K -- Not yet --> J
  K -- Yes --> L([Opened: read letter and entries])
  J -- Delete, after confirming --> M[Capsule deleted for good]
  L -- Delete, after confirming --> M
```
