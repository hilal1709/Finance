package bootstrap

import (
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/routes"
	"app/services"
	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			API:    routes.API,
			Health: "/up",
		},
		Configure: configure,

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Services: laravel.BuildServices(services.New),
	}
}

func configure(cfg *config.Config, _ *config.Env) {
	// The existing accounting tables store UTC timestamps without a timezone.
	cfg.Database.Init = []string{"SET TIME ZONE 'UTC'"}
}
