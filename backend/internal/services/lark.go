package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"sync"
	"time"

	"lark-attendance-backend/internal/config"
	"lark-attendance-backend/internal/models"
)

const (
	larkBaseURL = "https://open.larksuite.com/open-apis"
)

// LarkService handles all communication with Lark Open API
type LarkService struct {
	mu          sync.Mutex
	accessToken string
	tokenExpiry time.Time
	httpClient  *http.Client
}

func NewLarkService() *LarkService {
	return &LarkService{
		httpClient: &http.Client{Timeout: 30 * time.Second},
	}
}

// getAccessToken retrieves or refreshes the tenant access token
func (s *LarkService) GetAccessToken() (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.accessToken != "" && time.Now().Before(s.tokenExpiry) {
		return s.accessToken, nil
	}

	payload := map[string]string{
		"app_id":     config.AppConfig.LarkAppID,
		"app_secret": config.AppConfig.LarkAppSecret,
	}
	body, _ := json.Marshal(payload)

	resp, err := s.httpClient.Post(
		larkBaseURL+"/auth/v3/tenant_access_token/internal",
		"application/json",
		bytes.NewBuffer(body),
	)
	if err != nil {
		return "", fmt.Errorf("failed to get tenant token: %w", err)
	}
	defer resp.Body.Close()

	var tokenResp models.LarkTokenResponse
	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		return "", fmt.Errorf("failed to decode token resp: %w", err)
	}
	if tokenResp.Code != 0 {
		return "", fmt.Errorf("lark token error: %s", tokenResp.Msg)
	}

	s.accessToken = tokenResp.TenantAccessToken
	s.tokenExpiry = time.Now().Add(time.Duration(tokenResp.Expire-60) * time.Second)
	return s.accessToken, nil
}

// doRequest is a helper for making authenticated GET/POST requests to Lark APIs
func (s *LarkService) doRequest(method, endpoint string, body interface{}) ([]byte, error) {
	token, err := s.GetAccessToken()

	if err != nil {
		return nil, err
	}

	var reqBody io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		reqBody = bytes.NewBuffer(b)
	}

	req, err := http.NewRequest(method, larkBaseURL+endpoint, reqBody)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	return io.ReadAll(resp.Body)
}

// GetAttendanceGroups returns all attendance groups visible to the app
func (s *LarkService) GetAttendanceGroups() ([]models.AttendanceGroup, error) {
	type GroupListResp struct {
		Code int    `json:"code"`
		Msg  string `json:"msg"`
		Data struct {
			GroupList []struct {
				GroupID   string `json:"group_id"`
				GroupName string `json:"group_name"`
			} `json:"group_list"`
		} `json:"data"`
	}

	rawBody, err := s.doRequest("GET", "/attendance/v1/groups?page_size=50", nil)
	if err != nil {
		return nil, err
	}

	var respData GroupListResp
	fmt.Printf("GetGroups rawBody: %s\n", string(rawBody))
	if err := json.Unmarshal(rawBody, &respData); err != nil {
		return nil, err
	}

	groups := make([]models.AttendanceGroup, 0, len(respData.Data.GroupList))
	for _, g := range respData.Data.GroupList {
		groups = append(groups, models.AttendanceGroup{
			GroupID:   g.GroupID,
			GroupName: g.GroupName,
		})
	}
	return groups, nil
}

// GetAllUserIDs retrieves all user IDs within the tenant
func (s *LarkService) GetAllUserIDs() ([]string, error) {
	var allUserIDs []string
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
				Items []struct {
					UserID string `json:"user_id"`
				} `json:"items"`
				HasMore   bool   `json:"has_more"`
				PageToken string `json:"page_token"`
			} `json:"data"`
		}

		if err := json.Unmarshal(rawBody, &respData); err != nil {
			return nil, err
		}

		for _, item := range respData.Data.Items {
			if item.UserID != "" {
				allUserIDs = append(allUserIDs, item.UserID)
			}
		}

		if !respData.Data.HasMore || respData.Data.PageToken == "" {
			break
		}
		pageToken = respData.Data.PageToken
	}

	return allUserIDs, nil
}

