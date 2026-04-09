import React, { useState, useEffect } from 'react';
import { Users, Search, RefreshCw, CheckCircle, XCircle, UserCheck } from 'lucide-react';
import { fetchEmployees, updateEmployeeStatus, type EmployeeInfo } from '../services/api';

const Employees: React.FC = () => {
  const [employees, setEmployees] = useState<EmployeeInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEmployees();
      setEmployees(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleStatus = async (emp: EmployeeInfo) => {
    if (!emp.record_id) {
      alert('Không tìm thấy Record ID để cập nhật!');
      return;
    }
    const newStatus = emp.status === 'Active' ? 'Frozen' : 'Active';
    setUpdatingId(emp.record_id);
    try {
      await updateEmployeeStatus(emp.record_id, newStatus);
      // Update local state to reflect change instantly
      setEmployees(prev => prev.map(e => 
        e.record_id === emp.record_id ? { ...e, status: newStatus } : e
      ));
    } catch (err: any) {
      alert('Lỗi khi cập nhật trạng thái: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const statusBadge = (emp: EmployeeInfo) => {
    const isActive = emp.status === 'Active';
    const isUpdating = updatingId === emp.record_id;
    return (
      <button 
        onClick={() => toggleStatus(emp)}
        disabled={isUpdating}
        title="Nhấn để đổi trạng thái"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '4px',
          padding: '4px 12px', borderRadius: '9999px', fontSize: '12px', fontWeight: 600,
          background: isActive ? '#dcfce7' : '#fee2e2',
          color: isActive ? '#16a34a' : '#dc2626',
          border: '1px solid transparent',
          cursor: isUpdating ? 'wait' : 'pointer',
          opacity: isUpdating ? 0.7 : 1,
          transition: 'all 0.2s',
          outline: 'none'
        }}
        onMouseEnter={e => { if(!isUpdating) (e.currentTarget.style.borderColor = isActive ? '#16a34a' : '#dc2626') }}
        onMouseLeave={e => { (e.currentTarget.style.borderColor = 'transparent') }}
      >
        {isUpdating ? <RefreshCw size={11} className="spin" /> : (isActive ? <CheckCircle size={11} /> : <XCircle size={11} />)}
        {emp.status}
      </button>
    );
  };

  const formatDate = (ms: number) => {
    if (!ms) return '—';
    return new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const filtered = employees.filter(emp => {
    const matchSearch = !search ||
      (emp.name && emp.name.toLowerCase().includes(search.toLowerCase())) ||
      (emp.user_id && emp.user_id.toLowerCase().includes(search.toLowerCase())) ||
      (emp.employee_no && emp.employee_no.toLowerCase().includes(search.toLowerCase())) ||
      (emp.email && emp.email.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = filterStatus === 'all' || emp.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const totalActive = employees.filter(e => e.status === 'Active').length;
  const totalFrozen = employees.filter(e => e.status !== 'Active').length;

  return (
    <main className="main">
      {/* Page Title */}
      <div className="page-title-section">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Users size={26} color="var(--color-primary)" />
          Danh sách Nhân Sự
        </h1>
        <p className="page-subtitle">Quản lý thông tin nhân viên từ Bảng Employee_Info</p>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ background: '#EBF0FF', borderRadius: '10px', padding: '12px' }}><Users size={22} color="#3370FF" /></div>
          <div><div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{employees.length}</div><div style={{ fontSize: '13px', color: '#6b7280' }}>Tổng nhân sự</div></div>
        </div>
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ background: '#EDFAF1', borderRadius: '10px', padding: '12px' }}><UserCheck size={22} color="#13a538" /></div>
          <div><div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{totalActive}</div><div style={{ fontSize: '13px', color: '#6b7280' }}>Đang hoạt động</div></div>
        </div>
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ background: '#FEF3F2', borderRadius: '10px', padding: '12px' }}><XCircle size={22} color="#dc2626" /></div>
          <div><div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{totalFrozen}</div><div style={{ fontSize: '13px', color: '#6b7280' }}>Đã ngừng / Frozen</div></div>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '16px 20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
          <Search size={15} style={{ position: 'absolute', top: '50%', left: '10px', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            type="text"
            placeholder="Tìm theo tên, ID, mã NV, email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '32px', paddingRight: '12px', paddingTop: '8px', paddingBottom: '8px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#374151' }}
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', color: '#374151', background: '#fff' }}
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="Active">Active</option>
          <option value="Frozen">Frozen</option>
        </select>
        <button
          onClick={load}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', background: '#3370FF', color: '#fff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: 500, opacity: loading ? 0.7 : 1 }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          {loading ? 'Đang tải...' : 'Tải lại'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', padding: '12px 16px', color: '#DC2626', marginBottom: '16px' }}>
          ⚠️ {error}
        </div>
      )}

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                {['#', 'Mã NV', 'Họ và Tên', 'User ID', 'Loại', 'Email', 'Điện thoại', 'Ngày vào', 'Trạng thái'].map(col => (
                  <th key={col} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '48px', color: '#9ca3af' }}>
                  <RefreshCw size={24} style={{ display: 'inline-block', animation: 'spin 1s linear infinite', marginBottom: '8px' }} /><br />Đang tải dữ liệu...
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '48px', color: '#9ca3af' }}>
                  <Users size={40} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
                  Không tìm thấy nhân sự phù hợp
                </td></tr>
              ) : filtered.map((emp, idx) => (
                <tr key={emp.user_id} style={{ borderBottom: '1px solid #f3f4f6', transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#f9fafb')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}>
                  <td style={{ padding: '12px 16px', color: '#9ca3af', fontSize: '12px' }}>{idx + 1}</td>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '13px', color: '#374151', fontWeight: 600 }}>{emp.employee_no || '—'}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#111827', whiteSpace: 'nowrap' }}>{emp.name || '—'}</td>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '12px', color: '#6b7280' }}>{emp.user_id}</td>
                  <td style={{ padding: '12px 16px', color: '#374151' }}>{emp.employee_type}</td>
                  <td style={{ padding: '12px 16px', color: '#6b7280', fontSize: '13px' }}>{emp.email || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#6b7280', fontSize: '13px', whiteSpace: 'nowrap' }}>{emp.mobile || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#6b7280', fontSize: '13px', whiteSpace: 'nowrap' }}>{formatDate(emp.join_time)}</td>
                  <td style={{ padding: '12px 16px' }}>{statusBadge(emp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '12px 20px', borderTop: '1px solid #f3f4f6', fontSize: '13px', color: '#9ca3af', display: 'flex', justifyContent: 'space-between' }}>
          <span>Hiển thị <strong>{filtered.length}</strong> / <strong>{employees.length}</strong> nhân sự</span>
          {search && <span>Kết quả tìm kiếm: "<strong>{search}</strong>"</span>}
        </div>
      </div>
    </main>
  );
};

export default Employees;
