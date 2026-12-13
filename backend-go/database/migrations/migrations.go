package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "2026_12_12_000000_adopt_accounting", Run: adoptAccounting},
}