// GetAttendanceRecords fetches attendance records for a date range
func (s *LarkService) GetAttendanceRecords(startDate, endDate string, userIDs []string) ([]models.AttendanceRecord, error) {
	if len(userIDs) == 0 {
		var err error
		userIDs, err = s.GetAllUserIDs()
		if err != nil {
			return nil, fmt.Errorf("failed to get all user ids: %w", err)
		}
		if len(userIDs) == 0 {
			return []models.AttendanceRecord{}, nil
		}
	}
	startInt, _ := strconv.Atoi(startDate)
	endInt, _ := strconv.Atoi(endDate)

	var allRecords []models.AttendanceRecord

	// Chunk userIDs up to 50 users per request
	chunkSize := 50
	for i := 0; i < len(userIDs); i += chunkSize {
		end := i + chunkSize
		if end > len(userIDs) {
			end = len(userIDs)
		}
		
		chunk := userIDs[i:end]

		payload := map[string]interface{}{
			"check_date_from": startInt,
			"check_date_to":   endInt,
			"user_ids":        chunk,
		}

		rawBody, err := s.doRequest("POST", "/attendance/v1/user_tasks/query?employee_type=employee_id", payload)
		if err != nil {
			return nil, err
		}

	type TaskQueryResp struct {
		Code int    `json:"code"`
		Msg  string `json:"msg"`
		Data struct {
			UserTaskResults []struct {
				UserID       string `json:"user_id"`
				EmployeeName string `json:"employee_name"`
				EmployeeNo   string `json:"employee_no"`
				GroupID      string `json:"group_id"`
				ShiftID      string `json:"shift_id"`
				Day          int    `json:"day"`
				Records      []struct {
					CheckInRecord struct {
						CheckTime    string `json:"check_time"`
						LocationName string `json:"location_name"`
						IsField      bool   `json:"is_field"`
					} `json:"check_in_record"`
					CheckOutRecord struct {
						CheckTime    string `json:"check_time"`
						LocationName string `json:"location_name"`
						IsField      bool   `json:"is_field"`
					} `json:"check_out_record"`
					CheckInResult            string `json:"check_in_result"`
					CheckOutResult           string `json:"check_out_result"`
					CheckInResultSupplement  string `json:"check_in_result_supplement"`
					CheckOutResultSupplement string `json:"check_out_result_supplement"`
					CheckInShiftTime         string `json:"check_in_shift_time"`
					CheckOutShiftTime        string `json:"check_out_shift_time"`
					WorkDuration             int    `json:"work_duration"`
				} `json:"records"`
			} `json:"user_task_results"`
		} `json:"data"`
	}

	var respData TaskQueryResp
	if err := json.Unmarshal(rawBody, &respData); err != nil {
		return nil, fmt.Errorf("parse error: %w, raw: %s", err, string(rawBody))
	}

		if respData.Code != 0 {
			return nil, fmt.Errorf("lark error querying tasks: %s", respData.Msg)
		}

		for _, r := range respData.Data.UserTaskResults {
            dateStr := strconv.Itoa(r.Day)
            if len(dateStr) == 8 {
                // Convert 20260404 to 2026-04-04
                dateStr = dateStr[:4] + "-" + dateStr[4:6] + "-" + dateStr[6:]
            }

            // Defaults
			checkIn := ""
			checkOut := ""
			checkInShift := ""
			checkOutShift := ""
            workDur := 0
            resIn := ""
            resOut := ""
            
            checkInLoc := ""
            checkOutLoc := ""
            checkInOffsite := false
            checkOutOffsite := false
            checkInSupp := ""
            checkOutSupp := ""

            if len(r.Records) > 0 {
                rec := r.Records[0]
                if rec.CheckInRecord.CheckTime != "" && rec.CheckInRecord.CheckTime != "0" {
                    ts, _ := strconv.ParseInt(rec.CheckInRecord.CheckTime, 10, 64)
                    checkIn = time.Unix(ts, 0).Format("15:04:05")
                }
                if rec.CheckOutRecord.CheckTime != "" && rec.CheckOutRecord.CheckTime != "0" {
                    ts, _ := strconv.ParseInt(rec.CheckOutRecord.CheckTime, 10, 64)
                    checkOut = time.Unix(ts, 0).Format("15:04:05")
                }
                if rec.CheckInShiftTime != "" && rec.CheckInShiftTime != "0" {
                    ts, _ := strconv.ParseInt(rec.CheckInShiftTime, 10, 64)
                    checkInShift = time.Unix(ts, 0).Format("15:04:05")
                }
                if rec.CheckOutShiftTime != "" && rec.CheckOutShiftTime != "0" {
                    ts, _ := strconv.ParseInt(rec.CheckOutShiftTime, 10, 64)
                    checkOutShift = time.Unix(ts, 0).Format("15:04:05")
                }
                workDur = rec.WorkDuration
                resIn = rec.CheckInResult
                resOut = rec.CheckOutResult
                checkInLoc = rec.CheckInRecord.LocationName
                checkOutLoc = rec.CheckOutRecord.LocationName
                checkInOffsite = rec.CheckInRecord.IsField
                checkOutOffsite = rec.CheckOutRecord.IsField
                checkInSupp = rec.CheckInResultSupplement
                checkOutSupp = rec.CheckOutResultSupplement
            }

            // Combine status or pick one
			status := mapStatus(resIn)
            if status == "Bình thường" && resOut != "" && resOut != "Normal" {
                status = mapStatus(resOut)
            }
            if status == "" {
                status = "Chưa chấm"
            }

			allRecords = append(allRecords, models.AttendanceRecord{
				UserID:       r.UserID,
				EmployeeName: r.EmployeeName,
				EmployeeNo:   r.EmployeeNo,
				GroupID:      r.GroupID,
				GroupName:    s.fetchGroupName(r.GroupID),
				ShiftID:      r.ShiftID,
				ShiftName:    s.fetchShiftName(r.ShiftID),
				Date:         dateStr,
				CheckInTime:  checkIn,
				CheckOutTime: checkOut,
				CheckInShiftTime: checkInShift,
				CheckOutShiftTime: checkOutShift,
				WorkDuration: workDur,
				CheckInLocationName:      checkInLoc,
				CheckOutLocationName:     checkOutLoc,
				CheckInIsOffsite:         checkInOffsite,
				CheckOutIsOffsite:        checkOutOffsite,
				CheckInResultSupplement:  checkInSupp,
				CheckOutResultSupplement: checkOutSupp,
				Status:       status,
				IsOnTime:     (resIn == "Normal" || resIn == "NoNeedCheck" || resIn == "SystemCheck") && (resOut == "Normal" || resOut == "NoNeedCheck" || resOut == "SystemCheck"),
				Overtime:     0, // TODO if need overtime
			})
		}
	}
	return allRecords, nil
}

