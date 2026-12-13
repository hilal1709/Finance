package accounting

import (
	"context"
	"encoding/json"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/web"
)

func Assets(r *web.Request, _ account) *web.Response {
	return list(r, "assets", `SELECT (to_jsonb(a) || jsonb_build_object('bookValue', a."bookValue"::text,
		'mappings', COALESCE((SELECT jsonb_agg(to_jsonb(m) || jsonb_build_object('equipment', to_jsonb(e)) ORDER BY m."effectiveFrom" DESC)
		FROM "AssetEquipmentMapping" m JOIN "Equipment" e ON e.id = m."equipmentId"
		WHERE m."assetId" = a.id AND m."effectiveTo" IS NULL), '[]'::jsonb)))::text
		FROM "Asset" a WHERE strpos(lower(a."assetNumber"),lower(?)) > 0 OR strpos(lower(a.name),lower(?)) > 0
		OR strpos(lower(a."costCenter"),lower(?)) > 0 ORDER BY a."assetNumber", a."subNumber" LIMIT 200`,
		queryText(r, "q"), queryText(r, "q"), queryText(r, "q"))
}

func Equipment(r *web.Request, _ account) *web.Response {
	q := queryText(r, "q")
	return list(r, "equipment", `SELECT row_to_json(e)::text FROM "Equipment" e
		WHERE strpos(lower(e."equipmentId"),lower(?)) > 0 OR strpos(lower(e.name),lower(?)) > 0
		ORDER BY e."equipmentId" LIMIT 250`, q, q)
}

func SaveAsset(r *web.Request, _ account) *web.Response {
	var input struct {
		AssetNumber string          `json:"assetNumber"`
		SubNumber   string          `json:"subNumber"`
		Name        string          `json:"name"`
		BookValue   *json.Number    `json:"bookValue"`
		Location    json.RawMessage `json:"location"`
		CostCenter  json.RawMessage `json:"costCenter"`
	}
	input.SubNumber = "0000"
	if !readJSON(r, &input) {
		return problem(400, "Periksa kembali detail aset.")
	}
	input.AssetNumber, input.SubNumber, input.Name = trim(input.AssetNumber), trim(input.SubNumber), trim(input.Name)
	var location, costCenter *string
	if !sizeBetween(input.AssetNumber, 1, 80) || !sizeBetween(input.Name, 2, 220) ||
		(len(input.Location) > 0 && json.Unmarshal(input.Location, &location) != nil) ||
		(len(input.CostCenter) > 0 && json.Unmarshal(input.CostCenter, &costCenter) != nil) ||
		!optionalText(location, 180) || !optionalText(costCenter, 80) {
		return problem(400, "Periksa kembali detail aset.")
	}
	var value any
	if input.BookValue != nil {
		value = string(*input.BookValue)
	}
	asset, err := upsertAsset(r, input.AssetNumber, input.SubNumber, input.Name, value,
		location, costCenter, len(input.Location) > 0, len(input.CostCenter) > 0)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(object{"asset": asset}).WithStatus(201)
}

func upsertAsset(ctx context.Context, number, subNumber, name string, value, location, costCenter any, updateLocation, updateCostCenter bool) (json.RawMessage, error) {
	return record(ctx, `WITH saved AS (
		INSERT INTO "Asset" (id,"assetNumber","subNumber",name,"bookValue",location,"costCenter","updatedAt")
		VALUES (?,?,?,?,?::text::numeric,?,?,?) ON CONFLICT ("assetNumber","subNumber")
		DO UPDATE SET name = EXCLUDED.name, "bookValue" = COALESCE(EXCLUDED."bookValue", "Asset"."bookValue"),
			location = CASE WHEN ? THEN EXCLUDED.location ELSE "Asset".location END,
			"costCenter" = CASE WHEN ? THEN EXCLUDED."costCenter" ELSE "Asset"."costCenter" END, "updatedAt" = EXCLUDED."updatedAt"
		RETURNING *) SELECT (to_jsonb(saved) || jsonb_build_object('bookValue', saved."bookValue"::text))::text FROM saved`,
		randomID(), number, subNumber, name, value, location, costCenter, date.Now(ctx).UTC(), updateLocation, updateCostCenter)
}

func CreateMapping(r *web.Request, user account) *web.Response {
	var input struct {
		EquipmentID   string  `json:"equipmentId"`
		EffectiveFrom *string `json:"effectiveFrom"`
		Note          *string `json:"note"`
	}
	if !readJSON(r, &input) || input.EquipmentID == "" || !optionalText(input.Note, 1200) {
		return problem(400, "Pilih equipment yang valid.")
	}
	from := date.Now(r).UTC()
	if input.EffectiveFrom != nil {
		var valid bool
		from, valid = dateValue(*input.EffectiveFrom)
		if !valid {
			return problem(400, "Tanggal efektif tidak valid.")
		}
	}
	mapping, err := record(r, `WITH saved AS (
		INSERT INTO "AssetEquipmentMapping" (id,"assetId","equipmentId","effectiveFrom",note,"approvedById")
		SELECT ?, a.id, e.id, ?, NULLIF(?,''), ? FROM "Asset" a CROSS JOIN "Equipment" e
		WHERE a.id = ? AND e.id = ? RETURNING *)
		SELECT (to_jsonb(saved) || jsonb_build_object('equipment',to_jsonb(e)))::text
		FROM saved JOIN "Equipment" e ON e.id = saved."equipmentId"`,
		randomID(), from, input.Note, user.ID, r.PathValue("id"), input.EquipmentID)
	if missing(err) {
		return problem(404, "Aset atau equipment tidak ditemukan.")
	}
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(object{"mapping": mapping}).WithStatus(201)
}

func EndMapping(r *web.Request, _ account) *web.Response {
	id := queryText(r, "mappingId")
	if id == "" {
		return problem(400, "Mapping ID diperlukan.")
	}
	_, err := db.SelectOne[string](r, `UPDATE "AssetEquipmentMapping" SET "effectiveTo" = COALESCE("effectiveTo", ?)
		WHERE id = ? AND "assetId" = ? RETURNING id`, date.Now(r).UTC(), id, r.PathValue("id"))
	if missing(err) {
		return problem(404, "Mapping tidak ditemukan.")
	}
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(object{"ok": true})
}
