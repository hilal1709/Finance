package feature_test

import (
	"testing"

	laravel "go.laravel.com"

	"app/tests"
)

func TestTheAPIReportsLaravelsVersion(t *testing.T) {
	client := tests.New(t)

	client.GetJSON("/api/version").AssertOK().AssertJSON(map[string]string{"laravel": laravel.Version})
}

func TestGuestsCannotAccessAccountingData(t *testing.T) {
	client := tests.New(t)
	for _, path := range []string{"tasks", "assets", "equipment", "imports", "analytics", "team"} {
		client.GetJSON("/api/" + path).AssertStatus(401)
	}
}
