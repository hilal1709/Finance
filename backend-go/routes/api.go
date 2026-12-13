package routes

import (
	"time"

	"app/handlers/accounting"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)
	route.Post("/auth/login", accounting.Login).Middleware(middleware.ThrottlePerMinute(30))
	route.Post("/auth/logout", accounting.Protected(accounting.Logout))
	route.Get("/tasks", accounting.Protected(accounting.Tasks))
	route.Post("/tasks", accounting.Protected(accounting.CreateTask))
	route.Patch("/tasks/{id}", accounting.Protected(accounting.UpdateTask))
	route.Get("/assets", accounting.Protected(accounting.Assets))
	route.Post("/assets", accounting.Protected(accounting.SaveAsset, "ADMIN", "MANAGER"))
	route.Post("/assets/{id}/mapping", accounting.Protected(accounting.CreateMapping, "ADMIN", "MANAGER"))
	route.Delete("/assets/{id}/mapping", accounting.Protected(accounting.EndMapping, "ADMIN", "MANAGER"))
	route.Get("/equipment", accounting.Protected(accounting.Equipment))
	route.Get("/team", accounting.Protected(accounting.Team, "ADMIN", "MANAGER"))
	route.Post("/team", accounting.Protected(accounting.CreateUser, "ADMIN"))
	route.Get("/analytics", accounting.Protected(accounting.Analytics))
	route.Get("/imports", accounting.Protected(accounting.Imports, "ADMIN"))
	uploads := route.Limits(web.Limits{Uploads: 20_000_000 + 128*1024, Body: 64 * 1024, Files: 1})
	uploads.Post("/imports/preview", accounting.Protected(accounting.PreviewImport, "ADMIN"))
	uploads.Post("/imports/commit", accounting.Protected(accounting.CommitImport, "ADMIN")).Timeout(2 * time.Minute)
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
