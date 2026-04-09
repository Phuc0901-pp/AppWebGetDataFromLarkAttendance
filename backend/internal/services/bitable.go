package services

import (
	"encoding/json"
	"fmt"
	"time"

	"lark-attendance-backend/internal/config"
	"lark-attendance-backend/internal/models"
)

type BitableRecordField struct {
	Fields map[string]interface{} `json:"fields"`
}

type BatchCreateRequest struct {
	Records []BitableRecordField `json:"records"`
}

// SyncAttendanceToBase pushes attendance records directly to Lark Bitable
func (s *LarkService) SyncAttendanceToBase(records []models.AttendanceRecord) (int, error) {
	if len(records) == 0 {
		return 0, nil
	}

	appToken := config.AppConfig.LarkBitableAppToken
	tableID := config.AppConfig.LarkBitableTableID

	if appToken == "" || tableID == "" {
		return 0, fmt.Errorf("bitable app token or table ID is not configured")
	}

	var bitableRecords []BitableRecordField

	for _, r := range records {
		fields := make(map[string]interface{})

		loc := time.FixedZone("UTC+7", 7*3600)

		// "Date" expects ms timestamp
		dateParsed, err := time.ParseInLocation("2006-01-02", r.Date, loc)
		if err == nil {
			fields["Date"] = dateParsed.UnixMilli()
		} else {
            // fallback if it didn't have dashes
            dateParsed, err = time.ParseInLocation("20060102", r.Date, loc)
            if err == nil {
                fields["Date"] = dateParsed.UnixMilli()
            }
        }

		fields["User id"] = r.UserID

		// Employee User field expects an array of objects
		if r.UserID != "" {
			fields["Employee"] = []map[string]interface{}{{"id": r.UserID}}
		}
		
		if r.GroupName != "" {
			fields["Group name"] = r.GroupName
		}
		if r.ShiftName != "" {
			fields["Shift name"] = r.ShiftName
		}
		
		// Un-format checkintime back to ms
		if r.CheckInTime != "" {
			parsedCheckIn, err := time.ParseInLocation("2006-01-02 15:04:05", r.Date+" "+r.CheckInTime, loc)
			if err == nil {
				fields["Check in time"] = parsedCheckIn.UnixMilli()
			}
		}
		if r.CheckOutTime != "" {
			parsedCheckOut, err := time.ParseInLocation("2006-01-02 15:04:05", r.Date+" "+r.CheckOutTime, loc)
			if err == nil {
				fields["Check out time"] = parsedCheckOut.UnixMilli()
			}
		}
		
		if r.CheckInShiftTime != "" {
			parsedCheckInShift, err := time.ParseInLocation("2006-01-02 15:04:05", r.Date+" "+r.CheckInShiftTime, loc)
			if err == nil {
				fields["Check in shift time"] = parsedCheckInShift.UnixMilli()
			}
		}
		if r.CheckOutShiftTime != "" {
			parsedCheckOutShift, err := time.ParseInLocation("2006-01-02 15:04:05", r.Date+" "+r.CheckOutShiftTime, loc)
			if err == nil {
				fields["Check out shift time"] = parsedCheckOutShift.UnixMilli()
			}
		}

		if r.CheckInLocationName != "" {
			fields["Check in location name"] = r.CheckInLocationName
		}
		if r.CheckOutLocationName != "" {
			fields["Check out location name"] = r.CheckOutLocationName
		}
		if r.CheckInResultSupplement != "" {
			fields["Check in result supplement"] = r.CheckInResultSupplement
		}
		if r.CheckOutResultSupplement != "" {
			fields["Check out result supplement"] = r.CheckOutResultSupplement
		}
		if r.CheckInIsOffsite {
			fields["Check in - Is offsite"] = "True"
		} else {
			fields["Check in - Is offsite"] = "False"
		}
		if r.CheckOutIsOffsite {
			fields["Check out - Is offsite"] = "True"
		} else {
			fields["Check out - Is offsite"] = "False"
		}

		// Status mappings... The bitable uses exact names:
		// Normal, Late, EarlyLeave, Lack, Todo, Absent, SystemCheck, NoNeedCheck
		// Our GetAttendanceRecords func mapped it to Vietnamese!
		// Let me just send the Vietnamese status or revert the mapping.
		// Wait, the SingleSelect field in Bitable has options like: "Normal", "Late", "Early", "Todo", "Absent", "Lack".
		// We'll reverse map the Vietnamese status to avoid changing `lark.go` which the Frontend uses.
		fields["Check in result"] = reverseStatusMap(r.Status)
		fields["Check out result"] = reverseStatusMap(r.Status)
		
		// Status Lookup uses exact names. I will set the Status field if it exists.
		
		bitableRecords = append(bitableRecords, BitableRecordField{
			Fields: fields,
		})
	}

	// Chunk into arrays of 500 (Bitable API limit)
	chunkSize := 500
	totalInserted := 0

	for i := 0; i < len(bitableRecords); i += chunkSize {
		end := i + chunkSize
		if end > len(bitableRecords) {
			end = len(bitableRecords)
		}
		
		chunk := bitableRecords[i:end]
		reqBody := BatchCreateRequest{Records: chunk}
		
		endpoint := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records/batch_create?user_id_type=user_id", appToken, tableID)
		
		respRaw, err := s.doRequest("POST", endpoint, reqBody)
		if err != nil {
			return totalInserted, fmt.Errorf("bitable chunk insert error: %w", err)
		}
		
		var respData struct {
			Code int `json:"code"`
			Msg string `json:"msg"`
			Data struct {
				Records []interface{} `json:"records"`
			} `json:"data"`
		}
		if err := json.Unmarshal(respRaw, &respData); err != nil {
			return totalInserted, fmt.Errorf("failed parsing bitable resp: %w", err)
		}
		if respData.Code != 0 {
			return totalInserted, fmt.Errorf("lark error adding records: %s (Raw: %s)", respData.Msg, string(respRaw))
		}
		
		totalInserted += len(chunk)
	}

	return totalInserted, nil
}

