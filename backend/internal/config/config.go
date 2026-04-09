package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	LarkAppID           string
	LarkAppSecret       string
	Port                string
	FrontendURL         string
	LarkBitableAppToken        string
	LarkBitableTableID         string
	LarkBitableEmployeeTableID string
	LarkBitableDeptTableID     string
}

var AppConfig *Config

func Load() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using system environment variables")
	}

	AppConfig = &Config{
		LarkAppID:           getEnv("LARK_APP_ID", ""),
		LarkAppSecret:       getEnv("LARK_APP_SECRET", ""),
		Port:                getEnv("PORT", "2709"),
		FrontendURL:         getEnv("FRONTEND_URL", "http://localhost:2708"),
		LarkBitableAppToken:        getEnv("LARK_BITABLE_APP_TOKEN", ""),
		LarkBitableTableID:         getEnv("LARK_BITABLE_TABLE_ID", ""),
		LarkBitableEmployeeTableID: getEnv("LARK_BITABLE_EMPLOYEE_TABLE_ID", ""),
		LarkBitableDeptTableID:     getEnv("LARK_BITABLE_DEPT_TABLE_ID", ""),
	}

	if AppConfig.LarkAppID == "" || AppConfig.LarkAppSecret == "" {
		log.Println("[WARN] LARK_APP_ID or LARK_APP_SECRET is empty. Please configure .env file.")
	}
}

func getEnv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
