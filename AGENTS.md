Keep Windows and macOS in mind and prefer shared, portable code. Test on the
current platform only unless asked to check another. Occasional breakage on
the other platform is acceptable.

Prefer completing changes in one pass. Migrate existing data and callers,
verify the result, and remove obsolete code paths. Downtime during migration
is acceptable. Avoid backward-compatibility layers, fallbacks for old formats,
and parallel implementations unless explicitly requested.

Record deferred migrations, cleanup, and any temporary support for multiple
formats in `MIGRATION.md`. Include why each remains and when it can be removed.
Close entries after verifying the cleanup.

Favor a simpler finished implementation even when it requires a larger diff.
Restructure affected code when that improves clarity. Remove redundant logic,
unused dependencies, and obsolete assets as part of the change.

Keep a single source of truth for each business rule, schema, and piece of
application state. Keep domain logic independent of UI and storage where
practical. Avoid speculative abstractions and unnecessary configuration.

Prefer platform APIs and existing dependencies when they solve the problem
simply. Consider the full transitive dependency tree before adding a package.
Remove dependencies whose benefits no longer justify their complexity.

Protect user data in `Data/` and `Backups/`. Use synthetic or isolated data for
tests. Before destructive migrations, create a recoverable backup. Verify the
migrated inventory, including original photos.

Treat desktop and mobile as first-class interfaces. Preserve offline browsing,
automatic synchronization, and conflict detection. Verify affected workflows
when changing storage, networking, caching, or the build.

Match verification to the impact of the change. For substantial changes, run
type checks, lint, a production build, and relevant automated tests. Check
user-visible behavior directly, including visual changes.

Commit each meaningful unit of work before starting the next. Group changes
by concern or logical phase. Fold minor follow-ups into the same commit by
amending or deferring the commit until the next task. Do not push unless
explicitly requested.
