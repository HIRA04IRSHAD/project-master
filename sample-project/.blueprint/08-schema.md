# Schema: MessMate

## Tables
### dishes
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| name | text | e.g. "Dal tadka" |

### menu_items
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| date | date | IST date |
| meal | text | breakfast / lunch / snacks / dinner |
| dish_id | uuid | → dishes.id |

### ratings
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| menu_item_id | uuid | → menu_items.id |
| user_id | uuid | → auth.users.id |
| stars | int | 1–5 |
| created_at | timestamptz | default now() |

Unique: (menu_item_id, user_id), so a second tap updates instead of duplicating.

## Relationships
```mermaid
erDiagram
  DISHES ||--o{ MENU_ITEMS : "served as"
  MENU_ITEMS ||--o{ RATINGS : "rated in"
  USERS ||--o{ RATINGS : gives
```

## Feature → table map
| Feature | Tables |
|---|---|
| F1 Today's menu | menu_items, dishes |
| F2 Rate a dish | ratings |
| F3 Google sign-in | auth.users (Supabase) |
| F4 Weekly summary | ratings, menu_items, dishes |

## Access rules
- Anyone can read dishes and menu_items.
- A signed-in student can insert/update only rows in ratings where user_id = their id.
- Nobody can read other students' ratings rows; the summary uses an average-only view.
