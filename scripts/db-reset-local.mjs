// `npm run db:reset:local`: rebuilds the LOCAL database from supabase/migrations, the same
// reset `npm run e2e` does before every run. The migrations schedule two jobs that call the
// production Edge Function by its URL; the reset takes them off the local schedule and checks
// that no local job calls an outside address. Stops if the database isn't local.
//
// Run it right after the first `npx supabase@3.6.0 start`: that start applies the migrations,
// schedule included, so until the reset the local database calls production every minute.
import { JOBS_CALLING_PRODUCTION, requireLocalStack, resetLocalDatabase } from "./local-db.mjs"

requireLocalStack(process.env)
const target = resetLocalDatabase(process.env)
console.log(
  `Local database rebuilt from supabase/migrations (${target.host}:${target.port}). ` +
    `Off the local schedule: ${JOBS_CALLING_PRODUCTION.join(", ")}. No local job calls an outside address.`
)
