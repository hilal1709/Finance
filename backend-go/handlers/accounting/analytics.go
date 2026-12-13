package accounting

import (
	"math"
	"strconv"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/web"
)

func Analytics(r *web.Request, _ account) *web.Response {
	period := queryText(r, "period")
	if period == "" {
		period = date.Now(r).UTC().Format("2006-01")
	}
	month, err := time.Parse("2006-01", period)
	if err != nil {
		return problem(400, "Periode harus menggunakan format YYYY-MM.")
	}
	materiality := 0.0
	if value := queryText(r, "materiality"); value != "" {
		materiality, err = strconv.ParseFloat(value, 64)
		if err != nil || math.IsNaN(materiality) || math.IsInf(materiality, 0) {
			return problem(400, "Materialitas harus berupa angka.")
		}
		materiality = max(0, materiality)
	}
	previous := month.AddDate(0, -1, 0).Format("2006-01")
	yearAgo := month.AddDate(-1, 0, 0).Format("2006-01")
	result, err := record(r, `WITH params AS (
		SELECT ?::text AS current, ?::text AS previous, ?::text AS year_ago, ?::text AS year_start,
		lower(?::text) AS company, lower(?::text) AS class, lower(?::text) AS account,
		lower(?::text) AS cost_center, ?::double precision AS materiality
	), filtered AS (
		SELECT f.* FROM "FinancialLine" f CROSS JOIN params p
		WHERE (f.period BETWEEN p.year_start AND p.current OR f.period IN (p.previous, p.year_ago))
		AND (p.company = '' OR strpos(lower(f.company),p.company) > 0)
		AND (p.class = '' OR strpos(lower(f.classification),p.class) > 0)
		AND (p.account = '' OR strpos(lower(f.account),p.account) > 0 OR strpos(lower(f."accountName"),p.account) > 0)
		AND (p.cost_center = '' OR strpos(lower(f."costCenter"),p.cost_center) > 0)
		AND abs(f.amount) >= p.materiality
	), lines AS (
		SELECT f.* FROM filtered f CROSS JOIN params p WHERE f.period = p.current ORDER BY f.amount DESC, f.id LIMIT 10000
	), totals AS (
		SELECT COALESCE((SELECT sum(amount) FROM lines),0) AS current_total,
		COALESCE(sum(f.amount) FILTER (WHERE f.period = p.previous),0) AS previous_total,
		COALESCE(sum(f.amount) FILTER (WHERE f.period = p.year_ago),0) AS year_ago_total,
		COALESCE(sum(f.amount) FILTER (WHERE f.period BETWEEN p.year_start AND p.current),0) AS ytd_total
		FROM params p LEFT JOIN filtered f ON true
	), contributors AS (
		SELECT COALESCE(NULLIF(classification,''),NULLIF("accountName",''),'Lainnya') AS name, sum(amount) AS amount
		FROM lines GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 5
	)
	SELECT jsonb_build_object('period', p.current, 'previousPeriod', p.previous, 'yearAgoPeriod', p.year_ago,
		'currentTotal', t.current_total, 'previousTotal', t.previous_total, 'yearAgoTotal', t.year_ago_total,
		'ytdTotal', t.ytd_total, 'change', 100 * (t.current_total-t.previous_total) / NULLIF(abs(t.previous_total),0),
		'yearChange', 100 * (t.current_total-t.year_ago_total) / NULLIF(abs(t.year_ago_total),0),
		'lineCount', (SELECT count(*) FROM lines),
		'contributors', COALESCE((SELECT jsonb_agg(c ORDER BY c.amount DESC, c.name) FROM contributors c),'[]'::jsonb),
		'periods', COALESCE((SELECT jsonb_agg(period ORDER BY period DESC) FROM
			(SELECT DISTINCT period FROM "FinancialLine" ORDER BY period DESC LIMIT 12) periods),'[]'::jsonb),
		'lines', COALESCE((SELECT jsonb_agg(l ORDER BY l.amount DESC,l.id) FROM
			(SELECT * FROM lines ORDER BY amount DESC,id LIMIT 100) l),'[]'::jsonb))::text
	FROM params p CROSS JOIN totals t`, period, previous, yearAgo, period[:4]+"-01", queryText(r, "company"),
		queryText(r, "classification"), queryText(r, "account"), queryText(r, "costCenter"), materiality)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(result)
}