func reverseStatusMap(vnStatus string) string {
	switch vnStatus {
	case "Không cần chấm":
		return "NoNeedCheck"
	case "Hệ thống":
		return "SystemCheck"
	case "Vắng mặt":
		return "Absent"
	case "Chưa cấu hình":
		return "NotConfig"
	case "Chưa chấm":
		return "Todo"
	case "Bình thường":
		return "Normal"
	case "Đi muộn":
		return "Late"
	case "Về sớm":
		return "Early" // EarlyLeave in Anycross is "Early" in Bitable options
	case "Thiếu chấm":
		return "Lack"
	default:
		return vnStatus
	}
}

// GetActiveUserIDsFromBitable reads the Employee_Info Bitable table and returns
// only User IDs of employees whose status is "Active".
func (s *LarkService) GetActiveUserIDsFromBitable(appToken, tableID string) ([]string, error) {
	var userIDs []string
	pageToken := ""

	for {
		url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records?page_size=100", appToken, tableID)
		if pageToken != "" {
			url += "&page_token=" + pageToken
		}

		raw, err := s.doRequest("GET", url, nil)
		if err != nil {
			return nil, fmt.Errorf("failed to fetch Employee_Info records: %w", err)
		}

		var resp struct {
			Code int    `json:"code"`
			Msg  string `json:"msg"`
			Data struct {
				HasMore   bool   `json:"has_more"`
				PageToken string `json:"page_token"`
				Items     []struct {
					Fields map[string]json.RawMessage `json:"fields"`
				} `json:"items"`
			} `json:"data"`
		}

		if err := json.Unmarshal(raw, &resp); err != nil {
			return nil, fmt.Errorf("failed to parse Employee_Info response: %w", err)
		}
		if resp.Code != 0 {
			return nil, fmt.Errorf("bitable error code %d: %s", resp.Code, resp.Msg)
		}

		for _, item := range resp.Data.Items {
			// Parse "status" field - it's a SingleSelect, so it can be a string or object
			status := extractBitableText(item.Fields["status"])
			if status != "Active" {
				continue
			}

			// Parse "user_id" field - stored as text
			uid := extractBitableText(item.Fields["user_id"])
			if uid != "" {
				userIDs = append(userIDs, uid)
			}
		}

		if !resp.Data.HasMore {
			break
		}
		pageToken = resp.Data.PageToken
	}

	return userIDs, nil
}

func extractBitableText(raw json.RawMessage) string {
	if len(raw) == 0 {
		return ""
	}

	var s string
	if json.Unmarshal(raw, &s) == nil {
		return s
	}

	var obj struct {
		Text  string `json:"text"`
		Value string `json:"value"`
	}
	if json.Unmarshal(raw, &obj) == nil {
		if obj.Text != "" {
			return obj.Text
		}
		return obj.Value
	}

	var arr []struct {
		Text string `json:"text"`
	}
	if json.Unmarshal(raw, &arr) == nil && len(arr) > 0 {
		return arr[0].Text
	}

	return ""
}

