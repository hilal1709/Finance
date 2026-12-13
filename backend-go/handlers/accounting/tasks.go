package accounting

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/web"
)

const taskJSON = `(to_jsonb(t) || jsonb_build_object('estimatedHours', t."estimatedHours"::text,
	'assignee', CASE WHEN u.id IS NULL THEN NULL ELSE jsonb_build_object('id', u.id, 'name', u.name, 'section', u.section) END))::text
	FROM "Task" t LEFT JOIN "User" u ON u.id = t."assigneeId"`

func Tasks(r *web.Request, user account) *web.Response {
	return list(r, "tasks", `SELECT `+taskJSON+` WHERE (? <> 'PIC' OR t."assigneeId" = ?)
		ORDER BY t.deadline, t."createdAt" DESC, t.id LIMIT 250`, user.Role, user.ID)
}

func CreateTask(r *web.Request, user account) *web.Response {
	var input struct {
		Title          string      `json:"title"`
		Description    *string     `json:"description"`
		Category       string      `json:"category"`
		Priority       string      `json:"priority"`
		Status         string      `json:"status"`
		Deadline       *string     `json:"deadline"`
		EstimatedHours json.Number `json:"estimatedHours"`
		AssigneeID     string      `json:"assigneeId"`
	}
	input.Category, input.Priority, input.Status, input.EstimatedHours = "Rutin", "NORMAL", "NEW", "1"
	valid := readJSON(r, &input)
	input.Title, input.Category = strings.TrimSpace(input.Title), strings.TrimSpace(input.Category)
	hours, err := input.EstimatedHours.Float64()
	if !valid || err != nil || hours < 0.25 || hours > 500 || !sizeBetween(input.Title, 3, 180) ||
		!sizeBetween(input.Category, 2, 80) || !optionalText(input.Description, 4000) ||
		!taskPriority(input.Priority) || !taskStatus(input.Status) {
		return problem(400, "Periksa kembali detail pekerjaan.")
	}
	var deadline *time.Time
	if input.Deadline != nil {
		value, valid := dateValue(*input.Deadline)
		if !valid {
			return problem(400, "Tenggat pekerjaan tidak valid.")
		}
		deadline = &value
	}
	if user.Role == "PIC" {
		input.AssigneeID = user.ID
	}
	id, now := randomID(), date.Now(r).UTC()
	task, err := db.TransactionValue(r, func(ctx context.Context) (json.RawMessage, error) {
		if err := checkAssignee(ctx, input.AssigneeID); err != nil {
			return nil, err
		}
		_, err := db.Exec(ctx, `INSERT INTO "Task"
			(id,title,description,category,priority,status,deadline,"estimatedHours","assigneeId","createdById","updatedAt")
			VALUES (?,?,?,?,?,?,?,?::text::numeric,?,?,?)`, id, input.Title, input.Description, input.Category, input.Priority,
			input.Status, deadline, string(input.EstimatedHours), nullIfEmpty(input.AssigneeID), user.ID, now)
		if err != nil {
			return nil, err
		}
		if _, err = db.Exec(ctx, `INSERT INTO "TaskEvent"
			(id,"taskId","actorId","toStatus","toAssigneeId",note) VALUES (?,?,?,?,?,?)`,
			randomID(), id, user.ID, input.Status, nullIfEmpty(input.AssigneeID), "Pekerjaan dibuat"); err != nil {
			return nil, err
		}
		return record(ctx, `SELECT `+taskJSON+` WHERE t.id = ?`, id)
	})
	if err != nil {
		return failed(err)
	}
	return web.JSON(object{"task": task}).WithStatus(201)
}

