# Laravel Go API

The Next.js frontend lives in the project root. This directory contains the Laravel Go API, PostgreSQL migrations, initial admin seeder, and backend tests.

- `bootstrap/app.go` wires the application, database, services, and routes.
- `routes/api.go` declares the API routes.
- `handlers/accounting/` contains accounting request handlers and spreadsheet parsing.
- `database/migrations/` preserves the existing PostgreSQL table names, IDs, and data.
- `services/` reads application settings. `tests/` contains HTTP feature tests.

Use `go test ./...`, `go vet ./...`, and `gofmt`. The root PowerShell launcher sets up the bundled Go toolchain on this workstation.

Read the version-matched Markdown in the installed `go.laravel.com` module before using framework APIs. The `writing-laravel-go-apps` skill and its docs-path script are in `.agents/skills/`. Load the corresponding database, validation, authentication, or testing skill for specialized changes. The existing PostgreSQL identifiers are case-sensitive and SQL values must use bound parameters.