func extractBitableUser(raw json.RawMessage) string {
	if len(raw) == 0 {
		return ""
	}
	var arr []struct {
		Name string `json:"name"`
	}
	if json.Unmarshal(raw, &arr) == nil && len(arr) > 0 {
		return arr[0].Name
	}
	return ""
}

func extractBitableInt64(raw json.RawMessage) int64 {
	if len(raw) == 0 {
		return 0
	}
	var num float64
	if json.Unmarshal(raw, &num) == nil {
		return int64(num)
	}
	return 0
}

// GetEmployeesFromBitable fetches all rows from the Employee_Info table.
func (s *LarkService) GetEmployeesFromBitable(appToken, tableID string) ([]models.EmployeeInfo, error) {
	var employees []models.EmployeeInfo
	pageToken := ""

	for {
		url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records?page_size=100&user_id_type=user_id", appToken, tableID)
		if pageToken != "" {
			url += "&page_token=" + pageToken
		}

		raw, err := s.doRequest("GET", url, nil)
		if err != nil {
			return nil, fmt.Errorf("failed to fetch employees: %w", err)
		}

		var resp struct {
			Code int    `json:"code"`
			Msg  string `json:"msg"`
			Data struct {
				HasMore   bool   `json:"has_more"`
				PageToken string `json:"page_token"`
				Items     []struct {
					RecordID string                     `json:"record_id"`
					Fields   map[string]json.RawMessage `json:"fields"`
				} `json:"items"`
			} `json:"data"`
		}
		if err := json.Unmarshal(raw, &resp); err != nil {
			return nil, err
		}
		if resp.Code != 0 {
			return nil, fmt.Errorf("bitable error %d: %s", resp.Code, resp.Msg)
		}

		for _, item := range resp.Data.Items {
			f := item.Fields
			emp := models.EmployeeInfo{
				RecordID:     item.RecordID,
				UserID:       extractBitableText(f["user_id"]),
				Name:         extractBitableText(f["name"]),
				EmployeeNo:   extractBitableText(f["employee_no"]),
				EmployeeType: extractBitableText(f["employee_type"]),
				Email:        extractBitableText(f["email"]),
				Mobile:       extractBitableText(f["mobile"]),
				Gender:       extractBitableText(f["gender"]),
				Country:      extractBitableText(f["country"]),
				Status:       extractBitableText(f["status"]),
			}
			// join_time is a timestamp (ms number)
			if f["join_time"] != nil {
				var ts int64
				if json.Unmarshal(f["join_time"], &ts) == nil {
					emp.JoinTime = ts
				}
			}
			employees = append(employees, emp)
		}

		if !resp.Data.HasMore {
			break
		}
		pageToken = resp.Data.PageToken
	}
	return employees, nil
}

// GetDepartmentsFromBitable fetches all rows from the Department_Info table.
func (s *LarkService) GetDepartmentsFromBitable(appToken, tableID string) ([]models.DepartmentInfo, error) {
	var depts []models.DepartmentInfo
	pageToken := ""

	for {
		url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records?page_size=100", appToken, tableID)
		if pageToken != "" {
			url += "&page_token=" + pageToken
		}

		raw, err := s.doRequest("GET", url, nil)
		if err != nil {
			return nil, fmt.Errorf("failed to fetch departments: %w", err)
		}

		var resp struct {
			Code int    `json:"code"`
			Msg  string `json:"msg"`
			Data struct {
				HasMore   bool   `json:"has_more"`
				PageToken string `json:"page_token"`
				Items     []struct {
					Fields map[string]json.RawMessage `json:"fields"`
				} `json:"items"`
			} `json:"data"`
		}
		if err := json.Unmarshal(raw, &resp); err != nil {
			return nil, err
		}
		if resp.Code != 0 {
			return nil, fmt.Errorf("bitable error %d: %s", resp.Code, resp.Msg)
		}

		for _, item := range resp.Data.Items {
			f := item.Fields
			depts = append(depts, models.DepartmentInfo{
				DepartmentID: extractBitableText(f["department_id"]),
				Name:         extractBitableText(f["name"]),
				ChatID:       extractBitableText(f["chat_id"]),
				Status:       extractBitableText(f["status"]),
			})
		}

		if !resp.Data.HasMore {
			break
		}
		pageToken = resp.Data.PageToken
	}
	return depts, nil
}

