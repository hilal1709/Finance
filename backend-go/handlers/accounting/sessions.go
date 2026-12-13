package accounting

import (
	"context"
	"net/mail"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/web"
	"golang.org/x/crypto/bcrypt"
)

const sessionAge = 12 * time.Hour
const dummyHash = "$2a$12$eImiTXuWVxfM37uY4JANjQyRg6Fpn1JlMxXvw0Mv43DpFZQNV0aKC"

func Login(r *web.Request) *web.Response {
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	invalid := func() *web.Response {
		return problem(401, "Email atau kata sandi tidak cocok, atau akun sedang nonaktif.")
	}
	if !readJSON(r, &input) || !sizeBetween(input.Password, 1, 1024) || !sizeBetween(input.Email, 1, 254) {
		return invalid()
	}
	email := strings.ToLower(strings.TrimSpace(input.Email))
	user, err := db.SelectOne[account](r, `SELECT id, "passwordHash" FROM "User" WHERE email = ? AND active`, email)
	if err != nil && !missing(err) {
		return web.Fail(err)
	}
	hash := user.PasswordHash
	if hash == "" {
		hash = dummyHash
	}
	password := []byte(input.Password)
	if len(password) > 72 {
		password = password[:72]
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), password) != nil || user.ID == "" {
		return invalid()
	}
	token := randomID()
	expires := date.Now(r).UTC().Add(sessionAge)
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := db.Exec(ctx, `DELETE FROM "Session" WHERE "userId" = ? AND expires <= ?`, user.ID, date.Now(r).UTC()); err != nil {
			return err
		}
		_, err := db.Exec(ctx, `INSERT INTO "Session" ("sessionToken", "userId", expires) VALUES (?, ?, ?)`, tokenHash(token), user.ID, expires)
		return err
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(object{"token": token, "maxAge": int(sessionAge.Seconds())}).WithHeader("Cache-Control", "no-store")
}

func Logout(r *web.Request, _ account) *web.Response {
	if _, err := db.Exec(r, `DELETE FROM "Session" WHERE "sessionToken" = ?`, tokenHash(r.BearerToken())); err != nil {
		return web.Fail(err)
	}
	return web.JSON(object{"ok": true})
}

func Team(r *web.Request, user account) *web.Response {
	return list(r, "users", `SELECT (to_jsonb(u) - 'passwordHash' - 'emailVerified' - 'image' - 'createdAt' - 'updatedAt'
		- CASE WHEN ?::boolean THEN '' ELSE 'email' END)::text
		FROM "User" u WHERE active ORDER BY section, name, id`, user.Role == "ADMIN")
}

func CreateUser(r *web.Request, _ account) *web.Response {
	var input struct {
		Name          string `json:"name"`
		Email         string `json:"email"`
		Password      string `json:"password"`
		Role          string `json:"role"`
		Section       string `json:"section"`
		CapacityHours int    `json:"capacityHours"`
	}
	input.CapacityHours = 40
	valid := readJSON(r, &input)
	input.Name = strings.TrimSpace(input.Name)
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	address, e := mail.ParseAddress(input.Email)
	if !valid || e != nil || address.Address != input.Email || len(input.Email) > 254 ||
		!sizeBetween(input.Name, 2, 120) || !sizeBetween(input.Section, 2, 140) ||
		!sizeBetween(input.Password, 12, 128) || len(input.Password) > 72 ||
		!oneOf(input.Role, "ADMIN", "MANAGER", "PIC") || input.CapacityHours < 1 || input.CapacityHours > 80 {
		return problem(400, "Periksa nama, email, role, section, dan kata sandi (minimal 12 karakter, maksimal 72 byte).")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), 12)
	if err != nil {
		return web.Fail(err)
	}
	created, err := record(r, `WITH saved AS (
		INSERT INTO "User" (id, name, email, "passwordHash", role, section, "capacityHours", "updatedAt")
		VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING
		RETURNING id, name, email, role, section, "capacityHours", active)
		SELECT row_to_json(saved)::text FROM saved`,
		randomID(), input.Name, input.Email, string(hash), input.Role, input.Section, input.CapacityHours, date.Now(r).UTC())
	if missing(err) {
		return problem(409, "Email sudah digunakan.")
	}
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(object{"user": created}).WithStatus(201)
}
