import React, { useState, useCallback } from 'react';
import { CalendarDays, Download, RefreshCw, CloudUpload } from 'lucide-react';
import type { AttendanceGroup } from '../services/api';

interface FilterBarProps {
  groups: AttendanceGroup[];
  onSearch: (startDate: string, endDate: string) => void;
  onSync: (startDate: string, endDate: string) => void;
  loading: boolean;
  syncing: boolean;
}

const FilterBar: React.FC<FilterBarProps> = ({ onSearch, onSync, loading, syncing }) => {
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    onSearch(startDate.replace(/-/g, ''), endDate.replace(/-/g, ''));
  }, [startDate, endDate, onSearch]);

  return (
    <div className="filter-card">
      <div className="filter-card__title">
        <CalendarDays size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
        Lọc dữ liệu chấm công
      </div>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-end', flexWrap: 'wrap', flex: 1 }}>
        <div className="form-group">
          <label className="form-label" htmlFor="start-date">Từ ngày</label>
          <input
            id="start-date"
            type="date"
            className="form-input"
            value={startDate}
            max={endDate}
            onChange={e => setStartDate(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="end-date">Đến ngày</label>
          <input
            id="end-date"
            type="date"
            className="form-input"
            value={endDate}
            min={startDate}
            max={today}
            onChange={e => setEndDate(e.target.value)}
          />
        </div>
        
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={loading || syncing}
            style={{ height: 36 }}
          >
            {loading ? (
              <><RefreshCw size={14} className="btn-loading-icon" /> Đang tải...</>
            ) : (
              <><Download size={14} /> Xem trên Web</>
            )}
          </button>
          
          <button
            type="button"
            className="btn btn--secondary"
            disabled={loading || syncing}
            style={{ height: 36, backgroundColor: 'var(--color-primary)', color: 'white', borderColor: 'var(--color-primary)' }}
            onClick={() => onSync(startDate.replace(/-/g, ''), endDate.replace(/-/g, ''))}
          >
            {syncing ? (
              <><RefreshCw size={14} className="btn-loading-icon" /> Đang đẩy lên Base...</>
            ) : (
              <><CloudUpload size={14} /> Đồng bộ Base</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FilterBar;
