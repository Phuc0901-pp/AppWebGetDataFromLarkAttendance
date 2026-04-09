import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export interface AttendanceRecord {
  user_id: string;
  employee_name: string;
  employee_no: string;
  group_id: string;
  group_name: string;
  shift_id: string;
  shift_name: string;
  date: string;
  check_in_time: string;
  check_out_time: string;
  work_duration: number;
  status: string;
  is_on_time: boolean;
  overtime: number;
}

export interface AttendanceGroup {
  group_id: string;
  group_name: string;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export const fetchGroups = async (): Promise<AttendanceGroup[]> => {
  const { data } = await api.get<APIResponse<AttendanceGroup[]>>('/attendance/groups');
  if (!data.success) throw new Error(data.error || 'Unknown error');
  return data.data || [];
};

export const fetchRecords = async (
  startDate: string,
  endDate: string,
  userIds?: string
): Promise<AttendanceRecord[]> => {
  const params: Record<string, string> = { start_date: startDate, end_date: endDate };
  if (userIds) params.user_ids = userIds;
  const { data } = await api.get<APIResponse<AttendanceRecord[]>>('/attendance/records', { params });
  if (!data.success) throw new Error(data.error || 'Unknown error');
  return data.data || [];
};

export const checkHealth = async (): Promise<boolean> => {
  try {
    const { data } = await api.get('/health');
    return data.status === 'ok';
  } catch {
    return false;
  }
};

export const syncRecords = async (
  startDate: string,
  endDate: string,
  userIds?: string
): Promise<{ inserted_count: number; fetched_count: number }> => {
  const body: Record<string, any> = { start_date: startDate, end_date: endDate };
  if (userIds) body.user_ids = userIds.split(',');
  const { data } = await api.post<APIResponse<{ inserted_count: number; fetched_count: number }>>('/attendance/sync', body);
  if (!data.success) throw new Error(data.error || 'Unknown error');
  return data.data!;
};

export interface EmployeeInfo {
  record_id: string;
  user_id: string;
  name: string;
  employee_no: string;
  employee_type: string;
  email: string;
  mobile: string;
  gender: string;
  country: string;
  status: string;
  join_time: number;
}

export interface DepartmentInfo {
  department_id: string;
  name: string;
  chat_id: string;
  status: string;
}

export const fetchEmployees = async (): Promise<EmployeeInfo[]> => {
  const { data } = await api.get<APIResponse<EmployeeInfo[]>>('/employees');
  if (!data.success) throw new Error(data.error || 'Unknown error');
  return data.data || [];
};

export const fetchDepartments = async (): Promise<DepartmentInfo[]> => {
  const { data } = await api.get<APIResponse<DepartmentInfo[]>>('/departments');
  if (!data.success) throw new Error(data.error || 'Unknown error');
  return data.data || [];
};

export const updateEmployeeStatus = async (recordId: string, status: string): Promise<void> => {
  const { data } = await api.put<APIResponse<void>>('/employees/status', { record_id: recordId, status });
  if (!data.success) throw new Error(data.error || 'Unknown error');
};


