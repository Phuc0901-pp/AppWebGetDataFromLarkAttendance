package api

import (
	"encoding/json"
	"net/http"
	"strings"

	"lark-attendance-backend/internal/config"
	"lark-attendance-backend/internal/models"
	"lark-attendance-backend/internal/services"
)

type Handler struct {
	larkSvc *services.LarkService
}

func NewHandler(larkSvc *services.LarkService) *Handler {
	return &Handler{larkSvc: larkSvc}
}

func writeJSON(w http.ResponseWriter, code int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(data)
}

// GetGroups returns all attendance groups
func (h *Handler) GetGroups(w http.ResponseWriter, r *http.Request) {
	groups, err := h.larkSvc.GetAttendanceGroups()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   err.Error(),
		})
		return
	}
	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data:    groups,
	})
}

// GetAttendanceRecords returns records filtered by date range
func (h *Handler) GetAttendanceRecords(w http.ResponseWriter, r *http.Request) {
	startDate := r.URL.Query().Get("start_date")
	endDate := r.URL.Query().Get("end_date")
	userIDsRaw := r.URL.Query().Get("user_ids")

	if startDate == "" || endDate == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "start_date and end_date are required (format: YYYYMMDD)",
		})
		return
	}

	userIDs := []string{}
	if userIDsRaw != "" {
		userIDs = strings.Split(userIDsRaw, ",")
	}

	cfg := config.AppConfig
	records, err := h.larkSvc.GetAttendanceFromBitable(cfg.LarkBitableAppToken, cfg.LarkBitableTableID, startDate, endDate, userIDs)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data:    records,
	})
}

// HealthCheck returns server status
func (h *Handler) HealthCheck(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"service": "Lark Attendance Backend",
	})
}

// SyncAttendanceRecords connects to Bitable
func (h *Handler) SyncAttendanceRecords(w http.ResponseWriter, r *http.Request) {
	var body struct {
		StartDate string   `json:"start_date"`
		EndDate   string   `json:"end_date"`
		UserIDs   []string `json:"user_ids"`
	}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "invalid request body",
		})
		return
	}

	if body.StartDate == "" || body.EndDate == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "start_date and end_date are required (format: YYYYMMDD)",
		})
		return
	}

	// 1. Get Active user IDs from Employee_Info bitable table
	if len(body.UserIDs) == 0 {
		cfg := config.AppConfig
		activeIDs, err := h.larkSvc.GetActiveUserIDsFromBitable(cfg.LarkBitableAppToken, cfg.LarkBitableEmployeeTableID)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, models.APIResponse{
				Success: false,
				Error:   "failed to fetch active employees: " + err.Error(),
			})
			return
		}
		body.UserIDs = activeIDs
	}

	// 2. Fetch records
	records, err := h.larkSvc.GetAttendanceRecords(body.StartDate, body.EndDate, body.UserIDs)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   "failed to fetch records: " + err.Error(),
		})
		return
	}

	// 3. Sync to Base
	inserted, err := h.larkSvc.SyncAttendanceToBase(records)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   "sync error: " + err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data: map[string]interface{}{
			"inserted_count": inserted,
			"fetched_count":  len(records),
		},
	})
}

// GetEmployees returns all employees from Employee_Info bitable table
func (h *Handler) GetEmployees(w http.ResponseWriter, r *http.Request) {
	cfg := config.AppConfig
	employees, err := h.larkSvc.GetEmployeesFromBitable(cfg.LarkBitableAppToken, cfg.LarkBitableEmployeeTableID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   err.Error(),
		})
		return
	}
	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data:    employees,
	})
}

// GetDepartments returns all departments from Department_Info bitable table
func (h *Handler) GetDepartments(w http.ResponseWriter, r *http.Request) {
	cfg := config.AppConfig
	depts, err := h.larkSvc.GetDepartmentsFromBitable(cfg.LarkBitableAppToken, cfg.LarkBitableDeptTableID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   err.Error(),
		})
		return
	}
	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data:    depts,
	})
}

// UpdateEmployeeStatus updates employee status in Bitable
func (h *Handler) UpdateEmployeeStatus(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RecordID string `json:"record_id"`
		Status   string `json:"status"`
	}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "invalid request body",
		})
		return
	}

	if body.RecordID == "" || body.Status == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "record_id and status are required",
		})
		return
	}

	cfg := config.AppConfig
	err := h.larkSvc.UpdateEmployeeStatusInBitable(cfg.LarkBitableAppToken, cfg.LarkBitableEmployeeTableID, body.RecordID, body.Status)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{
			Success: false,
			Error:   err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
	})
}


