package accounting

import (
	"io"
	"strings"
	"testing"

	"github.com/xuri/excelize/v2"
)

func TestImportFormatsKeepColumnMappingAndAmounts(t *testing.T) {
	csv := "\ufeff\"period\",\"amount\"\r\n2034-08,\"1.234,50\"\r\n"
	checkSpreadsheet(t, "fixture.csv", strings.NewReader(csv))

	workbook := excelize.NewFile()
	defer workbook.Close()
	headers, row := []any{"period", "amount"}, []any{"2034-08", 1234.5}
	if err := workbook.SetSheetRow("Sheet1", "A1", &headers); err != nil {
		t.Fatal(err)
	}
	if err := workbook.SetSheetRow("Sheet1", "A2", &row); err != nil {
		t.Fatal(err)
	}
	data, err := workbook.WriteToBuffer()
	if err != nil {
		t.Fatal(err)
	}
	checkSpreadsheet(t, "fixture.xlsx", data)
}

func checkSpreadsheet(t *testing.T, name string, data io.Reader) {
	t.Helper()
	source, err := readSpreadsheet(name, data)
	if err != nil {
		t.Fatal(err)
	}
	if len(source.headers) != 2 || len(source.rows) != 1 ||
		importPeriod(source.rows[0]["period"]) != "2034-08" {
		t.Fatalf("%s: unexpected preview %#v", name, source)
	}
	actual := amount(source.rows[0]["amount"])
	if actual != "1234.50" && actual != "1234.5" {
		t.Fatalf("%s: unexpected amount %q", name, actual)
	}
}
