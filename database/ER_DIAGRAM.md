# Entity-Relationship Diagram — AthletiQ

```mermaid
erDiagram
  USERS ||--o| ATHLETES : "has profile"
  USERS ||--o| COACHES : "has profile"
  USERS ||--o{ REFRESH_TOKENS : "owns sessions"
  USERS ||--o{ PERFORMANCE : "records"

  SPORTS ||--o{ ATHLETES : "primary sport"
  SPORTS ||--o{ COACHES : "specializes in"
  SPORTS ||--o{ PERFORMANCE : "categorizes"
  SPORTS ||--o{ TRAINING_SESSIONS : "categorizes"

  ATHLETES ||--o{ PERFORMANCE : "logs metrics"
  ATHLETES ||--o{ TRAINING_SESSIONS : "completes"
  ATHLETES ||--o{ ACHIEVEMENTS : "earns"
  ATHLETES ||--o{ RECOMMENDATIONS : "receives"
  ATHLETES ||--o{ POSTURE_ANALYSES : "submits"

  COACHES ||--o{ TRAINING_SESSIONS : "supervises"

  USERS {
    uuid id PK
    text email UK
    text password_hash
    text full_name
    user_role role
    text avatar_url
    text bio
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }

  REFRESH_TOKENS {
    uuid id PK
    text token_hash UK
    uuid user_id FK
    timestamptz expires_at
    timestamptz revoked_at
  }

  SPORTS {
    uuid id PK
    text name UK
    text category
    text description
    jsonb primary_metrics
    text icon
  }

  ATHLETES {
    uuid id PK
    uuid user_id FK,UK
    uuid sport_id FK
    text position
    int age
    numeric height_cm
    numeric weight_kg
    text dominant_side
    int experience_years
    text location
    text club_team
    text career_level
    numeric readiness_score
    text profile_headline
    boolean is_discoverable
  }

  COACHES {
    uuid id PK
    uuid user_id FK,UK
    uuid sport_id FK
    text specialization
    text certifications
    int years_experience
    text organization
    numeric hourly_rate
    boolean verified
  }

  PERFORMANCE {
    uuid id PK
    uuid athlete_id FK
    uuid sport_id FK
    text metric_name
    text metric_category
    numeric value
    text unit
    numeric benchmark_value
    numeric percentile
    timestamptz recorded_at
    uuid recorded_by_id FK
  }

  TRAINING_SESSIONS {
    uuid id PK
    uuid athlete_id FK
    uuid coach_id FK
    uuid sport_id FK
    text title
    text session_type
    int duration_minutes
    training_intensity intensity
    int rpe
    int calories_burned
    numeric distance_km
    training_status status
    timestamptz scheduled_at
    timestamptz completed_at
  }

  ACHIEVEMENTS {
    uuid id PK
    uuid athlete_id FK
    text title
    text category
    text event_name
    text rank_result
    timestamptz achieved_at
    boolean verified
    text proof_url
  }

  RECOMMENDATIONS {
    uuid id PK
    uuid athlete_id FK
    text generated_by
    text category
    recommendation_priority priority
    text title
    text rationale
    jsonb action_steps
    jsonb focus_metrics
    recommendation_status status
    numeric confidence_score
  }

  POSTURE_ANALYSES {
    uuid id PK
    uuid athlete_id FK
    text exercise_type
    text media_filename
    text media_type
    text status
    numeric score
    jsonb key_angles
    jsonb feedback
    text engine_used
  }
```
