import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { GameProfile } from '../types/reward';

interface GameProfilesViewProps {
  profiles: GameProfile[];
  onSaveProfile: (profile: GameProfile) => void;
  onToggleProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
}

export const GameProfilesView: React.FC<GameProfilesViewProps> = ({
  profiles,
  onSaveProfile,
  onToggleProfile,
  onDeleteProfile,
}) => {
  const [name, setName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [adNetworkHint, setAdNetworkHint] = useState('AdMob / Unity Ads');
  const [expectedAdSeconds, setExpectedAdSeconds] = useState(30);
  const [rewardKeywordsInput, setRewardKeywordsInput] = useState(
    'reward granted, đã nhận thưởng, claim'
  );
  const [closeKeywordsInput, setCloseKeywordsInput] = useState(
    '×, close, đóng, skip'
  );
  const [countdownKeywordsInput, setCountdownKeywordsInput] = useState(
    'reward in, còn lại, giây'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parseCsv = (input: string) =>
    input
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !packageName.trim()) {
      setErrorMsg('Vui lòng nhập Tên Game và Package Name (ví dụ com.studio.game).');
      return;
    }

    const newProfile: GameProfile = {
      id: `game-${Date.now()}`,
      name: name.trim(),
      packageName: packageName.trim(),
      adNetworkHint: adNetworkHint.trim() || 'AdMob / AppLovin',
      expectedAdSeconds: Math.max(5, Math.min(90, Number(expectedAdSeconds) || 30)),
      rewardKeywords: parseCsv(rewardKeywordsInput),
      closeKeywords: parseCsv(closeKeywordsInput),
      countdownKeywords: parseCsv(countdownKeywordsInput),
      enabled: true,
    };

    onSaveProfile(newProfile);
    setName('');
    setPackageName('');
    setErrorMsg(null);
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Cấu hình nhiều Game (MVP 0.4)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Quản lý từ khóa OCR riêng cho từng game. Toàn bộ hồ sơ đang bật sẽ tự
          động sinh vào tệp <code className="font-mono text-xs">GameProfiles.kt</code>{' '}
          khi tải Project ZIP.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Existing Profiles */}
        <div className="xl:col-span-7 space-y-3">
          {profiles.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <p className="text-sm font-medium text-slate-900">
                Chưa có cấu hình game nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Thêm cấu hình ở biểu mẫu bên phải để bắt đầu phân loại OCR theo game.
              </p>
            </div>
          ) : (
            profiles.map((profile) => (
              <div
                key={profile.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 truncate">
                      {profile.name}
                    </h2>
                    <div className="mt-0.5 text-xs font-mono text-slate-500 truncate">
                      {profile.packageName} · {profile.adNetworkHint} ·{' '}
                      <span className="tabular-nums">
                        {profile.expectedAdSeconds}s
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleProfile(profile.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                        profile.enabled
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {profile.enabled ? 'Đang bật' : 'Đã tắt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(profile.id)}
                      aria-label={`Xóa ${profile.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500 mb-1">Từ khóa thưởng</div>
                    <div className="font-mono text-slate-800 break-words">
                      {profile.rewardKeywords.join(', ') || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1">Từ khóa nút đóng</div>
                    <div className="font-mono text-slate-800 break-words">
                      {profile.closeKeywords.join(', ') || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1">Từ khóa đếm ngược</div>
                    <div className="font-mono text-slate-800 break-words">
                      {profile.countdownKeywords.join(', ') || '—'}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Profile Form */}
        <form
          onSubmit={handleCreate}
          className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Thêm cấu hình Game mới
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Cấu hình phân cách từ khóa bằng dấu phẩy.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="game-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Tên Game
              </label>
              <input
                id="game-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Survivor.io"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="package-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Android Package Name
              </label>
              <input
                id="package-name"
                type="text"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder="com.dxx.firenow"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ad-network"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Mạng quảng cáo
                </label>
                <input
                  id="ad-network"
                  type="text"
                  value={adNetworkHint}
                  onChange={(e) => setAdNetworkHint(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="expected-sec"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Thời lượng chuẩn (s)
                </label>
                <input
                  id="expected-sec"
                  type="number"
                  min={5}
                  max={90}
                  value={expectedAdSeconds}
                  onChange={(e) => setExpectedAdSeconds(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reward-kws"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Từ khóa nhận thưởng
              </label>
              <input
                id="reward-kws"
                type="text"
                value={rewardKeywordsInput}
                onChange={(e) => setRewardKeywordsInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="close-kws"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Từ khóa nút đóng
              </label>
              <input
                id="close-kws"
                type="text"
                value={closeKeywordsInput}
                onChange={(e) => setCloseKeywordsInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="countdown-kws"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Từ khóa đếm ngược
              </label>
              <input
                id="countdown-kws"
                type="text"
                value={countdownKeywordsInput}
                onChange={(e) => setCountdownKeywordsInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-red-600">{errorMsg}</p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Lưu cấu hình Game</span>
          </button>
        </form>
      </div>
    </div>
  );
};
