package models

// LarkTokenResponse is the response from Lark auth API
type LarkTokenResponse struct {
	Code              int    `json:"code"`
	Msg               string `json:"msg"`
	TenantAccessToken string `json:"tenant_access_token"`
	Expire            int    `json:"expire"`
}

// AttendanceRecord represents a single employee attendance record
type AttendanceRecord struct {
	UserID        string `json:"user_id"`
	EmployeeName  string `json:"employee_name"`
	EmployeeNo    string `json:"employee_no"`
	GroupID       string `json:"group_id"`
	GroupName     string `json:"group_name"`
	ShiftID       string `json:"shift_id"`
	ShiftName     string `json:"shift_name"`
	Date                     string `json:"date"`
	CheckInTime              string `json:"check_in_time"`
	CheckOutTime             string `json:"check_out_time"`
	CheckInShiftTime         string `json:"check_in_shift_time"`
	CheckOutShiftTime        string `json:"check_out_shift_time"`
	WorkDuration             int    `json:"work_duration"` // in minutes
	CheckInLocationName      string `json:"check_in_location_name"`
	CheckOutLocationName     string `json:"check_out_location_name"`
	CheckInIsOffsite         bool   `json:"check_in_is_offsite"`
	CheckOutIsOffsite        bool   `json:"check_out_is_offsite"`
	CheckInResultSupplement  string `json:"check_in_result_supplement"`
	CheckOutResultSupplement string `json:"check_out_result_supplement"`
	Status        string `json:"status"`        // Normal, Late, Early-Leave, Absent
	IsOnTime      bool   `json:"is_on_time"`
	Overtime      int    `json:"overtime"` // in minutes
}

// AttendanceGroup represents an attendance group
type AttendanceGroup struct {
	GroupID   string `json:"group_id"`
	GroupName string `json:"group_name"`
}

// EmployeeInfo represents a row in Employee_Info bitable table
type EmployeeInfo struct {
	RecordID     string `json:"record_id"`
	UserID       string `json:"user_id"`
	Name         string `json:"name"`
	EmployeeNo   string `json:"employee_no"`
	EmployeeType string `json:"employee_type"`
	Email        string `json:"email"`
	Mobile       string `json:"mobile"`
	Gender       string `json:"gender"`
	Country      string `json:"country"`
	Status       string `json:"status"`
	JoinTime     int64  `json:"join_time"`
}

// DepartmentInfo represents a row in Department_Info bitable table
type DepartmentInfo struct {
	DepartmentID string `json:"department_id"`
	Name         string `json:"name"`
	ChatID       string `json:"chat_id"`
	Status       string `json:"status"`
}

// AttendanceRecordsRequest is the query params from frontend
type AttendanceRecordsRequest struct {
	StartDate string   `json:"start_date"` // YYYYMMDD
	EndDate   string   `json:"end_date"`   // YYYYMMDD
	UserIDs   []string `json:"user_ids"`
}

// LarkAttendanceUserRecord maps Lark API response fields
type LarkAttendanceUserRecord struct {
	UserID        string `json:"user_id"`
	GroupID       string `json:"group_id"`
	ShiftID       string `json:"shift_id"`
	Date          string `json:"date"`
	CheckInTime   int64  `json:"check_in_time"`
	CheckOutTime  int64  `json:"check_out_time"`
	WorkDuration  int    `json:"work_duration"`
	CheckInResult string `json:"check_in_result"`
}

// LarkAttendanceGroupItem for Lark group list response
type LarkAttendanceGroupItem struct {
	GroupID string `json:"group_id"`
	GroupNa string `json:"group_name"`
}

// LarkUserInfoItem for Lark user info response
type LarkUserInfo struct {
	UserID string `json:"user_id"`
	Name   string `json:"name"`
	EnName string `json:"en_name"`
}

// SyncResult is returned after a sync operation
type SyncResult struct {
	Success     bool   `json:"success"`
	Message     string `json:"message"`
	RecordCount int    `json:"record_count"`
	Date        string `json:"date"`
}

// APIResponse is a generic API envelope
type APIResponse struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
}