func mapStatus(result string) string {
	switch result {
	case "NoNeedCheck":
		return "Không cần chấm"
	case "SystemCheck":
		return "Hệ thống"
	case "Absent":
		return "Vắng mặt"
	case "NotConfig":
		return "Chưa cấu hình"
	case "Todo":
		return "Chưa chấm"
	case "Ok":
		return "Bình thường"
	case "Late":
		return "Đi muộn"
	case "EarlyLeave":
		return "Về sớm"
	case "Lack":
		return "Thiếu chấm"
	default:
		return result
	}
}

var (
	groupCache = make(map[string]string)
	shiftCache = make(map[string]string)
)

func (s *LarkService) fetchGroupName(id string) string {
	if id == "" || id == "0" {
		return ""
	}
	if n, ok := groupCache[id]; ok {
		return n
	}
	raw, err := s.doRequest("GET", "/attendance/v1/groups/"+id+"?employee_type=employee_id&dept_type=open_id", nil)
	if err == nil {
		var res struct {
			Data struct {
				GroupName string `json:"group_name"`
			} `json:"data"`
		}
		json.Unmarshal(raw, &res)
		groupCache[id] = res.Data.GroupName
		return res.Data.GroupName
	}
	return ""
}

func (s *LarkService) fetchShiftName(id string) string {
	if id == "" || id == "0" {
		return ""
	}
	if n, ok := shiftCache[id]; ok {
		return n
	}
	raw, err := s.doRequest("GET", "/attendance/v1/shifts/"+id, nil)
	if err == nil {
		var res struct {
			Data struct {
				ShiftName string `json:"shift_name"`
			} `json:"data"`
		}
		json.Unmarshal(raw, &res)
		shiftCache[id] = res.Data.ShiftName
		return res.Data.ShiftName
	}
	return ""
}
