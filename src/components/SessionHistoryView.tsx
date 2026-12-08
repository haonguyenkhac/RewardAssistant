import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { getAdStateLabel } from '../engine/adStateDetector';
import { ConfirmationStatus, SessionRecord } from '../types/reward';

interface SessionHistoryViewProps {
  records: SessionRecord[];
  onClearHistory: () => void;
  onGoToSimulator: () => void;
}

type StatusFilter = 'ALL' | ConfirmationStatus;

function getConfirmationLabel(status: ConfirmationStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'CONFIRMED':
      return { label: 'Đã nhận thưởng', className: 'text-emerald-700' };
    case 'NO_REWARD':
      return { label: 'Chưa nhận được', className: 'text-amber-700' };
    case 'SKIPPED':
      return { label: 'Bỏ qua / Thoát sớm', className: 'text-slate-600' };
  }
}

export const SessionHistoryView: React.FC<SessionHistoryViewProps> = ({
  records,
  onClearHistory,
  onGoToSimulator,
}) => {
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [query, setQuery] = useState('');

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((rec) => {
      if (filter !== 'ALL' && rec.confirmationStatus !== filter) return false;
      if (!q) return true;
      return (
        rec.gameName.toLowerCase().includes(q) ||
        rec.packageName.toLowerCase().includes(q) ||
        rec.ocrSnapshot.toLowerCase().includes(q)
      );
    });
  }, [records, filter, query]);

  const metrics = useMemo(() => {
    const total = records.length;
    const confirmed = records.filter(
      (r) => r.confirmationStatus === 'CONFIRMED'
    ).length;
    const rate = total > 0 ? Math.round((confirmed / total) * 100) : 0;
    const avgDuration =
      total > 0
        ? Math.round(
            records.reduce((acc, r) => acc + r.durationSeconds, 0) / total
          )
        : 0;
    return { total, confirmed, rate, avgDuration };
  }, [records]);

  const handleExportCsv = () => {
    const header = [
      'Timestamp',
      'Game',
      'Package',
      'DurationSeconds',
      'FinalState',
      'Confirmation',
      'OcrSnapshot',
      'Notes',
    ].join(',');

    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = filteredRecords.map((r) =>
      [
        escapeCsv(r.timestamp),
        escapeCsv(r.gameName),
        escapeCsv(r.packageName),
        r.durationSeconds,
        escapeCsv(r.finalState),
        escapeCsv(r.confirmationStatus),
        escapeCsv(r.ocrSnapshot),
        escapeCsv(r.notes),
      ].join(',')
    );

    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reward-assistant-sessions.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lịch sử phiên &amp; Xác nhận nhận thưởng (MVP 0.3)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Nhật ký các phiên xem quảng cáo do người dùng chủ động mở và xác
            nhận kết quả thủ công.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa nhật ký</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500">Tổng số phiên</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.total}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Đã nhận thưởng</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {metrics.confirmed}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Tỷ lệ xác nhận</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.rate}%
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Thời lượng TB</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.avgDuration}s
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          {(
            [
              { id: 'ALL', label: 'Tất cả' },
              { id: 'CONFIRMED', label: 'Đã nhận' },
              { id: 'NO_REWARD', label: 'Chưa nhận' },
              { id: 'SKIPPED', label: 'Bỏ qua' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo game hoặc nội dung OCR..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* High-Density Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              Không có bản ghi phiên nào phù hợp
            </p>
            <p className="text-xs text-slate-500">
              Chạy một phiên trong trình mô phỏng và bấm Xác nhận thủ công để
              ghi lại nhật ký mới.
            </p>
            <button
              type="button"
              onClick={onGoToSimulator}
              className="inline-flex items-center px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
            >
              Mở trình mô phỏng
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Game</th>
                  <th className="py-3 px-4 text-right">Thời lượng</th>
                  <th className="py-3 px-4">Trạng thái cuối</th>
                  <th className="py-3 px-4">Xác nhận</th>
                  <th className="py-3 px-4">Ảnh chụp OCR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((rec) => {
                  const statusMeta = getConfirmationLabel(
                    rec.confirmationStatus
                  );
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {rec.timestamp}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {rec.gameName}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          {rec.packageName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-900 whitespace-nowrap">
                        {rec.durationSeconds}s
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {getAdStateLabel(rec.finalState)}
                      </td>
                      <td
                        className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600 max-w-xs truncate">
                        {rec.ocrSnapshot}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
