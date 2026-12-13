package accounting

import (
	"context"
	"encoding/json"
	"errors"
	"slices"
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/web"
)

var importFields = map[string][]string{
	"ASSETS":          {"assetNumber", "name"},
	"EQUIPMENT":       {"equipmentId", "name"},
	"FINANCIAL_LINES": {"period", "amount"},
}

type importFile struct {
	spreadsheet
	name    string
	kind    string
	mapping map[string]string
}

func Imports(r *web.Request, _ account) *web.Response {
	return list(r, "imports", `SELECT (to_jsonb(b) || jsonb_build_object('importedBy',jsonb_build_object('name',u.name)))::text
		FROM "ImportBatch" b JOIN "User" u ON b."importedById" = u.id ORDER BY b."createdAt" DESC,b.id LIMIT 50`)
}

func PreviewImport(r *web.Request, _ account) *web.Response {
	source, err := parseUpload(r, false)
	if err != nil {
		return failed(err)
	}
	required := importFields[source.kind]
	missing := []string{}
	suggested := map[string]string{}
	for _, field := range required {
		suggested[field] = ""
		for _, header := range source.headers {
			if strings.EqualFold(header, field) {
				suggested[field] = header
				break
			}
		}
		if suggested[field] == "" {
			missing = append(missing, field)
		}
	}
	source.mapping = suggested
	valid := 0
	if len(missing) == 0 {
		for _, row := range source.rows {
			if source.warning(row) == "" {
				valid++
			}
		}
	}
	return web.JSON(object{
		"fileName": source.name, "type": source.kind, "headers": source.headers, "rowCount": len(source.rows),
		"requiredFields": required, "suggestedMapping": suggested, "missing": missing,
		"preview": source.rows[:min(len(source.rows), 12)], "validCount": valid,
	})
}

func CommitImport(r *web.Request, user account) *web.Response {
	source, err := parseUpload(r, true)
	if err != nil {
		return failed(err)
	}
	type warning struct {
		Row     int    `json:"row"`
		Message string `json:"message"`
	}
	warnings := []warning{}
	id := randomID()
	result, err := db.TransactionValue(r, func(ctx context.Context) (json.RawMessage, error) {
		if _, err := db.Exec(ctx, `INSERT INTO "ImportBatch" (id,type,"fileName","rowCount","importedById") VALUES (?,?,?,?,?)`,
			id, source.kind, source.name, len(source.rows), user.ID); err != nil {
			return nil, err
		}
		for i, row := range source.rows {
			if message := source.warning(row); message != "" {
				warnings = append(warnings, warning{i + 2, message})
				continue
			}
			if err := source.saveRow(ctx, id, row); err != nil {
				return nil, err
			}
		}
		encoded, err := json.Marshal(warnings)
		if err != nil {
			return nil, err
		}
		return record(ctx, `WITH saved AS (
			UPDATE "ImportBatch" SET status = 'COMPLETED', "validCount" = ?, "errorCount" = ?,
			warnings = ?::text::jsonb, "completedAt" = ? WHERE id = ? RETURNING *)
			SELECT row_to_json(saved)::text FROM saved`, len(source.rows)-len(warnings), len(warnings), string(encoded), date.Now(ctx).UTC(), id)
	})
	if err != nil {
		if _, logErr := db.Exec(r, `INSERT INTO "ImportBatch" (id,type,status,"fileName","rowCount","importedById")
			VALUES (?,?,'FAILED',?,?,?)`, id, source.kind, source.name, len(source.rows), user.ID); logErr != nil {
			return web.Fail(errors.Join(err, logErr))
		}
		return web.Fail(err)
	}
	return web.JSON(object{"import": result, "warnings": warnings}).WithStatus(201)
}