// UpdateEmployeeStatusInBitable updates the status field of a specific record
func (s *LarkService) UpdateEmployeeStatusInBitable(appToken, tableID, recordID, status string) error {
	url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records/%s", appToken, tableID, recordID)
	
	payload := map[string]interface{}{
		"fields": map[string]interface{}{
			"status": status,
		},
	}
	
	raw, err := s.doRequest("PUT", url, payload)
	if err != nil {
		return fmt.Errorf("failed to update record: %w", err)
	}

	var resp struct {
		Code int    `json:"code"`
		Msg  string `json:"msg"`
	}
	if err := json.Unmarshal(raw, &resp); err != nil {
		return err
	}
	if resp.Code != 0 {
		return fmt.Errorf("bitable error %d: %s", resp.Code, resp.Msg)
	}

	return nil
}

// GetAttendanceFromBitable fetches synced records from Bitable and manually filters by date + userID
func (s *LarkService) GetAttendanceFromBitable(appToken, tableID, startDate, endDate string, userIDs []string) ([]models.AttendanceRecord, error) {
	var records []models.AttendanceRecord
	pageToken := ""

	// Parse filtering dates
	var startMilli, endMilli int64
	loc := time.FixedZone("UTC+7", 7*3600)
	if startDate != "" {
		if t, err := time.ParseInLocation("20060102", startDate, loc); err == nil {
			startMilli = t.UnixMilli()
		}
	}
	if endDate != "" {
		if t, err := time.ParseInLocation("20060102", endDate, loc); err == nil {
			// end date inclusive so add 24h
			endMilli = t.Add(24 * time.Hour).UnixMilli()
		}
	}

	userMap := make(map[string]bool)
	for _, uid := range userIDs {
		userMap[uid] = true
	}

	for {
		url := fmt.Sprintf("/bitable/v1/apps/%s/tables/%s/records?page_size=500", appToken, tableID)
		if pageToken != "" {
			url += "&page_token=" + pageToken
		}

		raw, err := s.doRequest("GET", url, nil)
		if err != nil {
			return nil, err
		}

		var resp struct {
			Code int    `json:"code"`
			Msg  string `json:"msg"`
			Data struct {
				HasMore   bool   `json:"has_more"`
				PageToken string `json:"page_token"`
				Items     []struct {
					Fields map[string]json.RawMessage `json:"fields"`
				} `json:"items"`
			} `json:"data"`
		}

		if err := json.Unmarshal(raw, &resp); err != nil {
			return nil, err
		}
		if resp.Code != 0 {
			return nil, fmt.Errorf("bitable error %d: %s", resp.Code, resp.Msg)
		}

		for _, item := range resp.Data.Items {
			f := item.Fields

			// Filter Date range
			dateMilli := extractBitableInt64(f["Date"])
			if startMilli > 0 && dateMilli < startMilli {
				continue
			}
			if endMilli > 0 && dateMilli >= endMilli {
				continue
			}

			// Filter Users
			uid := extractBitableText(f["Employee ID"])
			if len(userIDs) > 0 && !userMap[uid] {
				continue
			}

			// Format Date CheckIn CheckOut back to strings
			rec := models.AttendanceRecord{
				UserID:        uid,
				EmployeeName:  extractBitableUser(f["Employee"]),
				GroupName:     extractBitableText(f["Group name"]),
				ShiftName:     extractBitableText(f["Shift name"]),
				CheckInLocationName: extractBitableText(f["Check in location name"]),
				CheckOutLocationName: extractBitableText(f["Check out location name"]),
				CheckInResultSupplement: extractBitableText(f["Check in result supplement"]),
				CheckOutResultSupplement: extractBitableText(f["Check out result supplement"]),
				Status:        extractBitableText(f["Check in result"]),
			}

			if rec.Status == "" {
				rec.Status = extractBitableText(f["Check out result"])
			}

			if dateMilli > 0 {
				rec.Date = time.UnixMilli(dateMilli).Format("20060102")
			}
			
			cinMilli := extractBitableInt64(f["Check in time"])
			if cinMilli > 0 {
				rec.CheckInTime = time.UnixMilli(cinMilli).Format("15:04:05")
			}
			coutMilli := extractBitableInt64(f["Check out time"])
			if coutMilli > 0 {
				rec.CheckOutTime = time.UnixMilli(coutMilli).Format("15:04:05")
			}

			// Boolean offsite
			if extractBitableText(f["Check in - Is offsite"]) == "True" {
				rec.CheckInIsOffsite = true
			}
			if extractBitableText(f["Check out - Is offsite"]) == "True" {
				rec.CheckOutIsOffsite = true
			}

			records = append(records, rec)
		}

		if !resp.Data.HasMore {
			break
		}
		pageToken = resp.Data.PageToken
	}

	return records, nil
}

