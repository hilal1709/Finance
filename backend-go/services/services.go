package services

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	AdminEmail    string
	AdminPassword string
	AdminName     string
}

func New(env *config.Env, app *laravel.App) Services {
	return Services{
		AdminEmail:    env.String("BOOTSTRAP_ADMIN_EMAIL", ""),
		AdminPassword: env.String("BOOTSTRAP_ADMIN_PASSWORD", ""),
		AdminName:     env.String("BOOTSTRAP_ADMIN_NAME", "Accounting Admin"),
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
