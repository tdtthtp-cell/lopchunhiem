import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Check,
  RefreshCw,
  CloudUpload,
  Lock,
} from 'lucide-react';
import { exportFullBackupJSON, resetAllToDefaults } from '../utils/storage';
import { CurrentUser } from '../types';

interface BackupSyncModalProps {
  currentUser: CurrentUser;
  onClose: () => void;
  onDataRestored: () => void;
  onForceSyncAllToCloud?: () => Promise<void>;
}

export const BackupSyncModal: React.FC<BackupSyncModalProps> = ({
  currentUser,
  onClose,
  onDataRestored,
  onForceSyncAllToCloud,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const isSuperOrTeacher =
    currentUser.role === 'super_admin' || currentUser.role === 'teacher';
  const canSyncCloudAndBackup =
    isSuperOrTeacher ||
    (currentUser.role === 'delegated' &&
      Boolean(currentUser.delegatedPermissions?.canSyncCloudData));

  if (!canSyncCloudAndBackup) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900">
            Chức năng giới hạn quyền truy cập
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Chỉ <strong>Super Admin</strong>, <strong>Admin (GVCN)</strong> hoặc tài khoản được <strong>phân quyền Đồng bộ dữ liệu</strong> mới được phép sử dụng chức năng Đồng bộ dữ liệu lên Cloud và Sao lưu cục bộ.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleCloudSyncNow = async () => {
    setIsSyncingCloud(true);
    try {
      if (onForceSyncAllToCloud) {
        await onForceSyncAllToCloud();
      } else {
        onDataRestored();
      }
      setStatusMsg(
        'Đã đồng bộ toàn bộ dữ liệu (Học sinh, Nhật ký, Lịch & Nhắc việc, Báo cáo tài chính, Cấu hình lớp) lên Cloud Firestore thành công!'
      );
      setTimeout(() => setStatusMsg(null), 4500);
    } catch (err) {
      console.error('Error syncing all data to Cloud:', err);
      setStatusMsg('Có lỗi xảy ra khi đồng bộ lên Cloud Firestore. Vui lòng thử lại.');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleExport = () => {
    exportFullBackupJSON();
    setStatusMsg('Đã tạo và tải xuống bản sao lưu toàn bộ cơ sở dữ liệu cục bộ (.json)!');
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);

        if (parsed.students && Array.isArray(parsed.students)) {
          localStorage.setItem('thidua_students_v1', JSON.stringify(parsed.students));
        }
        if (parsed.categories && Array.isArray(parsed.categories)) {
          localStorage.setItem('thidua_categories_v1', JSON.stringify(parsed.categories));
        }
        if (parsed.criteria && Array.isArray(parsed.criteria)) {
          localStorage.setItem('thidua_criteria_v1', JSON.stringify(parsed.criteria));
        }
        if (parsed.logs && Array.isArray(parsed.logs)) {
          localStorage.setItem('thidua_logs_v1', JSON.stringify(parsed.logs));
        }
        if (parsed.adjustments && Array.isArray(parsed.adjustments)) {
          localStorage.setItem('thidua_adjustments_v1', JSON.stringify(parsed.adjustments));
        }
        if (parsed.config && parsed.config.className) {
          localStorage.setItem('thidua_config_v1', JSON.stringify(parsed.config));
        }
        if (parsed.notifications && Array.isArray(parsed.notifications)) {
          localStorage.setItem('thidua_notifications_v1', JSON.stringify(parsed.notifications));
        }
        if (parsed.accessCodes && typeof parsed.accessCodes === 'object') {
          localStorage.setItem('thidua_access_codes_v1', JSON.stringify(parsed.accessCodes));
        }
        if (parsed.delegatedUsers && Array.isArray(parsed.delegatedUsers)) {
          localStorage.setItem('thidua_delegated_users_v1', JSON.stringify(parsed.delegatedUsers));
        }
        if (parsed.scheduledActivities && Array.isArray(parsed.scheduledActivities)) {
          localStorage.setItem(
            'thidua_scheduled_activities_v1',
            JSON.stringify(parsed.scheduledActivities)
          );
        }
        if (parsed.homeroomClasses && Array.isArray(parsed.homeroomClasses)) {
          localStorage.setItem('thidua_homeroom_classes_v1', JSON.stringify(parsed.homeroomClasses));
        }
        if (parsed.financeTransactions && Array.isArray(parsed.financeTransactions)) {
          localStorage.setItem(
            'thidua_finance_transactions_v1',
            JSON.stringify(parsed.financeTransactions)
          );
        }

        setStatusMsg('Khôi phục cơ sở dữ liệu và đồng bộ lên Cloud thành công từ file sao lưu!');
        onDataRestored();
        setTimeout(() => {
          setStatusMsg(null);
          onClose();
        }, 1200);
      } catch (err) {
        console.error(err);
        setStatusMsg('Lỗi định dạng file sao lưu JSON không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (!isSuperOrTeacher) return;
    if (
      confirm(
        'CẢNH BÁO: Thao tác này sẽ xoá toàn bộ dữ liệu hiện tại và khôi phục về danh sách mẫu ban đầu (36 học sinh, 4 tổ, tuần 8). Bạn có chắc chắn muốn tiếp tục?'
      )
    ) {
      resetAllToDefaults();
      setStatusMsg('Đã khôi phục toàn bộ hệ thống về trạng thái mẫu ban đầu.');
      onDataRestored();
      setTimeout(() => {
        setStatusMsg(null);
        onClose();
      }, 1200);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-600" />
              Đồng Bộ Dữ Liệu Cloud & Sao Lưu Cục Bộ
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Phân quyền hiện tại: <strong className="text-indigo-700">{currentUser.title} ({currentUser.name})</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {statusMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="space-y-3.5 text-xs">
          {/* 1. Direct Cloud Firestore Sync Action */}
          <div className="p-4 border border-emerald-200 bg-emerald-50/50 rounded-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-emerald-950 text-sm flex items-center gap-1.5">
                  <CloudUpload className="w-4 h-4 text-emerald-600" />
                  Đồng bộ toàn bộ dữ liệu lên Cloud Firestore
                </h4>
                <p className="text-emerald-800 mt-0.5 leading-relaxed">
                  Đẩy tức thì dữ liệu Học sinh, Nhật ký, Lịch & Nhắc việc, Báo cáo tài chính và Cấu hình lớp lên Cloud Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloudSyncNow}
                disabled={isSyncingCloud}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-lg shadow-xs transition-colors shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                {isSyncingCloud ? 'Đang đồng bộ...' : 'Đồng Bộ Cloud'}
              </button>
            </div>
          </div>

          {/* 2. Local Backup Action (.json) */}
          <div className="p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Sao lưu dữ liệu cục bộ (.json)</h4>
                <p className="text-slate-500 mt-0.5">
                  Tải về máy toàn bộ dữ liệu học sinh, tiêu chí, bảng điểm, lịch nhắc việc và sổ quỹ tài chính.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs transition-colors shrink-0"
              >
                <Download className="w-4 h-4" />
                Tải Sao Lưu
              </button>
            </div>
          </div>

          {/* 3. Restore from Local Backup File */}
          <div className="p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Khôi phục từ file sao lưu cục bộ</h4>
                <p className="text-slate-500 mt-0.5">
                  Nạp lại dữ liệu từ file .json đã sao lưu trên máy và đồng bộ trực tiếp lên Cloud.
                </p>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportFile}
                accept=".json"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg shadow-xs transition-colors shrink-0"
              >
                <Upload className="w-4 h-4" />
                Chọn File Khôi Phục
              </button>
            </div>
          </div>

          {/* 4. Reset Action (Only Super Admin or GVCN) */}
          {isSuperOrTeacher && (
            <div className="p-4 border border-rose-100 bg-rose-50/40 rounded-xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-rose-900 text-sm">Khôi phục về dữ liệu mẫu</h4>
                  <p className="text-rose-700 mt-0.5">
                    Xoá các thay đổi và nạp lại danh sách học sinh cùng tiêu chí mẫu ban đầu.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-xs transition-colors shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  Đặt Lại
                </button>
              </div>
            </div>
          )}

          {/* Privacy & Permission Notice */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-slate-600 text-[11px] leading-relaxed">
              Chức năng đồng bộ Cloud và sao lưu cục bộ chỉ hiển thị cho <strong>Super Admin</strong>, <strong>Admin (GVCN)</strong> và các tài khoản được cấp quyền <strong>Đồng bộ dữ liệu</strong>.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-4 mt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