func UpdateTask(r *web.Request, user account) *web.Response {
	var input struct {
		Status      *string         `json:"status"`
		Priority    *string         `json:"priority"`
		Progress    *int            `json:"progress"`
		BlockerNote json.RawMessage `json:"blockerNote"`
		AssigneeID  json.RawMessage `json:"assigneeId"`
		Note        *string         `json:"note"`
	}
	var blocker, nextAssignee string
	if !readJSON(r, &input) ||
		(input.Status != nil && !taskStatus(*input.Status)) ||
		(input.Priority != nil && !taskPriority(*input.Priority)) ||
		(input.Progress != nil && (*input.Progress < 0 || *input.Progress > 100)) ||
		(len(input.AssigneeID) > 0 && json.Unmarshal(input.AssigneeID, &nextAssignee) != nil) ||
		(len(input.BlockerNote) > 0 && json.Unmarshal(input.BlockerNote, &blocker) != nil) ||
		!sizeBetween(blocker, 0, 2000) || !optionalText(input.Note, 2000) {
		return problem(400, "Periksa kembali perubahan pekerjaan.")
	}
	id := r.PathValue("id")
	result, err := db.TransactionValue(r, func(ctx context.Context) (json.RawMessage, error) {
		task, err := db.SelectOne[struct {
			Status   string
			Assignee *string
			Creator  string
		}](ctx, `SELECT status, "assigneeId" AS assignee, "createdById" AS creator FROM "Task" WHERE id = ? FOR UPDATE`, id)
		if missing(err) {
			return nil, requestError{404, "Pekerjaan tidak ditemukan."}
		}
		if err != nil {
			return nil, err
		}
		oldAssignee := ""
		if task.Assignee != nil {
			oldAssignee = *task.Assignee
		}
		if user.Role == "PIC" && (len(input.AssigneeID) > 0 || (oldAssignee != user.ID && task.Creator != user.ID)) {
			return nil, requestError{403, "Pekerjaan ini bukan dalam akses Anda."}
		}
		if len(input.AssigneeID) == 0 {
			nextAssignee = oldAssignee
		} else if err := checkAssignee(ctx, nextAssignee); err != nil {
			return nil, err
		}
		status := task.Status
		if input.Status != nil {
			status = *input.Status
		}
		_, err = db.Exec(ctx, `UPDATE "Task" SET status = ?, priority = COALESCE(?, priority),
			progress = COALESCE(?, progress), "blockerNote" = CASE WHEN ?::boolean THEN ? ELSE "blockerNote" END,
			"assigneeId" = ?, "updatedAt" = ? WHERE id = ?`, status, input.Priority, input.Progress,
			len(input.BlockerNote) > 0, nullIfEmpty(blocker), nullIfEmpty(nextAssignee), date.Now(ctx).UTC(), id)
		if err != nil {
			return nil, err
		}
		note := ""
		if input.Note != nil {
			note = *input.Note
		}
		if status != task.Status || nextAssignee != oldAssignee || note != "" {
			if note == "" && nextAssignee != oldAssignee {
				note = "PIC pekerjaan diperbarui"
			}
			_, err = db.Exec(ctx, `INSERT INTO "TaskEvent" (id,"taskId","actorId","fromStatus","toStatus","fromAssigneeId","toAssigneeId",note)
				VALUES (?,?,?,?,?,?,?,?)`, randomID(), id, user.ID, task.Status, status, nullIfEmpty(oldAssignee), nullIfEmpty(nextAssignee), nullIfEmpty(note))
			if err != nil {
				return nil, err
			}
		}
		return record(ctx, `SELECT `+taskJSON+` WHERE t.id = ?`, id)
	})
	if err != nil {
		return failed(err)
	}
	return web.JSON(object{"task": result})
}

func checkAssignee(ctx context.Context, id string) error {
	if id == "" {
		return nil
	}
	_, err := db.SelectOne[string](ctx, `SELECT id FROM "User" WHERE id = ? AND active`, id)
	if missing(err) {
		return requestError{400, "PIC tidak ditemukan atau sedang nonaktif."}
	}
	return err
}

func taskStatus(s string) bool {
	return oneOf(s, "NEW", "ASSIGNED", "IN_PROGRESS", "WAITING", "IN_REVIEW", "COMPLETED")
}
func taskPriority(s string) bool { return oneOf(s, "LOW", "NORMAL", "HIGH", "URGENT") }
