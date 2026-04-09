package main

import (
	"log"
	"net/http"

	"lark-attendance-backend/internal/api"
	"lark-attendance-backend/internal/config"
	"lark-attendance-backend/internal/services"
)

func main() {
	// Load environment configuration
	config.Load()

	// Initialize services
	larkSvc := services.NewLarkService()

	// Setup HTTP handlers and routes
	handler := api.NewHandler(larkSvc)
	router := api.SetupRoutes(handler)

	// Start background synchronization tasks
	services.StartCronJobs(larkSvc)

	addr := ":" + config.AppConfig.Port
	log.Printf("Lark Attendance Backend starting on http://localhost%s", addr)
	log.Printf("Frontend expected at: %s", config.AppConfig.FrontendURL)

	if err := http.ListenAndServe(addr, router); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}
