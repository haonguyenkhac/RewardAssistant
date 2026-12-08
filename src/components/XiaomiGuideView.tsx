import React, { useState } from 'react';
import { Check, CheckSquare, Copy, Square } from 'lucide-react';
import { XIAOMI_CHECKLIST_ITEMS } from '../data/defaultData';

interface XiaomiGuideViewProps {
  completedIds: string[];
  onToggleStep: (id: string) => void;
}

export const XiaomiGuideView: React.FC<XiaomiGuideViewProps> = ({
  completedIds,
  onToggleStep,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCommand = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard ignored if unavailable
    }
  };

  const completedCount = XIAOMI_CHECKLIST_ITEMS.filter((item) =>
    completedIds.includes(item.id)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Triển khai Ubuntu → Xiaomi Android 13
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Danh sách kiểm tra bắt buộc khi biên dịch APK trên Ubuntu và chạy
            Foreground Service MediaProjection trên MIUI 14 / HyperOS (API 33).
          </p>
        </div>

        <div className="text-sm font-mono tabular-nums text-slate-700 shrink-0">
          Hoàn thành: {completedCount}/{XIAOMI_CHECKLIST_ITEMS.length} bước
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(['Ubuntu & Gradle', 'Xiaomi Android 13 (MIUI 14 / HyperOS)'] as const).map(
          (phase) => {
            const items = XIAOMI_CHECKLIST_ITEMS.filter(
              (i) => i.phase === phase
            );
            return (
              <div
                key={phase}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                  {phase}
                </h2>

                <div className="space-y-4">
                  {items.map((item) => {
                    const checked = completedIds.includes(item.id);
                    return (
                      <div key={item.id} className="space-y-2">
                        <button
                          type="button"
                          onClick={() => onToggleStep(item.id)}
                          className="w-full text-left flex items-start gap-3 group"
                        >
                          {checked ? (
                            <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-300 group-hover:text-slate-500 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div
                              className={`text-sm font-medium ${
                                checked
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900'
                              }`}
                            >
                              {item.title}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        </button>

                        {item.command && (
                          <div className="ml-8 flex items-center justify-between gap-2 rounded-lg bg-slate-950 text-slate-100 px-3 py-2">
                            <code className="text-xs font-mono overflow-x-auto whitespace-nowrap">
                              {item.command}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyCommand(item.id, item.command!)
                              }
                              aria-label="Sao chép lệnh"
                              className="p-1 text-slate-400 hover:text-white shrink-0"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }
        )}
      </div>

      {/* MVP Roadmap Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Lộ trình phát triển Reward Assistant (0.1 → 0.4)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              ver: 'MVP 0.1',
              name: 'Screen Capture',
              desc: 'MediaProjection foreground service, ML Kit OCR và thông báo liên tục.',
            },
            {
              ver: 'MVP 0.2',
              name: 'Ad Recognition',
              desc: 'AdStateDetector phân loại game, đếm ngược, end-card và nút đóng ×.',
            },
            {
              ver: 'MVP 0.3',
              name: 'Session Management',
              desc: 'SessionManager đo thời lượng phiên, StateFlow và xác nhận thủ công.',
            },
            {
              ver: 'MVP 0.4',
              name: 'Multi-game Support',
              desc: 'GameProfileRegistry quản lý nhiều game và bộ từ khóa nhận diện riêng.',
            },
          ].map((stage) => (
            <div
              key={stage.ver}
              className="p-4 rounded-lg border border-slate-200 bg-slate-50"
            >
              <div className="text-xs font-mono font-semibold text-emerald-700">
                {stage.ver}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {stage.name}
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {stage.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
