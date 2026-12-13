# Digital Accounting API

Laravel Go serves the JSON API consumed by the Next.js frontend in the project root. Installation and local startup instructions are in the [project README](../README.md).

Run `go run . route:list` to list the API routes and `go test ./...` to run the backend tests. The accounting migration supports new databases and the original PostgreSQL schema. Keep schema changes forward-only.
