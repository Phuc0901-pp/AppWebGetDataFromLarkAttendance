import React, { useMemo, useState } from 'react';
import { Search, ClipboardList, Inbox, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';
import type { AttendanceRecord } from '../services/api';

interface AttendanceTableProps {
  records: AttendanceRecord[];
  loading: boolean;
}

const PAGE_SIZE = 15;

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    'Bình thường': 'badge--success',
    'Đi muộn': 'badge--warning',
    'Về sớm': 'badge--warning',
    'Vắng mặt': 'badge--danger',
    'Thiếu chấm': 'badge--danger',
    'Chưa chấm': 'badge--neutral',
    'Hệ thống': 'badge--info',
  };
  const cls = map[status] || 'badge--neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
};

const formatDuration = (minutes: number) => {
  if (!minutes) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? m + 'm' : ''}` : `${m}m`;
};

const AttendanceTable: React.FC<AttendanceTableProps> = ({ records, loading }) => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof AttendanceRecord, direction: 'asc' | 'desc' } | null>(null);

  const filtered = useMemo(() =>
    records.filter(r =>
      r.employee_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.group_name?.toLowerCase().includes(search.toLowerCase())
    ), [records, search]);

  const sortedAndFiltered = useMemo(() => {
    let sortableItems = [...filtered];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aVal = a[sortConfig.key] || '';
        let bVal = b[sortConfig.key] || '';
        
        // Handle number sorting for duration/overtime
        if (sortConfig.key === 'work_duration' || sortConfig.key === 'overtime') {
          aVal = Number(aVal) || 0;
          bVal = Number(bVal) || 0;
        }

        if (aVal < bVal) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filtered, sortConfig]);

  const totalPages = Math.ceil(sortedAndFiltered.length / PAGE_SIZE);
  const paged = sortedAndFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleSort = (key: keyof AttendanceRecord) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setPage(1);
  };

  const renderSortIcon = (key: keyof AttendanceRecord) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <ArrowUpDown size={14} style={{ marginLeft: 4, opacity: 0.3 }} />;
    }
    return sortConfig.direction === 'asc' 
      ? <ChevronUp size={14} style={{ marginLeft: 4, color: 'var(--color-primary)' }} />
      : <ChevronDown size={14} style={{ marginLeft: 4, color: 'var(--color-primary)' }} />;
  };

  const SortableHeader = ({ title, sortKey }: { title: string, sortKey: keyof AttendanceRecord }) => (
    <th 
      onClick={() => handleSort(sortKey)} 
      style={{ cursor: 'pointer', userSelect: 'none', transition: 'background-color 0.2s' }}
      className="sortable-th"
      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg-secondary)'}
      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        {title}
        {renderSortIcon(sortKey)}
      </div>
    </th>
  );

  const skeletonRows = Array.from({ length: 8 });

  return (
    <div className="table-card">
      <div className="table-card__header">
        <div>
          <div className="table-card__title">
            <ClipboardList size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
            Bảng dữ liệu chấm công
          </div>
          {!loading && (
            <div className="table-card__count">
              {filtered.length} bản ghi{search ? ` (lọc từ ${records.length})` : ''}
            </div>
          )}
        </div>
        <div className="search-box" style={{ width: 220 }}>
          <Search size={14} className="search-box__icon" />
          <input
            id="search-records"
            type="text"
            className="form-input"
            placeholder="Tìm nhân viên, nhóm..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <SortableHeader title="Nhân viên" sortKey="employee_name" />
              <SortableHeader title="Nhóm chấm công" sortKey="group_name" />
              <SortableHeader title="Ca làm việc" sortKey="shift_name" />
              <SortableHeader title="Ngày" sortKey="date" />
              <SortableHeader title="Vào" sortKey="check_in_time" />
              <SortableHeader title="Ra" sortKey="check_out_time" />
              <SortableHeader title="Giờ làm" sortKey="work_duration" />
              <SortableHeader title="Tăng ca" sortKey="overtime" />
              <SortableHeader title="Trạng thái" sortKey="status" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              skeletonRows.map((_, i) => (
                <tr key={i} className="skeleton-row">
                  {Array.from({ length: 10 }).map((_, j) => (
                    <td key={j}>
                      <div className="skeleton skeleton-cell" style={{ width: j === 1 ? '120px' : j === 9 ? '80px' : '60px' }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={10}>
                  <div className="empty-state">
                    <Inbox size={48} className="empty-state__icon" style={{ opacity: 0.3, color: 'var(--color-text-tertiary)' }} />
                    <div className="empty-state__title">
                      {records.length === 0 ? 'Chưa có dữ liệu' : 'Không tìm thấy kết quả'}
                    </div>
                    <div className="empty-state__desc">
                      {records.length === 0
                        ? 'Chọn khoảng thời gian và nhấn "Lấy dữ liệu" để bắt đầu'
                        : 'Thử thay đổi từ khóa tìm kiếm'}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((r, i) => (
                <tr key={`${r.user_id}-${r.date}-${i}`}>
                  <td style={{ color: 'var(--color-text-tertiary)' }}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ fontWeight: 600 }}>{r.employee_name || '—'}</td>
                  <td>{r.group_name || '—'}</td>
                  <td>{r.shift_name || '—'}</td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>
                    {r.date ? `${r.date.slice(0,4)}-${r.date.slice(4,6)}-${r.date.slice(6,8)}` : '—'}
                  </td>
                  <td style={{ color: 'var(--color-success)', fontWeight: 500 }}>{r.check_in_time || '—'}</td>
                  <td style={{ color: 'var(--color-danger)', fontWeight: 500 }}>{r.check_out_time || '—'}</td>
                  <td>{formatDuration(r.work_duration)}</td>
                  <td>
                    {r.overtime > 0
                      ? <span style={{ color: 'var(--color-warning)', fontWeight: 600 }}>{formatDuration(r.overtime)}</span>
                      : '—'}
                  </td>
                  <td>{statusBadge(r.status)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && totalPages > 1 && (
        <div className="pagination">
          <span className="pagination__info">
            Trang {page}/{totalPages} · {filtered.length} bản ghi
          </span>
          <div className="pagination__controls">
            <button className="page-btn" onClick={() => setPage(1)} disabled={page === 1} title="Trang đầu">
              <ChevronFirst size={14} />
            </button>
            <button className="page-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1} title="Trang trước">
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const start = Math.max(1, Math.min(page - 2, totalPages - 4));
              const p = start + i;
              return (
                <button
                  key={p}
                  className={`page-btn${page === p ? ' active' : ''}`}
                  onClick={() => setPage(p)}
                >{p}</button>
              );
            })}
            <button className="page-btn" onClick={() => setPage(p => p + 1)} disabled={page === totalPages} title="Trang sau">
              <ChevronRight size={14} />
            </button>
            <button className="page-btn" onClick={() => setPage(totalPages)} disabled={page === totalPages} title="Trang cuối">
              <ChevronLast size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceTable;