func parseUpload(r *web.Request, commit bool) (importFile, error) {
	var input struct {
		Type    string      `json:"type"`
		Mapping string      `json:"mapping"`
		File    *web.Upload `json:"file"`
	}
	if err := r.BindInto(&input); err != nil || input.File == nil || len(importFields[input.Type]) == 0 {
		return importFile{}, requestError{400, "Pilih tipe data dan file CSV/XLSX."}
	}
	if input.File.Size > maxImportSize {
		return importFile{}, requestError{413, "Ukuran file maksimal 20 MB."}
	}
	file, err := input.File.Open()
	if err != nil {
		return importFile{}, err
	}
	defer file.Close()
	table, err := readSpreadsheet(input.File.Name, file)
	if err != nil {
		return importFile{}, err
	}
	result := importFile{spreadsheet: table, kind: input.Type, name: input.File.Name}
	if !commit {
		return result, nil
	}
	if err := json.Unmarshal([]byte(input.Mapping), &result.mapping); err != nil || result.mapping == nil {
		return importFile{}, requestError{400, "Mapping kolom tidak valid."}
	}
	for _, field := range importFields[input.Type] {
		if result.mapping[field] == "" {
			return importFile{}, requestError{400, "Pilih kolom untuk semua field wajib."}
		}
	}
	for _, header := range result.mapping {
		if header != "" && !slices.Contains(result.headers, header) {
			return importFile{}, requestError{400, "Mapping berisi kolom yang tidak ada pada file."}
		}
	}
	return result, nil
}

func (source importFile) warning(row map[string]string) string {
	value := func(field string) string { return trim(row[source.mapping[field]]) }
	switch source.kind {
	case "ASSETS":
		if value("assetNumber") == "" || value("name") == "" {
			return "Nomor aset atau deskripsi kosong."
		}
	case "EQUIPMENT":
		if value("equipmentId") == "" || value("name") == "" {
			return "Equipment ID atau nama kosong."
		}
	case "FINANCIAL_LINES":
		if importPeriod(value("period")) == "" || amount(value("amount")) == "" {
			return "Periode atau nilai transaksi tidak valid."
		}
	}
	return ""
}

func (source importFile) saveRow(ctx context.Context, batch string, row map[string]string) error {
	value := func(field string) string {
		if header := source.mapping[field]; header != "" {
			return trim(row[header])
		}
		return ""
	}
	optional := func(field string) any { return nullIfEmpty(value(field)) }
	switch source.kind {
	case "ASSETS":
		subNumber := value("subNumber")
		if subNumber == "" {
			subNumber = "0000"
		}
		_, err := upsertAsset(ctx, value("assetNumber"), subNumber, value("name"), nullIfEmpty(amount(value("bookValue"))),
			optional("location"), optional("costCenter"), true, true)
		return err
	case "EQUIPMENT":
		_, err := db.Exec(ctx, `INSERT INTO "Equipment" (id,"equipmentId",name,type,unit,location,owner,status,"updatedAt")
			VALUES (?,?,?,?,?,?,?,COALESCE(?,'Aktif'),?) ON CONFLICT ("equipmentId") DO UPDATE SET
			name = EXCLUDED.name,type = EXCLUDED.type,unit = EXCLUDED.unit,location = EXCLUDED.location,
			owner = EXCLUDED.owner,status = EXCLUDED.status,"updatedAt" = EXCLUDED."updatedAt"`,
			randomID(), value("equipmentId"), value("name"), optional("type"), optional("unit"), optional("location"),
			optional("owner"), optional("status"), date.Now(ctx).UTC())
		return err
	default:
		_, err := db.Exec(ctx, `INSERT INTO "FinancialLine" (id,period,amount,classification,company,account,"accountName",
			"costCenter",plant,"documentNo","lineItem",description,currency,"importBatchId")
			VALUES (?,?,?::text::numeric,?,?,?,?,?,?,?,?,?,COALESCE(?,'IDR'),?)`, randomID(), importPeriod(value("period")),
			amount(value("amount")), optional("classification"), optional("company"), optional("account"), optional("accountName"),
			optional("costCenter"), optional("plant"), optional("documentNo"), optional("lineItem"), optional("description"), optional("currency"), batch)
		return err
	}
}
