# Daylab export format · `daylab.checkins/v0`

Settings → Your data → **Export JSON** downloads one file with every habit and
every change you made to a check-in, oldest first. It is the same shape the
public API, webhooks and the MCP server will use (the Lab, stage 1+), so a
script written against an export keeps working later.

Files exported before December 2026 carry the product's earlier name in `format`
(`<earlier name>.checkins/v0`); the shape is the same, so read either id as v0.

```jsonc
{
  "format": "daylab.checkins/v0",
  "exported_at": "2026-12-02T14:05:00.000Z",
  "habits": [
    {
      "id": "5ae2…",                 // stable id
      "name": "Read 10 pages",
      "times_per_week": 7,           // 7 = every day
      "created_on": "2026-09-01",
      "archived_on": null
    }
  ],
  "events": [
    {
      "habit_id": "5ae2…",
      "day": "2026-12-01",           // the habit day (your time zone, your day start)
      "kind": "done",                // done | mini | undo
      "source": "app",               // app | notification | steps | seed | backfill
      "at": "2026-12-01T19:42:10.120Z"
    }
  ]
}
```

## Rules

- **Append-only.** Events are never edited. A check-in taken back is a later `undo`.
- **Rebuilding check-ins.** For each `(habit_id, day)`, the last event wins:
  `done` → checked in, `mini` → checked in with the mini version, `undo` → not
  checked in. The database verifies that this rebuild equals the stored
  check-ins exactly (`checkin_projection_mismatches()` returns 0).
- **`backfill`** marks check-ins that existed before the log began
  (4 December 2026): one event each, timed when the check-in was made.
- **`source`** says where a change came from. It's for your own analysis, not
  proof — nothing signs it.
- **`v0`** may still change. Additions (new fields, new `source` or `kind`
  values) don't change the version; a field that changes meaning does.
