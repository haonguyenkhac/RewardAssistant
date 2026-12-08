import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Info } from 'lucide-react';
import { generateAndroidProjectFiles } from '../engine/androidProjectGenerator';
import { buildZipBlob } from '../engine/zipBuilder';
import { GameProfile, ProjectTrack, TargetAndroidVersion } from '../types/reward';

interface ProjectExplorerViewProps {
  profiles: GameProfile[];
  targetOs: TargetAndroidVersion;
  onChangeTargetOs: (os: TargetAndroidVersion) => void;
}

export const ProjectExplorerView: React.FC<ProjectExplorerViewProps> = ({
  profiles,
  targetOs,
  onChangeTargetOs,
}) => {
  const [track, setTrack] = useState<ProjectTrack>('suite-0.4');
  const files = useMemo(
    () => generateAndroidProjectFiles(track, profiles, targetOs),
    [track, profiles, targetOs]
  );
  const [selectedPath, setSelectedPath] = useState<string>(
    'app/src/main/java/com/rewardassistant/capture/ScreenCaptureService.kt'
  );
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? files[0],
    [files, selectedPath]
  );

  const handleCopyFile = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadZip = () => {
    const zipEntries = files.map((file) => ({
      path: file.path,
      content: file.content,
    }));
    const blob = buildZipBlob(zipEntries);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      track === 'mvp-0.1'
        ? 'RewardAssistant-MVP-0.1.0.zip'
        : 'RewardAssistant-Suite-0.4.0.zip';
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
            Mã nguồn Android Studio &amp; Xuất ZIP
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kotlin · Jetpack Compose · Gradle Kotlin DSL (compileSdk 36 /
            targetSdk {targetOs === 'android-13' ? '33 · Android 13' : '35 · Android 15'} / JDK 17).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onChangeTargetOs('android-13')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                targetOs === 'android-13'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Android 13 (API 33)
            </button>
            <button
              type="button"
              onClick={() => onChangeTargetOs('android-15')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                targetOs === 'android-15'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Android 14–15
            </button>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setTrack('mvp-0.1')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                track === 'mvp-0.1'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MVP 0.1.0 (Gốc đã sửa lỗi)
            </button>
            <button
              type="button"
              onClick={() => setTrack('suite-0.4')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                track === 'suite-0.4'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Suite 0.4.0 (Đầy đủ)
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Tải Project ZIP</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700 leading-relaxed">
        <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <p>
          Nếu bạn bấm <strong>Push to GitHub</strong> trực tiếp từ AI Studio,
          workflow <code className="font-mono">.github/workflows/build-apk.yml</code>{' '}
          ở thư mục gốc sẽ tự động biên dịch thư mục{' '}
          <code className="font-mono">android/</code>. Sau khi push xong, mở
          tab <strong>Actions → Build Debug APK</strong> trên GitHub và tải{' '}
          <code className="font-mono">RewardAssistant-debug-apk</code> trong mục{' '}
          <strong>Artifacts</strong> để lấy tệp <code className="font-mono">app-debug.apk</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File Tree */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Cấu trúc thư mục RewardAssistant
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {files.length} tệp
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {files.map((file) => {
              const selected = activeFile?.path === file.path;
              const shortName = file.path.split('/').pop() ?? file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-2.5 transition-colors flex items-start gap-2.5 ${
                    selected ? 'bg-emerald-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <FileCode2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      selected ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-mono truncate ${
                        selected
                          ? 'font-semibold text-emerald-900'
                          : 'text-slate-800'
                      }`}
                    >
                      {shortName}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {file.path}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {activeFile && (
            <>
              <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-mono font-semibold text-slate-900 truncate">
                    {activeFile.path}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {activeFile.description}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyFile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  {copiedPath === activeFile.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép tệp</span>
                    </>
                  )}
                </button>
              </div>

              {activeFile.fixNote && (
                <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-900">
                  <Info className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>{activeFile.fixNote}</span>
                </div>
              )}

              <div className="bg-slate-950 text-slate-100 p-4 overflow-x-auto max-h-[580px]">
                <pre className="text-xs font-mono leading-relaxed">
                  <code>{activeFile.content}</code>
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
