package migrations

import (
	"context"
	_ "embed"
	"fmt"
	"strings"

	"go.laravel.com/db"
)

//go:embed accounting.sql
var accountingSchema string

func adoptAccounting(ctx context.Context) error {
	const tables = `VALUES ('User'), ('Account'), ('Session'), ('VerificationToken'), ('Task'), ('TaskEvent'),
		('Asset'), ('Equipment'), ('AssetEquipmentMapping'), ('ImportBatch'), ('FinancialLine')`
	found, err := db.SelectOne[int](ctx, `SELECT count(*)::int FROM (`+tables+`) AS expected(name)
		WHERE to_regclass(format('%I',expected.name)) IS NOT NULL`)
	if err != nil {
		return err
	}
	if found != 0 && found != 11 {
		return fmt.Errorf("accounting schema is incomplete: found %d of 11 tables", found)
	}
	if found == 0 {
		for _, statement := range strings.Split(accountingSchema, ";") {
			if statement = strings.TrimSpace(statement); statement == "" {
				continue
			}
			if _, err := db.Exec(ctx, statement); err != nil {
				return err
			}
		}
	}
	_, err = db.Exec(ctx, `CREATE INDEX IF NOT EXISTS "Session_userId_expires_idx" ON "Session" ("userId", expires)`)
	return err
}
