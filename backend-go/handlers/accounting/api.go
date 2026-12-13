package accounting

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"strings"
	"time"
	"unicode/utf8"

	"go.laravel.com/db"
	"go.laravel.com/web"
)

type object = map[string]any

type account struct {
	ID           string
	Role         string
	PasswordHash string `db:"passwordHash"`
}

func Protected(handler func(*web.Request, account) *web.Response, roles ...string) web.Handler {
	return func(r *web.Request) *web.Response {
		token := r.BearerToken()
		if len(token) != 64 {
			return problem(401, "Silakan masuk terlebih dahulu.")
		}
		user, err := db.SelectOne[account](r, `SELECT u.id, u.role FROM "Session" s JOIN "User" u ON u.id = s."userId"
			WHERE s."sessionToken" = ? AND s.expires > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AND u.active`, tokenHash(token))
		if missing(err) {
			return problem(401, "Silakan masuk terlebih dahulu.")
		}
		if err != nil {
			return web.Fail(err)
		}
		for _, role := range roles {
			if user.Role == role {
				return handler(r, user)
			}
		}
		if len(roles) != 0 {
			return problem(403, "Anda tidak memiliki akses untuk tindakan ini.")
		}
		return handler(r, user)
	}
}

func problem(status int, message string) *web.Response {
	return web.JSON(object{"error": message}).WithStatus(status)
}

type requestError struct {
	status  int
	message string
}

func (e requestError) Error() string { return e.message }

func failed(err error) *web.Response {
	if e, ok := errors.AsType[requestError](err); ok {
		return problem(e.status, e.message)
	}
	return web.Fail(err)
}

func missing(err error) bool {
	_, ok := errors.AsType[*db.NotFoundError](err)
	return ok
}

func list(r *web.Request, key, query string, args ...any) *web.Response {
	rows, err := db.Select[string](r, query, args...)
	if err != nil {
		return web.Fail(err)
	}
	items := make([]json.RawMessage, 0, len(rows))
	for _, row := range rows {
		items = append(items, json.RawMessage(row))
	}
	return web.JSON(object{key: items})
}

func record(ctx context.Context, query string, args ...any) (json.RawMessage, error) {
	row, err := db.SelectOne[string](ctx, query, args...)
	return json.RawMessage(row), err
}

func readJSON(r *web.Request, value any) bool {
	decoder := json.NewDecoder(io.LimitReader(r.Body, 64*1024+1))
	if err := decoder.Decode(value); err != nil {
		return false
	}
	return decoder.Decode(new(any)) == io.EOF
}

func randomID() string {
	var key [32]byte
	rand.Read(key[:])
	return hex.EncodeToString(key[:])
}

func tokenHash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func sizeBetween(s string, min, max int) bool {
	n := utf8.RuneCountInString(s)
	return n >= min && n <= max
}

func optionalText(s *string, max int) bool { return s == nil || sizeBetween(*s, 0, max) }

func nullIfEmpty(s string) any {
	if s == "" {
		return nil
	}
	return s
}

func queryText(r *web.Request, key string) string {
	return strings.TrimSpace(r.URL.Query().Get(key))
}

func dateValue(value string) (time.Time, bool) {
	result, err := time.Parse(time.RFC3339, value)
	return result.UTC(), err == nil
}

func oneOf(value string, allowed ...string) bool {
	for _, entry := range allowed {
		if entry == value {
			return true
		}
	}
	return false
}
