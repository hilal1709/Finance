package accounting

import (
	"bufio"
	"encoding/csv"
	"fmt"
	"io"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/xuri/excelize/v2"
)

const maxImportSize = 20_000_000
const maxImportRows = 20_000

func trim(s string) string { return strings.TrimSpace(s) }

type spreadsheet struct {
	headers []string
	rows    []map[string]string
}

func readSpreadsheet(name string, file io.Reader) (spreadsheet, error) {
	var next func() ([]string, error)
	switch strings.ToLower(filepath.Ext(name)) {
	case ".csv":
		buffer := bufio.NewReader(file)
		if prefix, _ := buffer.Peek(3); string(prefix) == "\ufeff" {
			_, _ = buffer.Discard(3)
		}
		reader := csv.NewReader(buffer)
		reader.FieldsPerRecord = -1
		next = reader.Read
	case ".xlsx":
		book, err := excelize.OpenReader(file, excelize.Options{UnzipSizeLimit: 120_000_000, UnzipXMLSizeLimit: 8_000_000})
		if err != nil {
			return spreadsheet{}, requestError{400, "Workbook tidak dapat dibaca."}
		}
		defer book.Close()
		sheet := book.GetSheetName(0)
		if sheet == "" {
			return spreadsheet{}, requestError{400, "Workbook tidak berisi sheet."}
		}
		iterator, err := book.Rows(sheet)
		if err != nil {
			return spreadsheet{}, requestError{400, "Sheet tidak dapat dibaca."}
		}
		defer iterator.Close()
		next = func() ([]string, error) {
			if iterator.Next() {
				return iterator.Columns()
			}
			if err := iterator.Error(); err != nil {
				return nil, err
			}
			return nil, io.EOF
		}
	default:
		return spreadsheet{}, requestError{400, "Gunakan file CSV atau XLSX."}
	}
	output := spreadsheet{headers: []string{}, rows: []map[string]string{}}
	for {
		cells, err := next()
		if err == io.EOF {
			return output, nil
		}
		if err != nil {
			return spreadsheet{}, requestError{400, "File tidak dapat dibaca."}
		}
		nonempty := false
		for _, cell := range cells {
			nonempty = nonempty || trim(cell) != ""
		}
		if !nonempty {
			continue
		}
		if len(output.headers) == 0 {
			for _, cell := range cells {
				output.headers = append(output.headers, trim(cell))
			}
			continue
		}
		if len(output.rows) >= maxImportRows {
			return spreadsheet{}, requestError{413, "File berisi lebih dari 20.000 baris. Bagi file menjadi beberapa bagian."}
		}
		row := make(map[string]string, len(output.headers))
		for i, header := range output.headers {
			if i < len(cells) {
				row[header] = cells[i]
			} else {
				row[header] = ""
			}
		}
		output.rows = append(output.rows, row)
	}
}

var amountChars = regexp.MustCompile(`[^0-9,.-]`)
var amountFormat = regexp.MustCompile(`^-?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$`)
var periodFormat = regexp.MustCompile(`^([0-9]{4})[-/]?([0-9]{1,2})(?:$|[-/T ])`)

func amount(s string) string {
	s = amountChars.ReplaceAllString(s, "")
	comma, dot := strings.LastIndex(s, ","), strings.LastIndex(s, ".")
	switch {
	case comma >= 0 && dot >= 0 && comma > dot:
		s = strings.ReplaceAll(strings.ReplaceAll(s, ".", ""), ",", ".")
	case comma >= 0 && dot >= 0:
		s = strings.ReplaceAll(s, ",", "")
	case comma >= 0 && len(s)-comma-1 == 3:
		s = strings.ReplaceAll(s, ",", "")
	case comma >= 0:
		s = strings.ReplaceAll(s, ",", ".")
	case dot >= 0 && len(s)-dot-1 == 3:
		s = strings.ReplaceAll(s, ".", "")
	}
	if !amountFormat.MatchString(s) || len(s) > 64 {
		return ""
	}
	return s
}

func importPeriod(s string) string {
	s = trim(s)
	if m := periodFormat.FindStringSubmatch(s); m != nil {
		month, err := strconv.Atoi(m[2])
		if err == nil && month >= 1 && month <= 12 {
			return fmt.Sprintf("%s-%02d", m[1], month)
		}
	}
	for _, layout := range []string{"1/2/06", "1/2/2006", "Jan 2006", "January 2006", "2-Jan-06", "02-Jan-2006"} {
		if t, err := time.Parse(layout, s); err == nil {
			return t.Format("2006-01")
		}
	}
	return ""
}
