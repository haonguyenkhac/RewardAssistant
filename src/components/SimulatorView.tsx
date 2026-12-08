import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  StepForward,
  XCircle,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/defaultData';
import { analyzeOcrFrame, getAdStateLabel } from '../engine/adStateDetector';
import {
  AdState,
  ConfirmationStatus,
  GameProfile,
  SessionRecord,
  TargetAndroidVersion,
} from '../types/reward';

interface SimulatorViewProps {
  profiles: GameProfile[];
  targetOs: TargetAndroidVersion;
  onLogSession: (record: SessionRecord) => void;
}

const STATE_SEQUENCE: AdState[] = [
  'GAME_ACTIVE',
  'AD_COUNTDOWN',
  'AD_END_CARD',
  'CLOSE_READY',
  'REWARD_CONFIRMED',
];

function getStateTextColor(state: AdState): string {
  switch (state) {
    case 'CLOSE_READY':
    case 'REWARD_CONFIRMED':
      return 'text-emerald-700';
    case 'AD_COUNTDOWN':
    case 'AD_END_CARD':
      return 'text-amber-700';
    case 'AD_PLAYING':
      return 'text-slate-900';
    case 'GAME_ACTIVE':
    case 'IDLE':
    default:
      return 'text-slate-600';
  }
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  profiles,
  targetOs,
  onLogSession,
}) => {
  const osBadgeLabel =
    targetOs === 'android-13' ? 'Android 13 (API 33)' : 'Android 14–15';
  const enabledProfiles = useMemo(
    () => profiles.filter((p) => p.enabled),
    [profiles]
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    enabledProfiles[0]?.id ?? profiles[0]?.id ?? ''
  );

  const activeProfile = useMemo(
    () =>
      profiles.find((p) => p.id === selectedProfileId) ??
      enabledProfiles[0] ??
      profiles[0] ??
      null,
    [profiles, enabledProfiles, selectedProfileId]
  );

  const [isMonitoring, setIsMonitoring] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [presetIndex, setPresetIndex] = useState(0);
  const [ocrText, setOcrText] = useState(SCENARIO_PRESETS[0].ocrText);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastLoggedBanner, setLastLoggedBanner] = useState<string | null>(null);

  const currentPreset = SCENARIO_PRESETS[presetIndex] ?? SCENARIO_PRESETS[0];

  const analysis = useMemo(
    () => analyzeOcrFrame(ocrText, activeProfile),
    [ocrText, activeProfile]
  );

  // Elapsed timer when monitoring and inside an ad or end-card state
  useEffect(() => {
    if (!isMonitoring) return;
    const isAdPhase =
      analysis.state === 'AD_PLAYING' ||
      analysis.state === 'AD_COUNTDOWN' ||
      analysis.state === 'AD_END_CARD' ||
      analysis.state === 'CLOSE_READY';
    if (!isAdPhase) return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isMonitoring, analysis.state]);

  // Auto-step scenario playback
  useEffect(() => {
    if (!autoRunning || !isMonitoring) return;
    const timer = window.setTimeout(() => {
      if (presetIndex < SCENARIO_PRESETS.length - 1) {
        const nextIdx = presetIndex + 1;
        setPresetIndex(nextIdx);
        setOcrText(SCENARIO_PRESETS[nextIdx].ocrText);
        setElapsedSeconds(SCENARIO_PRESETS[nextIdx].elapsedHintSeconds);
      } else {
        setAutoRunning(false);
      }
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [autoRunning, isMonitoring, presetIndex]);

  const handleRequestCapture = () => {
    setShowPermissionModal(true);
  };

  const handleApproveProjection = () => {
    setShowPermissionModal(false);
    setIsMonitoring(true);
    setPresetIndex(0);
    setOcrText(SCENARIO_PRESETS[0].ocrText);
    setElapsedSeconds(0);
    setLastLoggedBanner(null);
  };

  const handleStopMonitoring = () => {
    setIsMonitoring(false);
    setAutoRunning(false);
    setShowPermissionModal(false);
  };

  const handleSelectPreset = (idx: number) => {
    const preset = SCENARIO_PRESETS[idx];
    if (!preset) return;
    setPresetIndex(idx);
    setOcrText(preset.ocrText);
    setElapsedSeconds(preset.elapsedHintSeconds);
  };

  const handleManualConfirm = (status: ConfirmationStatus) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
      now.getSeconds()
    )}`;

    const record: SessionRecord = {
      id: `sess-${Date.now()}`,
      timestamp,
      gameId: activeProfile?.id ?? 'unknown',
      gameName: activeProfile?.name ?? 'Generic Game',
      packageName: activeProfile?.packageName ?? 'com.example.game',
      durationSeconds: elapsedSeconds,
      finalState: analysis.state,
      confirmationStatus: status,
      ocrSnapshot:
        analysis.rawLines.slice(0, 3).join(' • ').slice(0, 120) || 'Thủ công',
      notes:
        status === 'CONFIRMED'
          ? 'Người dùng xác nhận đã nhận thưởng sau phiên mô phỏng.'
          : status === 'SKIPPED'
            ? 'Người dùng bỏ qua / đóng trước khi hoàn tất.'
            : 'Quảng cáo kết thúc nhưng chưa ghi nhận phần thưởng.',
    };

    onLogSession(record);
    setLastLoggedBanner(
      `Đã lưu vào lịch sử (${record.gameName} · ${record.durationSeconds}s)`
    );
    setAutoRunning(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Mô phỏng MediaProjection &amp; AdStateDetector
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kiểm thử bộ phân loại trạng thái OCR và luồng thông báo {osBadgeLabel}{' '}
            trước khi build APK lên thiết bị Xiaomi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isMonitoring ? (
            <button
              type="button"
              onClick={handleRequestCapture}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" />
              <span>Bắt đầu theo dõi</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAutoRunning((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <StepForward className="w-4 h-4 text-emerald-700" />
                <span>{autoRunning ? 'Tạm dừng kịch bản' : 'Chạy tuần tự'}</span>
              </button>
              <button
                type="button"
                onClick={handleStopMonitoring}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4" />
                <span>Dừng service</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Xiaomi Android 15 Phone Mockup & Foreground Notification */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Thiết bị mô phỏng · Xiaomi {osBadgeLabel}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeProfile
                  ? `${activeProfile.name} · ${activeProfile.packageName}`
                  : 'Chưa chọn game'}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {isMonitoring ? 'Service: Đang chạy' : 'Service: Đã dừng'}
            </span>
          </div>

          {/* Phone Chassis */}
          <div className="relative mx-auto max-w-[340px] rounded-[28px] border-[6px] border-slate-900 bg-slate-950 text-white overflow-hidden">
            {/* Status bar */}
            <div className="flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[11px] font-mono tabular-nums text-slate-300 bg-slate-950">
              <span>01:42</span>
              <span>5G · 84%</span>
            </div>

            {/* Ongoing Foreground Notification Preview */}
            <div className="mx-3 mt-1 mb-3 rounded-xl bg-slate-900 border border-slate-800 p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5 font-medium text-emerald-400">
                  <Bell className="w-3.5 h-3.5" />
                  <span>Reward Assistant</span>
                </span>
                <span className="font-mono tabular-nums">
                  {isMonitoring ? 'Đang hoạt động' : 'Chờ kích hoạt'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-100 leading-relaxed">
                {isMonitoring
                  ? analysis.notificationText
                  : 'Mở ứng dụng và cấp quyền MediaProjection để bắt đầu đọc OCR.'}
              </p>
            </div>

            {/* Screen Canvas */}
            <div className="relative min-h-[300px] mx-3 mb-4 rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-400">
                  {currentPreset.stageLabel}
                </span>
                {analysis.closeCueDetected && (
                  <button
                    type="button"
                    onClick={() => handleSelectPreset(4)}
                    title="Mô phỏng người dùng tự bấm đóng"
                    className="w-7 h-7 rounded-md bg-slate-800 border border-slate-600 text-white text-sm font-bold flex items-center justify-center hover:bg-slate-700"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="my-6 text-center space-y-2">
                {analysis.remainingSeconds !== null && (
                  <div className="text-3xl font-mono font-bold tabular-nums text-amber-400">
                    {analysis.remainingSeconds}s
                  </div>
                )}
                <div className="text-base font-semibold text-white">
                  {currentPreset.screenHeadline}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {currentPreset.screenSubline}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>OCR: {analysis.rawLines.length} dòng</span>
                <span className="tabular-nums">
                  Phiên: {elapsedSeconds}s
                </span>
              </div>

              {/* Android 15 MediaProjection Dialog Overlay */}
              {showPermissionModal && (
                <div className="absolute inset-0 bg-slate-950/90 p-4 flex items-center justify-center">
                  <div className="w-full rounded-xl bg-white text-slate-900 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Chia sẻ toàn màn hình với Reward Assistant?
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {targetOs === 'android-13'
                        ? 'Android 13 yêu cầu xác nhận hộp thoại hệ thống để cấp MediaProjection và quyền POST_NOTIFICATIONS cho dịch vụ nền.'
                        : 'Android 14–15 yêu cầu xác nhận trực tiếp mỗi phiên trước khi khởi động foreground service '}
                      <code className="font-mono">mediaProjection</code>.
                    </p>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowPermissionModal(false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleApproveProjection}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                      >
                        Bắt đầu ngay
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preset Stepper */}
          <div className="mt-4 pt-4 border-t border-slate-200">
            <div className="text-xs font-medium text-slate-600 mb-2">
              Chọn khung hình mẫu theo tiến trình quảng cáo
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SCENARIO_PRESETS.map((preset, idx) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(idx)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    presetIndex === idx
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: OCR Input, State Classifier Inspector & Manual Confirmation */}
        <div className="xl:col-span-7 space-y-5">
          {/* Profile Selector & State Readout */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="sim-game-profile"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Cấu hình Game đang áp dụng
                </label>
                <select
                  id="sim-game-profile"
                  value={activeProfile?.id ?? ''}
                  onChange={(e) => setSelectedProfileId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.expectedAdSeconds}s)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <div className="text-xs font-medium text-slate-600 mb-1">
                  Trạng thái AdStateDetector
                </div>
                <div className="flex items-baseline justify-between border border-slate-200 rounded-lg px-3 py-2 bg-slate-50">
                  <span
                    className={`text-sm font-semibold ${getStateTextColor(
                      analysis.state
                    )}`}
                  >
                    {getAdStateLabel(analysis.state)}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {analysis.state}
                  </span>
                </div>
              </div>
            </div>

            {/* State Pipeline Progression */}
            <div>
              <div className="text-xs font-medium text-slate-600 mb-2">
                Chuỗi trạng thái MVP 0.2
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {STATE_SEQUENCE.map((st) => {
                  const isCurrent = analysis.state === st;
                  return (
                    <div
                      key={st}
                      className={`px-2.5 py-2 rounded-lg border text-xs ${
                        isCurrent
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      <div className="truncate">{getAdStateLabel(st)}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Editable OCR Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="ocr-raw-input"
                  className="text-xs font-medium text-slate-600"
                >
                  Văn bản OCR đầu vào (ML Kit TextRecognition)
                </label>
                <button
                  type="button"
                  onClick={() => handleSelectPreset(presetIndex)}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mẫu</span>
                </button>
              </div>
              <textarea
                id="ocr-raw-input"
                rows={5}
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-mono text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                placeholder="Nhập hoặc dán kết quả OCR từ màn hình Android để kiểm tra luật phân loại..."
              />
            </div>

            {/* Detection Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 text-sm">
              <div>
                <div className="text-xs text-slate-500">Thời gian đếm ngược</div>
                <div className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                  {analysis.remainingSeconds !== null
                    ? `${analysis.remainingSeconds} giây`
                    : 'Không có'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Nút đóng (Close Cue)</div>
                <div className="mt-0.5 font-medium text-slate-900">
                  {analysis.closeCueDetected ? 'Đã phát hiện' : 'Chưa thấy'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Tín hiệu thưởng</div>
                <div className="mt-0.5 font-medium text-slate-900">
                  {analysis.rewardCueDetected ? 'Có từ khóa thưởng' : 'Chưa thấy'}
                </div>
              </div>
            </div>

            {analysis.matchedRules.length > 0 && (
              <div className="pt-3 border-t border-slate-200">
                <div className="text-xs text-slate-500 mb-1">
                  Luật khớp trong AdStateDetector
                </div>
                <div className="text-xs font-mono text-slate-700">
                  {analysis.matchedRules.join(' · ')}
                </div>
              </div>
            )}
          </div>

          {/* Manual Confirmation Panel (MVP 0.3) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Xác nhận nhận thưởng thủ công (SessionManager)
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Ứng dụng không tự suy đoán đã nhận thưởng chỉ dựa trên thời
                  gian trôi qua. Hãy xác nhận sau khi bạn tự đóng quảng cáo và
                  kiểm tra trong game.
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-500">Thời lượng phiên</div>
                <div className="font-mono text-base font-semibold tabular-nums text-slate-900">
                  {elapsedSeconds}s
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleManualConfirm('CONFIRMED')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận đã nhận thưởng</span>
              </button>
              <button
                type="button"
                onClick={() => handleManualConfirm('NO_REWARD')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Không nhận được thưởng</span>
              </button>
              <button
                type="button"
                onClick={() => handleManualConfirm('SKIPPED')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <XCircle className="w-4 h-4 text-slate-400" />
                <span>Thoát sớm / Bỏ qua</span>
              </button>
            </div>

            {lastLoggedBanner && (
              <p className="text-xs font-medium text-emerald-700">
                {lastLoggedBanner}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
