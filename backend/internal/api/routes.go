package api

import (
	"net/http"

	"lark-attendance-backend/internal/config"
)

func SetupRoutes(handler *Handler) http.Handler {
	mux := http.NewServeMux()

	// API routes
	mux.HandleFunc("/api/health", handler.HealthCheck)
	mux.HandleFunc("/api/attendance/groups", handler.GetGroups)
	mux.HandleFunc("/api/attendance/records", handler.GetAttendanceRecords)
	mux.HandleFunc("POST /api/attendance/sync", handler.SyncAttendanceRecords)
	mux.HandleFunc("/api/employees", handler.GetEmployees)
	mux.HandleFunc("PUT /api/employees/status", handler.UpdateEmployeeStatus)
	mux.HandleFunc("/api/departments", handler.GetDepartments)

	// Wrap with CORS middleware
	return corsMiddleware(mux)
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		frontendURL := config.AppConfig.FrontendURL
		w.Header().Set("Access-Control-Allow-Origin", frontendURL)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
