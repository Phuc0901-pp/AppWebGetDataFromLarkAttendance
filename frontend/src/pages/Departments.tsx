import React, { useState, useEffect } from 'react';
import { Building2, Search, RefreshCw, CheckCircle, XCircle, Users } from 'lucide-react';
import { fetchDepartments, type DepartmentInfo } from '../services/api';

const statusBadge = (status: string) => {
  const isNormal = status?.toLowerCase() === 'normal';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      padding: '2px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 600,
      background: isNormal ? '#dcfce7' : '#f3f4f6',
      color: isNormal ? '#16a34a' : '#6b7280',
    }}>
      {isNormal ? <CheckCircle size={11} /> : <XCircle size={11} />}
      {status || 'unknown'}
    </span>
  );
};

const Departments: React.FC = () => {
  const [departments, setDepartments] = useState<DepartmentInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDepartments();
      setDepartments(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = departments.filter(dept =>
    !search ||
    dept.name.toLowerCase().includes(search.toLowerCase()) ||
    dept.department_id.toLowerCase().includes(search.toLowerCase())
  );

  const totalNormal = departments.filter(d => d.status?.toLowerCase() === 'normal').length;

  return (
    <main className="main">
      {/* Page Title */}
      <div className="page-title-section">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Building2 size={26} color="var(--color-primary)" />
          Quản lý Phòng Ban
        </h1>
        <p className="page-subtitle">Quản lý danh sách phòng ban từ Bảng Department_Info</p>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ background: '#EBF0FF', borderRadius: '10px', padding: '12px' }}><Building2 size={22} color="#3370FF" /></div>
          <div><div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{departments.length}</div><div style={{ fontSize: '13px', color: '#6b7280' }}>Tổng phòng ban</div></div>
        </div>
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ background: '#EDFAF1', borderRadius: '10px', padding: '12px' }}><CheckCircle size={22} color="#13a538" /></div>
          <div><div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{totalNormal}</div><div style={{ fontSize: '13px', color: '#6b7280' }}>Đang hoạt động</div></div>
        </div>
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ background: '#F0EEFF', borderRadius: '10px', padding: '12px' }}><Users size={22} color="#7B5CF0" /></div>
          <div><div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{filtered.length}</div><div style={{ fontSize: '13px', color: '#6b7280' }}>Kết quả hiển thị</div></div>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '16px 20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
          <Search size={15} style={{ position: 'absolute', top: '50%', left: '10px', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            type="text"
            placeholder="Tìm theo tên hoặc mã phòng ban..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '32px', paddingRight: '12px', paddingTop: '8px', paddingBottom: '8px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#374151' }}
          />
        </div>
        <button
          onClick={load}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', background: '#3370FF', color: '#fff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: 500, opacity: loading ? 0.7 : 1 }}
        >
          <RefreshCw size={14} />
          {loading ? 'Đang tải...' : 'Tải lại'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', padding: '12px 16px', color: '#DC2626', marginBottom: '16px' }}>
          ⚠️ {error}
        </div>
      )}

      {/* Cards grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#9ca3af' }}>
          <Building2 size={36} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} /><br />Đang tải dữ liệu phòng ban...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#9ca3af' }}>
          <Building2 size={40} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} /><br />Không tìm thấy phòng ban phù hợp
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filtered.map(dept => (
            <div key={dept.department_id} style={{
              background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb',
              padding: '20px 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
              transition: 'box-shadow 0.2s, transform 0.2s',
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.10)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)'; (e.currentTarget as HTMLElement).style.transform = ''; }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ background: '#EBF0FF', borderRadius: '10px', padding: '10px', flexShrink: 0 }}>
                  <Building2 size={20} color="#3370FF" />
                </div>
                {statusBadge(dept.status)}
              </div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#111827', margin: '0 0 8px', lineHeight: 1.3 }}>{dept.name}</h3>
              <div style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span>🆔 Mã PB: <strong style={{ color: '#6b7280' }}>{dept.department_id || '—'}</strong></span>
                {dept.chat_id && <span style={{ fontFamily: 'monospace', fontSize: '11px', wordBreak: 'break-all', color: '#d1d5db' }}>Chat: {dept.chat_id}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: '16px', fontSize: '13px', color: '#9ca3af', textAlign: 'right' }}>
        Hiển thị <strong>{filtered.length}</strong> / <strong>{departments.length}</strong> phòng ban
      </div>
    </main>
  );
};

export default Departments;
