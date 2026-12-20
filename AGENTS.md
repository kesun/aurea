Keep Windows and macOS in mind and prefer shared, portable code. Test on the
current platform only unless asked to check another. Occasional breakage on
the other platform is acceptable.

Prefer completing changes in one pass. Migrate existing data and callers,
verify the result, and remove obsolete code paths. Downtime during migration
is acceptable. Avoid backward-compatibility layers, fallbacks for old formats,
and parallel implementations unless explicitly requested.

Keep the design simple. Remove redundant logic, unused dependencies, and
obsolete assets as part of the change.
