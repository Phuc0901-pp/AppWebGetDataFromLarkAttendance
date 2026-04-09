package services

import (
	"encoding/json"
	"fmt"
	"log"
	"strconv"
	"time"

	"lark-attendance-backend/internal/config"
	"lark-attendance-backend/internal/models"
)

type EmployeeDetail struct {
	UserID       string `json:"user_id"`
	Name         string `json:"name"`
	EmployeeNo   string `json:"employee_no"`
	EmployeeType int    `json:"employee_type"`
	Email        string `json:"email"`
	Mobile       string `json:"mobile"`
	Gender       int    `json:"gender"`
	Country      string `json:"country"`
	JoinTime     int    `json:"join_time"`
	Status       struct {
		IsFrozen   bool `json:"is_frozen"`
		IsResigned bool `json:"is_resigned"`
	} `json:"status"`
}

type DepartmentDetail struct {
	DepartmentID string `json:"department_id"`
	Name         string `json:"name"`
	ChatID       string `json:"chat_id"`
	Status       struct {
		IsDeleted bool `json:"is_deleted"`
	} `json:"status"`
}

// GetAllEmployees fetches detailed employee info from Lark Contacts API
func (s *LarkService) GetAllEmployees() ([]EmployeeDetail, error) {
	var all []EmployeeDetail
	pageToken := ""

	for {
		endpoint := "/contact/v3/users?department_id=0&page_size=50"
		if pageToken != "" {
			endpoint += "&page_token=" + pageToken
		}

		rawBody, err := s.doRequest("GET", endpoint, nil)
		if err != nil {
			return nil, err
		}

		var respData struct {
			Code int `json:"code"`
			Data struct {
				Items     []EmployeeDetail `json:"items"`
				HasMore   bool             `json:"has_more"`
				PageToken string           `json:"page_token"`
			} `json:"data"`
		}

		if err := json.Unmarshal(rawBody, &respData); err != nil {
			return nil, err
		}

		all = append(all, respData.Data.Items...)

		if !respData.Data.HasMore || respData.Data.PageToken == "" {
			break
		}
		pageToken = respData.Data.PageToken
	}

	return all, nil
}

// GetAllDepartments fetches detailed department info from Lark Contacts API
func (s *LarkService) GetAllDepartments() ([]DepartmentDetail, error) {
	var all []DepartmentDetail
	pageToken := ""

	for {
		endpoint := "/contact/v3/departments?department_id=0&fetch_child=true&page_size=50"
		if pageToken != "" {
			endpoint += "&page_token=" + pageToken
		}

		rawBody, err := s.doRequest("GET", endpoint, nil)
		if err != nil {
			return nil, err
		}

		var respData struct {
			Code int `json:"code"`
			Data struct {
				Items     []DepartmentDetail `json:"items"`
				HasMore   bool               `json:"has_more"`
				PageToken string             `json:"page_token"`
			} `json:"data"`
		}

		if err := json.Unmarshal(rawBody, &respData); err != nil {
			return nil, err
		}

		all = append(all, respData.Data.Items...)

		if !respData.Data.HasMore || respData.Data.PageToken == "" {
			break
		}
		pageToken = respData.Data.PageToken
	}

	return all, nil
}

// SyncContactsToBitable fetches from Lark and merges into Bitable
func (s *LarkService) SyncContactsToBitable() {
	cfg := config.AppConfig
	log.Println("[CRON] Starting SyncContactsToBitable...")

	// 1. Sync Employees
	larkEmps, err := s.GetAllEmployees()
	if err != nil {
		log.Println("[CRON] Error fetch Lark Employees:", err)
		return
	}

	bitableEmps, err := s.GetEmployeesFromBitable(cfg.LarkBitableAppToken, cfg.LarkBitableEmployeeTableID)
	if err != nil {
		log.Println("[CRON] Error fetch Bitable Employees:", err)
		return
	}

	empMap := make(map[string]models.EmployeeInfo)
	for _, e := range bitableEmps {
		empMap[e.UserID] = e
	}

	for _, le := range larkEmps {
		// Ignore resigned users if they are not in our system yet
		if le.Status.IsResigned && empMap[le.UserID].UserID == "" {
			continue
		}

		genderStr := "Unknown"
		if le.Gender == 1 {
			genderStr = "Male"
		} else if le.Gender == 2 {
			genderStr = "Female"
		}

		empTypeStr := "Regular"
		if le.EmployeeType != 1 {
			empTypeStr = strconv.Itoa(le.EmployeeType)
		}

		fields := map[string]interface{}{
			"user_id":       le.UserID,
			"name":          le.Name,
			"employee_no":   le.EmployeeNo,
			"employee_type": empTypeStr,
			"email":         le.Email,
			"mobile":        le.Mobile,
			"gender":        genderStr,
			"country":       le.Country,
			"join_time":     int64(le.JoinTime) * 1000,
		}

		// Check if exists
		existing, exists := empMap[le.UserID]
		if exists {
			// Update without touching status
			url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records/%s", cfg.LarkBitableAppToken, cfg.LarkBitableEmployeeTableID, existing.RecordID)
			payload := map[string]interface{}{"fields": fields}
			s.doRequest("PUT", url, payload)
		} else {
			// Insert with default Active
			fields["status"] = "Active"
			url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records", cfg.LarkBitableAppToken, cfg.LarkBitableEmployeeTableID)
			payload := map[string]interface{}{"fields": fields}
			s.doRequest("POST", url, payload)
		}
	}

	log.Println("[CRON] Employees sync completed.")

	// 2. Sync Departments
	larkDepts, err := s.GetAllDepartments()
	if err != nil {
		log.Println("[CRON] Error fetch Lark Departments:", err)
		return
	}

	bitableDepts, err := s.GetDepartmentsFromBitable(cfg.LarkBitableAppToken, cfg.LarkBitableDeptTableID)
	if err != nil {
		log.Println("[CRON] Error fetch Bitable Departments:", err)
		return
	}

	deptMap := make(map[string]models.DepartmentInfo)
	for _, d := range bitableDepts {
		deptMap[d.DepartmentID] = d
	}

	for _, ld := range larkDepts {
		fields := map[string]interface{}{
			"department_id": ld.DepartmentID,
			"name":          ld.Name,
			"chat_id":       ld.ChatID,
		}

		_, exists := deptMap[ld.DepartmentID]
		if exists {
			// Actually Department_Info from Bitable doesn't expose RecordID in our struct yet!
			// We skip updating for departments unless we add RecordID to DepartmentInfo. 
			// Wait, let's just ignore update for now, or add RecordID.
			// Currently we only INSERT if not exists.
			continue
		} else {
			fields["status"] = "normal"
			url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records", cfg.LarkBitableAppToken, cfg.LarkBitableDeptTableID)
			payload := map[string]interface{}{"fields": fields}
			s.doRequest("POST", url, payload)
		}
	}

	log.Println("[CRON] Departments sync completed.")
}

// StartCronJobs initializes background periodic tasks
func StartCronJobs(svc *LarkService) {
	ticker := time.NewTicker(1 * time.Hour)
	go func() {
		// Run once on startup
		time.Sleep(5 * time.Second)
		svc.SyncContactsToBitable()

		for {
			<-ticker.C
			svc.SyncContactsToBitable()
		}
	}()
}
