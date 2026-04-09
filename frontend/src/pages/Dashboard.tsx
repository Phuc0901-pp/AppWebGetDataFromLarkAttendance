import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, CheckCircle2, XCircle, Clock, Moon,
  LayoutDashboard, AlertCircle, Info, CheckCircle
} from 'lucide-react';
import StatsCard from '../components/StatsCard';
import FilterBar from '../components/FilterBar';
import AttendanceTable from '../components/AttendanceTable';
import { fetchGroups, fetchRecords, syncRecords } from '../services/api';
import type { AttendanceRecord, AttendanceGroup } from '../services/api';

interface Toast { id: number; type: 'success' | 'error' | 'info'; msg: string; }

let _toastId = 0;

const toastIcon = (type: Toast['type']) => {
  if (type === 'success') return <CheckCircle size={16} />;
  if (type === 'error') return <AlertCircle size={16} />;
  return <Info size={16} />;
};

const Dashboard: React.FC = () => {
  const [groups, setGroups] = useState<AttendanceGroup[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((type: Toast['type'], msg: string) => {
    const id = ++_toastId;
    setToasts(t => [...t, { id, type, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  useEffect(() => {
    fetchGroups()
      .then(setGroups)
      .catch(() => {});
  }, []);

  const handleSearch = useCallback(async (startDate: string, endDate: string) => {
    setLoading(true);
    setRecords([]);
    try {
      showToast('info', `Đang tải dữ liệu từ ${startDate} đến ${endDate}...`);
      const data = await fetchRecords(startDate, endDate);
      setRecords(data);
      showToast('success', `Đã tải ${data.length} bản ghi chấm công`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast('error', `Lỗi: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const handleSync = useCallback(async (startDate: string, endDate: string) => {
    setSyncing(true);
    try {
      showToast('info', `Đang đồng bộ từ ${startDate} đến ${endDate} lên Base...`);
      const res = await syncRecords(startDate, endDate);
      showToast('success', `Đã đồng bộ ${res.inserted_count} / ${res.fetched_count} bản ghi thành công!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast('error', `Lỗi đồng bộ: ${msg}`);
    } finally {
      setSyncing(false);
    }
  }, [showToast]);

  const totalPresent  = records.filter(r => ['Bình thường','Đi muộn','Về sớm'].includes(r.status)).length;
  const totalAbsent   = records.filter(r => r.status === 'Vắng mặt').length;
  const totalLate     = records.filter(r => r.status === 'Đi muộn').length;
  const totalOvertime = records.filter(r => r.overtime > 0).length;

  return (
    <>
      <main className="main">
        <div className="page-title-section">
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <LayoutDashboard size={26} color="var(--color-primary)" />
            Dashboard Chấm Công
          </h1>
          <p className="page-subtitle">Lấy và phân tích dữ liệu chấm công từ Lark theo thời gian thực</p>
        </div>

        <div className="stats-grid">
          <StatsCard
            Icon={Users}
            label="Tổng bản ghi"
            value={records.length}
            sub={groups.length > 0 ? `${groups.length} nhóm chấm công` : 'Chưa lấy dữ liệu'}
            iconBg="#EBF0FF" iconColor="#3370FF"
          />
          <StatsCard
            Icon={CheckCircle2}
            label="Đi làm"
            value={totalPresent}
            sub="Có mặt đầy đủ hoặc muộn"
            iconBg="#EDFAF1" iconColor="#13a538"
          />
          <StatsCard
            Icon={XCircle}
            label="Vắng mặt"
            value={totalAbsent}
            sub="Không có mặt"
            iconBg="#FDF0EF" iconColor="#d83931"
          />
          <StatsCard
            Icon={Clock}
            label="Đi muộn"
            value={totalLate}
            sub="Check-in trễ so với ca"
            iconBg="#FDF7E3" iconColor="#e8a118"
          />
          <StatsCard
            Icon={Moon}
            label="Tăng ca"
            value={totalOvertime}
            sub="Có thêm giờ làm"
            iconBg="#F0EEFF" iconColor="#7B5CF0"
          />
        </div>

        <FilterBar 
          groups={groups} 
          onSearch={handleSearch} 
          onSync={handleSync}
          loading={loading} 
          syncing={syncing}
        />

        <AttendanceTable records={records} loading={loading} />
      </main>

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast--${t.type}`}>
            {toastIcon(t.type)}
            {t.msg}
          </div>
        ))}
      </div>
    </>
  );
};

export default Dashboard;
