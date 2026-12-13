package seeders

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"net/mail"
	"strings"
	"unicode/utf8"

	laravel "go.laravel.com"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"golang.org/x/crypto/bcrypt"

	"app/services"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
}

func database(ctx context.Context) error {
	cfg := services.From(ctx)
	email := strings.ToLower(strings.TrimSpace(cfg.AdminEmail))
	address, err := mail.ParseAddress(email)
	if err != nil || address.Address != email || utf8.RuneCountInString(cfg.AdminPassword) < 12 || len(cfg.AdminPassword) > 72 {
		return fmt.Errorf("set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (at least 12 characters, at most 72 bytes)")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.AdminPassword), 12)
	if err != nil {
		return err
	}
	var id [32]byte
	rand.Read(id[:])
	_, err = db.Exec(ctx, `INSERT INTO "User" (id,name,email,"passwordHash",role,section,"updatedAt")
		VALUES (?,?,?,?,'ADMIN','Department of Accounting',?) ON CONFLICT (email) DO NOTHING`,
		hex.EncodeToString(id[:]), cfg.AdminName, email, string(hash), date.Now(ctx).UTC())
	return err
}
