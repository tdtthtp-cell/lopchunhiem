import React, { useState, useMemo } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Edit3,
  Trash2,
  Search,
  Filter,
  Copy,
  Check,
  Printer,
  ShieldCheck,
  Lock,
  KeyRound,
  FileText,
  Calendar,
  User,
  CreditCard,
  Banknote,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  X,
  PieChart,
  Users,
  RefreshCw,
} from 'lucide-react';
import {
  FinanceTransaction,
  FinanceTransactionType,
  FinanceCategory,
  Student,
  ClassConfig,
  CurrentUser,
  GroupNumber,
  HomeroomClass,
} from '../types';

interface ClassFinanceManagerProps {
  transactions: FinanceTransaction[];
  students: Student[];
  config: ClassConfig;
  currentUser: CurrentUser;
  currentHomeroomClass?: HomeroomClass;
  onSaveTransaction: (tx: FinanceTransaction) => void;
  onDeleteTransaction: (txId: string) => void;
  onBatchDeleteTransactions?: (txIds: string[]) => void;
  onRequestRoleChange: (roleValue: string) => void;
  onUpdateTreasurerName?: (newName: string, studentId?: string) => void;
  syncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncTime?: string;
  onForceSyncFinance?: () => void | Promise<void>;
  canSyncCloudData?: boolean;
}

export const FINANCE_CATEGORY_META: Record<
  FinanceCategory,
  { label: string; defaultType: FinanceTransactionType; badgeClass: string }
> = {
  Initial_Fund: {
    label: 'Đóng quỹ lớp định kỳ',
    defaultType: 'income',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  Parent_Support: {
    label: 'Ban đại diện CMHS tài trợ',
    defaultType: 'income',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  Award_Bonus: {
    label: 'Tiền thưởng thi đua / Đoàn trường',
    defaultType: 'income',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  Scrap_Plan: {
    label: 'Kế hoạch nhỏ / Thu gom giấy vụn',
    defaultType: 'income',
    badgeClass: 'bg-lime-50 text-lime-800 border-lime-200',
  },
  Photocopy_Study: {
    label: 'Photo đề cương & tài liệu học tập',
    defaultType: 'expense',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  Class_Cleaning: {
    label: 'Vệ sinh lớp, nước uống, dụng cụ',
    defaultType: 'expense',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  Reward_Students: {
    label: 'Khen thưởng Tổ & Học sinh xuất sắc',
    defaultType: 'expense',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  Class_Event: {
    label: 'Hoạt động phong trào, sinh hoạt, lễ kỷ niệm',
    defaultType: 'expense',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  Visit_Support: {
    label: 'Thăm hỏi ốm đau & tương trợ bạn bè',
    defaultType: 'expense',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  Other: {
    label: 'Khoản thu / chi khác',
    defaultType: 'expense',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' đ';
}

export const ClassFinanceManager: React.FC<ClassFinanceManagerProps> = ({
  transactions,
  students,
  config,
  currentUser,
  currentHomeroomClass,
  onSaveTransaction,
  onDeleteTransaction,
  onBatchDeleteTransactions,
  onRequestRoleChange,
  onUpdateTreasurerName,
  syncStatus = 'synced',
  lastSyncTime,
  onForceSyncFinance,
  canSyncCloudData: canSyncCloudDataProp,
}) => {
  // STRICT PERMISSION GATE: Chỉ có Thủ quỹ hoặc Giáo viên chủ nhiệm (và Super Admin) mới có quyền nhập, sửa, xoá thu/chi
  const canManageFinance =
    currentUser.role === 'treasurer' ||
    currentUser.role === 'teacher' ||
    currentUser.role === 'super_admin';

  // Quyền Đồng bộ dữ liệu lên Cloud: chỉ hiển thị cho Super Admin, Admin (GVCN) hoặc người được phân quyền canSyncCloudData
  const canSyncCloudData =
    typeof canSyncCloudDataProp === 'boolean'
      ? canSyncCloudDataProp
      : currentUser.role === 'super_admin' ||
        currentUser.role === 'teacher' ||
        (currentUser.role === 'delegated' &&
          Boolean(currentUser.delegatedPermissions?.canSyncCloudData));

  const activeClassName =
    (currentUser.role !== 'super_admin' && currentUser.assignedClassName) ||
    config.className ||
    'Lớp 10A3';
  const shortClass = activeClassName.replace(/^Lớp\s*/i, '').trim() || activeClassName;
  const normalizeClassKey = (name?: string) =>
    (name || '10A3').replace(/^Lớp\s*/i, '').trim().toUpperCase();

  // 1. Tự động tìm học sinh có chức vụ "Thủ quỹ" trong danh sách học sinh của lớp hiện tại
  const roleTreasurerStudent = useMemo(
    () => students.find((s) => s.role === 'Thủ quỹ'),
    [students]
  );

  // 2. Xác định tên Thủ quỹ từ chức vụ "Thủ quỹ" hoặc tên đã nhập từ bàn phím
  const configuredOfficerTreasurer =
    currentHomeroomClass?.officers?.treasurerName &&
    currentHomeroomClass.officers.treasurerName !== 'Chưa chỉ định'
      ? currentHomeroomClass.officers.treasurerName.trim()
      : '';

  const treasurerName = useMemo(() => {
    if (configuredOfficerTreasurer) {
      return configuredOfficerTreasurer;
    }
    if (roleTreasurerStudent) {
      return roleTreasurerStudent.fullName;
    }
    if (currentUser.role === 'treasurer' && currentUser.name) {
      return currentUser.name;
    }
    return 'Chưa chỉ định';
  }, [configuredOfficerTreasurer, roleTreasurerStudent, currentUser]);

  const roleMonitorStudent = useMemo(
    () => students.find((s) => s.role === 'Lớp trưởng'),
    [students]
  );

  const monitorName = useMemo(() => {
    // 1. Ưu tiên học sinh có chức vụ "Lớp trưởng" trong danh sách học sinh của lớp hiện tại
    if (roleMonitorStudent) {
      return roleMonitorStudent.fullName;
    }
    // 2. Nếu chưa gán role trong danh sách HS, kiểm tra tên trong cấu hình lớp (phải nằm trong danh sách HS của lớp)
    const configuredMonitor =
      currentHomeroomClass?.officers?.monitorName &&
      currentHomeroomClass.officers.monitorName !== 'Chưa chỉ định'
        ? currentHomeroomClass.officers.monitorName.trim()
        : '';
    if (
      configuredMonitor &&
      (students.length === 0 ||
        students.some(
          (s) => s.fullName.toLowerCase() === configuredMonitor.toLowerCase()
        ))
    ) {
      return configuredMonitor;
    }
    return 'Chưa chỉ định';
  }, [currentHomeroomClass, roleMonitorStudent, students]);

  // State cho thanh chỉnh sửa / nhập tên Thủ quỹ từ bàn phím hoặc chọn theo chức vụ
  const [isEditingTreasurerName, setIsEditingTreasurerName] = useState(false);
  const [customTreasurerInput, setCustomTreasurerInput] = useState(treasurerName);
  const [selectedTreasurerStudentId, setSelectedTreasurerStudentId] = useState<string>(
    roleTreasurerStudent?.id || ''
  );

  // Filter transactions belonging to the active class (normalized so "10A3" and "Lớp 10A3" always match)
  const classTransactions = useMemo(() => {
    const activeKey = normalizeClassKey(activeClassName);
    return transactions
      .filter((tx) => normalizeClassKey(tx.className) === activeKey)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? -1 : 1;
        return a.createdAt > b.createdAt ? -1 : 1;
      });
  }, [transactions, activeClassName]);

  // Filter states
  const [periodFilter, setPeriodFilter] = useState<'all' | 'semester1' | 'semester2' | 'current_week'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | FinanceTransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | FinanceCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form Modal state (Only accessible when canManageFinance === true)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);

  // Form fields
  const [formType, setFormType] = useState<FinanceTransactionType>('income');
  const [formCategory, setFormCategory] = useState<FinanceCategory>('Initial_Fund');
  const [formAmount, setFormAmount] = useState<string>('100000');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [formWeek, setFormWeek] = useState<number>(config.currentWeek);
  const [formPaymentMethod, setFormPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  const [formVoucherCode, setFormVoucherCode] = useState('');
  const [formPayerOrReceiver, setFormPayerOrReceiver] = useState('');
  const [formStudentGroupFilter, setFormStudentGroupFilter] = useState<GroupNumber | 'all'>('all');
  const [formStudentSearch, setFormStudentSearch] = useState('');
  const [formSelectedStudentId, setFormSelectedStudentId] = useState<string>('');

  // Batch delete selection & feedback toast
  const [selectedTxIds, setSelectedTxIds] = useState<string[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Filtered transactions for current view
  const filteredTransactions = useMemo(() => {
    return classTransactions.filter((tx) => {
      if (periodFilter === 'semester1' && tx.semester !== 1) return false;
      if (periodFilter === 'semester2' && tx.semester !== 2) return false;
      if (periodFilter === 'current_week' && tx.week !== config.currentWeek) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = tx.title.toLowerCase().includes(q);
        const matchDesc = (tx.description || '').toLowerCase().includes(q);
        const matchPayer = tx.payerOrReceiver.toLowerCase().includes(q);
        const matchCode = (tx.voucherCode || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchPayer && !matchCode) return false;
      }
      return true;
    });
  }, [classTransactions, periodFilter, typeFilter, categoryFilter, searchQuery, config.currentWeek]);

  // Financial Summary Calculations (based on periodFilter so user can inspect Semester 1, Current Week, or Full Year)
  const periodScopedTransactions = useMemo(() => {
    return classTransactions.filter((tx) => {
      if (periodFilter === 'semester1' && tx.semester !== 1) return false;
      if (periodFilter === 'semester2' && tx.semester !== 2) return false;
      if (periodFilter === 'current_week' && tx.week !== config.currentWeek) return false;
      return true;
    });
  }, [classTransactions, periodFilter, config.currentWeek]);

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const categoryTotals: Record<string, { type: FinanceTransactionType; total: number; count: number }> = {};

    for (const tx of periodScopedTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpense += tx.amount;
        expenseCount += 1;
      }
      if (!categoryTotals[tx.category]) {
        categoryTotals[tx.category] = { type: tx.type, total: 0, count: 0 };
      }
      categoryTotals[tx.category].total += tx.amount;
      categoryTotals[tx.category].count += 1;
    }

    // Overall class balance across all periods
    const allTimeIncome = classTransactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const allTimeExpense = classTransactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    const currentBalance = allTimeIncome - allTimeExpense;

    return {
      totalIncome,
      totalExpense,
      periodNet: totalIncome - totalExpense,
      currentBalance,
      incomeCount,
      expenseCount,
      categoryTotals,
    };
  }, [periodScopedTransactions, classTransactions]);

  // Next auto voucher code generator (PT-004 or PC-004)
  const generateNextVoucherCode = (type: FinanceTransactionType) => {
    const prefix = type === 'income' ? 'PT' : 'PC';
    const existingCount = classTransactions.filter((t) => t.type === type).length;
    const nextNum = String(existingCount + 1).padStart(3, '0');
    return `${prefix}-${nextNum}`;
  };

  // Open Create Form
  const handleOpenCreateForm = (type: FinanceTransactionType) => {
    if (!canManageFinance) return;
    setEditingTx(null);
    setFormType(type);
    const defaultCat: FinanceCategory =
      type === 'income' ? 'Initial_Fund' : 'Photocopy_Study';
    setFormCategory(defaultCat);
    setFormAmount(type === 'income' ? '100000' : '150000');
    setFormTitle('');
    setFormDescription('');
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormWeek(config.currentWeek);
    setFormPaymentMethod('cash');
    setFormVoucherCode(generateNextVoucherCode(type));
    setFormPayerOrReceiver(
      type === 'income' ? `Tập thể học sinh ${activeClassName}` : ''
    );
    setFormStudentGroupFilter('all');
    setFormStudentSearch('');
    setFormSelectedStudentId('');
    setIsFormOpen(true);
  };

  // Open Edit Form
  const handleOpenEditForm = (tx: FinanceTransaction) => {
    if (!canManageFinance) return;
    setEditingTx(tx);
    setFormType(tx.type);
    setFormCategory(tx.category);
    setFormAmount(String(tx.amount));
    setFormTitle(tx.title);
    setFormDescription(tx.description || '');
    setFormDate(tx.date);
    setFormWeek(tx.week);
    setFormPaymentMethod(tx.paymentMethod);
    setFormVoucherCode(tx.voucherCode || generateNextVoucherCode(tx.type));
    setFormPayerOrReceiver(tx.payerOrReceiver);
    setFormSelectedStudentId(tx.studentId || '');
    setFormStudentGroupFilter(tx.group || 'all');
    setFormStudentSearch('');
    setIsFormOpen(true);
  };

  // Submit Form
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageFinance) return;

    const numericAmount = Number(String(formAmount).replace(/[^0-9]/g, ''));
    if (!formTitle.trim() || !numericAmount || numericAmount <= 0) {
      return;
    }

    const semester: 1 | 2 = formWeek <= 18 ? 1 : 2;
    const roleLabel =
      currentUser.role === 'treasurer'
        ? `Thủ quỹ ${shortClass}`
        : currentUser.role === 'teacher'
        ? `GVCN ${shortClass}`
        : 'Super Admin';

    const payload: FinanceTransaction = {
      id:
        editingTx?.id ||
        `fin_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      className: activeClassName,
      type: formType,
      amount: numericAmount,
      category: formCategory,
      title: formTitle.trim(),
      ...(formDescription.trim() ? { description: formDescription.trim() } : {}),
      date: formDate,
      week: formWeek,
      semester,
      payerOrReceiver:
        formPayerOrReceiver.trim() ||
        (formType === 'income' ? `Học sinh ${activeClassName}` : 'Chi hoạt động lớp'),
      ...(formSelectedStudentId ? { studentId: formSelectedStudentId } : {}),
      group: formStudentGroupFilter,
      paymentMethod: formPaymentMethod,
      voucherCode: formVoucherCode.trim() || generateNextVoucherCode(formType),
      recordedBy: editingTx?.recordedBy || `${currentUser.name} (${roleLabel})`,
      approvedBy: `${config.homeroomTeacher} (GVCN)`,
      createdAt: editingTx?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveTransaction(payload);
    setIsFormOpen(false);
    showToast(
      editingTx
        ? `Đã cập nhật phiếu ${payload.voucherCode}: "${payload.title}" (${formatVND(payload.amount)})!`
        : `Đã ghi nhận ${payload.type === 'income' ? 'Phiếu Thu' : 'Phiếu Chi'} ${payload.voucherCode}: "${payload.title}" (${formatVND(payload.amount)})!`
    );
  };

  const handleDeleteSingle = (tx: FinanceTransaction) => {
    if (!canManageFinance) return;
    onDeleteTransaction(tx.id);
    setSelectedTxIds((prev) => prev.filter((id) => id !== tx.id));
    showToast(
      `Đã xoá phiếu ${tx.voucherCode || ''} "${tx.title}" (${formatVND(tx.amount)}) khỏi sổ quỹ lớp.`
    );
  };

  const handleBatchDeleteSelected = () => {
    if (!canManageFinance || selectedTxIds.length === 0) return;
    if (onBatchDeleteTransactions) {
      onBatchDeleteTransactions(selectedTxIds);
    } else {
      selectedTxIds.forEach((id) => onDeleteTransaction(id));
    }
    const count = selectedTxIds.length;
    setSelectedTxIds([]);
    showToast(`Đã xoá ${count} phiếu thu/chi đã chọn.`);
  };

  // Filtered students inside modal for quick selection by Tổ & Search
  const modalFilteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (formStudentGroupFilter !== 'all' && s.group !== formStudentGroupFilter) {
        return false;
      }
      if (formStudentSearch.trim()) {
        const q = formStudentSearch.toLowerCase().trim();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, formStudentGroupFilter, formStudentSearch]);

  // Copy Public Treasurer Financial Report for Zalo
  const handleCopyZaloFinancialReport = () => {
    const periodLabel =
      periodFilter === 'semester1'
        ? 'Học kỳ I'
        : periodFilter === 'semester2'
        ? 'Học kỳ II'
        : periodFilter === 'current_week'
        ? `Tuần ${config.currentWeek}`
        : `Năm học ${config.academicYear}`;

    const recentLines = filteredTransactions.slice(0, 10).map((tx, idx) => {
      const sign = tx.type === 'income' ? '+' : '-';
      const typeTag = tx.type === 'income' ? '[THU]' : '[CHI]';
      return `${idx + 1}. ${tx.date} | ${typeTag} ${tx.title}: ${sign}${formatVND(tx.amount)} (${tx.payerOrReceiver})`;
    });

    const reportText = `📊 [BÁO CÁO TÀI CHÍNH QUỸ LỚP ${activeClassName.toUpperCase()} — ${periodLabel.toUpperCase()}]
🏫 Trường: ${config.schoolName}
👩‍💼 Thủ quỹ lập báo cáo: ${treasurerName}
👨‍🏫 GVCN kiểm duyệt: ${config.homeroomTeacher}

💰 TỔNG HỢP THU - CHI QUỸ LỚP:
• Tổng Thu (${summary.incomeCount} phiếu): +${formatVND(summary.totalIncome)}
• Tổng Chi (${summary.expenseCount} phiếu): -${formatVND(summary.totalExpense)}
• SỐ DƯ TỒN QUỸ HIỆN TẠI: ${formatVND(summary.currentBalance)}

📋 CHI TIẾT CÁC KHOẢN THU / CHI (${filteredTransactions.length} phiếu):
${recentLines.length > 0 ? recentLines.join('\n') : 'Chưa có phát sinh thu/chi trong kỳ này.'}

✅ Báo cáo tài chính được công khai minh bạch trên Hệ thống Quản lý Lớp ${activeClassName}.`;

    navigator.clipboard.writeText(reportText);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 3000);
    showToast('Đã sao chép Báo cáo Tài chính của Thủ quỹ để gửi nhóm Zalo Lớp / Phụ huynh!');
  };

  return (
    <div className="space-y-5">
      {/* Top Banner & Role Permission Status */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  Báo Cáo Tài Chính & Sổ Quỹ Lớp — {activeClassName}
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span>Thủ quỹ: {treasurerName}</span>
                  {roleTreasurerStudent &&
                  roleTreasurerStudent.fullName === treasurerName ? (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-200/70 text-emerald-900 text-[10px]">
                      Theo chức vụ
                    </span>
                  ) : null}
                </span>
                {canManageFinance && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTreasurerInput(
                        treasurerName === 'Chưa chỉ định' ? '' : treasurerName
                      );
                      const matchedSt = students.find(
                        (s) => s.fullName === treasurerName
                      );
                      setSelectedTreasurerStudentId(
                        matchedSt?.id || roleTreasurerStudent?.id || ''
                      );
                      setIsEditingTreasurerName((prev) => !prev);
                    }}
                    className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-300 text-[11px] font-bold transition-colors"
                    title="Xác định tên Thủ quỹ theo chức vụ học sinh hoặc nhập trực tiếp từ bàn phím"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Đổi / Nhập tên Thủ quỹ</span>
                  </button>
                )}

                {/* Real-time Cloud & Cross-Tab Sync Indicator + Force Sync Button (Only visible to users with Cloud Sync permission) */}
                {canSyncCloudData && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onForceSyncFinance) {
                        onForceSyncFinance();
                        showToast('Đã đồng bộ dữ liệu tài chính tức thì lên hệ thống!');
                      }
                    }}
                    className={`no-print inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      syncStatus === 'syncing'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : syncStatus === 'error'
                        ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                        : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                    }`}
                    title="Bấm để đồng bộ dữ liệu tài chính tức thì lên Cloud & các thiết bị"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        syncStatus === 'syncing' ? 'animate-spin text-amber-600' : 'text-sky-600'
                      }`}
                    />
                    <span>
                      {syncStatus === 'syncing'
                        ? 'Đang đồng bộ tức thì...'
                        : syncStatus === 'error'
                        ? 'Đồng bộ lại ngay'
                        : `Đồng bộ tức thì${lastSyncTime ? ` • ${lastSyncTime}` : ''}`}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Công khai minh bạch các khoản thu - chi quỹ lớp ({config.academicYear}). Kiểm duyệt bởi GVCN:{' '}
                <strong className="text-slate-700">{config.homeroomTeacher}</strong>
              </p>

              {/* Inline Panel: Xác định tên Thủ quỹ từ Chức vụ hoặc Nhập từ bàn phím */}
              {canManageFinance && isEditingTreasurerName && (
                <div className="no-print mt-3 p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-teal-950 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-teal-700" />
                      Cập nhật Tên Thủ Quỹ ({activeClassName}) — Chọn từ chức vụ hoặc nhập từ bàn phím:
                    </span>
                    {roleTreasurerStudent && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomTreasurerInput(roleTreasurerStudent.fullName);
                          setSelectedTreasurerStudentId(roleTreasurerStudent.id);
                          if (onUpdateTreasurerName) {
                            onUpdateTreasurerName(
                              roleTreasurerStudent.fullName,
                              roleTreasurerStudent.id
                            );
                          }
                          setIsEditingTreasurerName(false);
                          showToast(
                            `Đã lấy tên Thủ quỹ theo chức vụ trong danh sách lớp: ${roleTreasurerStudent.fullName}!`
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] transition-colors"
                      >
                        Lấy theo chức vụ Thủ quỹ: {roleTreasurerStudent.fullName}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    {/* Cách 1: Chọn học sinh và gán chức vụ Thủ quỹ */}
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        1. Chọn học sinh giữ chức vụ Thủ quỹ:
                      </label>
                      <select
                        aria-label="Chọn học sinh giữ chức vụ Thủ quỹ"
                        value={selectedTreasurerStudentId}
                        onChange={(e) => {
                          const stId = e.target.value;
                          setSelectedTreasurerStudentId(stId);
                          const st = students.find((s) => s.id === stId);
                          if (st) {
                            setCustomTreasurerInput(st.fullName);
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-teal-600"
                      >
                        <option value="">
                          -- Chọn từ danh sách lớp ({students.length} HS) --
                        </option>
                        {students.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.fullName} (Tổ {st.group}
                            {st.role === 'Thủ quỹ'
                              ? ' • [Đang giữ chức Thủ quỹ]'
                              : st.role !== 'Học sinh'
                              ? ` • ${st.role}`
                              : ''}
                            )
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Cách 2: Nhập trực tiếp tên Thủ quỹ từ bàn phím */}
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        2. Hoặc nhập trực tiếp tên Thủ quỹ từ bàn phím:
                      </label>
                      <input
                        type="text"
                        value={customTreasurerInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomTreasurerInput(val);
                          const matched = students.find(
                            (s) =>
                              s.fullName.toLowerCase() === val.trim().toLowerCase()
                          );
                          setSelectedTreasurerStudentId(matched?.id || '');
                        }}
                        placeholder="Nhập họ và tên Thủ quỹ từ bàn phím..."
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>

                    {/* Nút Lưu */}
                    <div className="sm:col-span-2 flex items-end gap-1.5 pt-4 sm:pt-5">
                      <button
                        type="button"
                        onClick={() => {
                          const cleanName = customTreasurerInput.trim();
                          if (!cleanName) return;
                          if (onUpdateTreasurerName) {
                            onUpdateTreasurerName(
                              cleanName,
                              selectedTreasurerStudentId || undefined
                            );
                          }
                          setIsEditingTreasurerName(false);
                          showToast(
                            selectedTreasurerStudentId
                              ? `Đã cập nhật Thủ quỹ lớp: ${cleanName} (đồng bộ chức vụ Thủ quỹ trong danh sách học sinh)!`
                              : `Đã cập nhật tên Thủ quỹ lớp (nhập từ bàn phím): ${cleanName}!`
                          );
                        }}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold transition-colors"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingTreasurerName(false)}
                        className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-semibold"
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Toolbar: Only Treasurer & Homeroom Teacher see Add Income / Add Expense buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyZaloFinancialReport}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              title="Sao chép báo cáo thu chi quỹ lớp để gửi Zalo"
            >
              {copiedReport ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Đã chép Báo cáo Zalo</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Chép Báo Cáo Zalo</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              title="In báo cáo tài chính A4 có chữ ký Thủ quỹ và GVCN"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>In Báo Cáo</span>
            </button>

            {canManageFinance && (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenCreateForm('income')}
                  className="no-print flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Lập Phiếu Thu</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenCreateForm('expense')}
                  className="no-print flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-2xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Lập Phiếu Chi</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Strict Security Guard Banner: Shown differently for Authorized (Thủ quỹ / GVCN) vs Read-only roles */}
        <div className="no-print mt-4 pt-3.5 border-t border-slate-100">
          {canManageFinance ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Đang mở quyền <strong>{currentUser.title} ({currentUser.name})</strong>: Bạn có toàn quyền lập phiếu thu/chi mới, chỉnh sửa hoặc xoá dữ liệu tài chính của <strong>{activeClassName}</strong>.
                </span>
              </div>
              <span className="text-[11px] font-bold text-emerald-700">
                Quyền Thủ Quỹ / GVCN Đã Mở
              </span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-950">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Chế độ xem Báo cáo tài chính công khai:</strong> Chỉ có <strong>Thủ quỹ</strong> hoặc <strong>Giáo viên chủ nhiệm</strong> mới có quyền sử dụng giao diện nhập, sửa, xoá dữ liệu tài chính (thu/chi).
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onRequestRoleChange('treasurer')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Đăng nhập Thủ quỹ
                </button>
                <button
                  type="button"
                  onClick={() => onRequestRoleChange('teacher')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Đăng nhập GVCN
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Toast */}
      {feedbackMsg && (
        <div className="no-print px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3 Primary Financial KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Tổng Thu */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              <span>TỔNG THU QUỸ LỚP</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 tabular-nums mt-1">
              +{formatVND(summary.totalIncome)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Đã ghi nhận <strong>{summary.incomeCount}</strong> phiếu thu hợp lệ
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Tổng Chi */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              <span>TỔNG CHI HOẠT ĐỘNG</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-rose-600 tabular-nums mt-1">
              -{formatVND(summary.totalExpense)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Đã quyết toán <strong>{summary.expenseCount}</strong> phiếu chi có chứng từ
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Tồn Quỹ Hiện Tại */}
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl border border-slate-800 p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Wallet className="w-4 h-4" />
              <span>SỐ DƯ TỒN QUỸ HIỆN TẠI</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-white tabular-nums mt-1">
              {formatVND(summary.currentBalance)}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              Bình quân ~{students.length > 0 ? formatVND(summary.currentBalance / students.length) : '0 đ'} / học sinh ({students.length} HS)
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/10 text-amber-300 flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Category Breakdown Summary Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <PieChart className="w-4 h-4 text-indigo-600" />
            Thống Kê Cơ Cấu Thu - Chi Theo Hạng Mục ({activeClassName})
          </h3>
          <span className="text-[11px] text-slate-500">
            Tỷ lệ đã chi:{' '}
            <strong className="text-slate-800">
              {summary.totalIncome > 0
                ? `${Math.min(100, Math.round((summary.totalExpense / summary.totalIncome) * 100))}%`
                : '0%'}
            </strong>{' '}
            tổng quỹ thu
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {(Object.keys(summary.categoryTotals) as FinanceCategory[]).map((catKey) => {
            const item = summary.categoryTotals[catKey];
            const meta = FINANCE_CATEGORY_META[catKey] || FINANCE_CATEGORY_META.Other;
            const baseTotal =
              item.type === 'income' ? summary.totalIncome : summary.totalExpense;
            const percent =
              baseTotal > 0 ? Math.round((item.total / baseTotal) * 100) : 0;

            return (
              <div
                key={catKey}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${meta.badgeClass}`}
                    >
                      {item.type === 'income' ? 'Khoản Thu' : 'Khoản Chi'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      ({item.count} phiếu • {percent}%)
                    </span>
                  </div>
                  <div className="font-bold text-slate-800 truncate mt-1">
                    {meta.label}
                  </div>
                </div>
                <div
                  className={`font-black tabular-nums whitespace-nowrap ${
                    item.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'}
                  {formatVND(item.total)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Period Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              Kỳ báo cáo:
            </span>
            {(
              [
                { id: 'all', label: 'Cả năm học' },
                { id: 'semester1', label: 'Học kỳ I' },
                { id: 'semester2', label: 'Học kỳ II' },
                { id: 'current_week', label: `Tuần ${config.currentWeek}` },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodFilter(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  periodFilter === p.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Type Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả Thu & Chi' },
                { id: 'income', label: 'Chỉ Phiếu Thu (+)' },
                { id: 'expense', label: 'Chỉ Phiếu Chi (-)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  typeFilter === t.id
                    ? t.id === 'income'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : t.id === 'expense'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Category Dropdown + Batch Delete button for Treasurer/Teacher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo mã phiếu (PT-001), nội dung thu/chi, người nộp/nhận..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <select
              aria-label="Lọc theo danh mục thu chi"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | FinanceCategory)
              }
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none"
            >
              <option value="all">Tất cả hạng mục thu / chi</option>
              {(Object.keys(FINANCE_CATEGORY_META) as FinanceCategory[]).map(
                (catKey) => (
                  <option key={catKey} value={catKey}>
                    {FINANCE_CATEGORY_META[catKey].label}
                  </option>
                )
              )}
            </select>
          </div>

          {canManageFinance && selectedTxIds.length > 0 && (
            <button
              type="button"
              onClick={handleBatchDeleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-colors self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xoá {selectedTxIds.length} phiếu đã chọn</span>
            </button>
          )}
        </div>
      </div>

      {/* Sổ Quỹ Lớp — Financial Transactions Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Sổ Chi Tiết Thu - Chi Quỹ Lớp ({filteredTransactions.length} phiếu)
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Đơn vị tính: VNĐ
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Wallet className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">
              Chưa có phiếu thu / chi nào khớp với bộ lọc hiện tại
            </p>
            {canManageFinance && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenCreateForm('income')}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                >
                  + Lập Phiếu Thu Đầu Tiên
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCreateForm('expense')}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                >
                  + Lập Phiếu Chi
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  {canManageFinance && (
                    <th className="no-print py-3 pl-4 pr-2 w-8">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả phiếu thu chi"
                        checked={
                          filteredTransactions.length > 0 &&
                          selectedTxIds.length === filteredTransactions.length
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedTxIds(filteredTransactions.map((t) => t.id));
                          } else {
                            setSelectedTxIds([]);
                          }
                        }}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                    </th>
                  )}
                  <th className="py-3 px-3">Mã Phiếu / Ngày</th>
                  <th className="py-3 px-3">Loại & Hạng Mục</th>
                  <th className="py-3 px-3">Nội Dung Thu / Chi Chi Tiết</th>
                  <th className="py-3 px-3">Người Nộp / Người Nhận</th>
                  <th className="py-3 px-3 text-right">Số Tiền (VNĐ)</th>
                  <th className="py-3 px-3">Người Lập Phiếu</th>
                  {canManageFinance && (
                    <th className="no-print py-3 px-4 text-right">Thao Tác</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => {
                  const catMeta =
                    FINANCE_CATEGORY_META[tx.category] ||
                    FINANCE_CATEGORY_META.Other;
                  const isChecked = selectedTxIds.includes(tx.id);

                  return (
                    <tr
                      key={tx.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isChecked ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      {canManageFinance && (
                        <td className="no-print py-3 pl-4 pr-2 align-top">
                          <input
                            type="checkbox"
                            aria-label={`Chọn phiếu ${tx.voucherCode || tx.title}`}
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedTxIds((prev) => [...prev, tx.id]);
                              } else {
                                setSelectedTxIds((prev) =>
                                  prev.filter((id) => id !== tx.id)
                                );
                              }
                            }}
                            className="rounded border-slate-300 text-indigo-600 mt-0.5"
                          />
                        </td>
                      )}

                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="font-mono font-black text-slate-900">
                          {tx.voucherCode || (tx.type === 'income' ? 'PT' : 'PC')}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{tx.date}</span>
                          <span>• Tuần {tx.week}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3 align-top">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                              tx.type === 'income'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {tx.type === 'income' ? 'Phiếu Thu' : 'Phiếu Chi'}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {tx.paymentMethod === 'transfer'
                              ? 'Chuyển khoản'
                              : 'Tiền mặt'}
                          </span>
                        </div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 align-top max-w-xs">
                        <div className="font-bold text-slate-900">
                          {tx.title}
                        </div>
                        {tx.description && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {tx.description}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top">
                        <div className="font-semibold text-slate-800">
                          {tx.payerOrReceiver}
                        </div>
                        {tx.group && tx.group !== 'all' && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                            Tổ {tx.group}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                        <span
                          className={`text-sm font-black tabular-nums ${
                            tx.type === 'income'
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatVND(tx.amount)}
                        </span>
                      </td>

                      <td className="py-3 px-3 align-top">
                        <div className="text-[11px] font-semibold text-slate-700">
                          {tx.recordedBy}
                        </div>
                        {tx.approvedBy && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Duyệt: {tx.approvedBy}
                          </div>
                        )}
                      </td>

                      {/* STRICT WRITE ACTIONS: Only rendered when canManageFinance is true */}
                      {canManageFinance && (
                        <td className="no-print py-3 px-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditForm(tx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 font-bold text-[11px] transition-colors"
                              title="Chỉnh sửa phiếu thu/chi này"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSingle(tx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition-colors"
                              title="Xoá phiếu thu/chi này"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Xoá</span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Printable Footer Signature Block for Treasurer & Homeroom Teacher */}
        <div className="p-5 bg-slate-50/70 border-t border-slate-200 grid grid-cols-3 gap-4 text-center text-xs">
          <div>
            <div className="font-bold text-slate-800">THỦ QUỸ LỚP</div>
            <div className="text-[11px] text-slate-500 mt-0.5">(Người lập bảng kê thu/chi)</div>
            <div className="mt-8 font-bold text-slate-900">{treasurerName}</div>
          </div>
          <div>
            <div className="font-bold text-slate-800">LỚP TRƯỞNG</div>
            <div className="text-[11px] text-slate-500 mt-0.5">(Kiểm tra đối chiếu)</div>
            <div className="mt-8 font-bold text-slate-900">
              {monitorName}
            </div>
          </div>
          <div>
            <div className="font-bold text-slate-800">GIÁO VIÊN CHỦ NHIỆM</div>
            <div className="text-[11px] text-slate-500 mt-0.5">(Xác nhận & Phê duyệt)</div>
            <div className="mt-8 font-bold text-slate-900">{config.homeroomTeacher}</div>
          </div>
        </div>
      </div>

      {/* ADD / EDIT FINANCE TRANSACTION MODAL (Strictly rendered ONLY if canManageFinance === true) */}
      {canManageFinance && isFormOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2.5 rounded-xl text-white ${
                    formType === 'income' ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {editingTx
                      ? `Chỉnh Sửa Phiếu ${formType === 'income' ? 'Thu' : 'Chi'} (${editingTx.voucherCode || ''})`
                      : formType === 'income'
                      ? `Lập Phiếu Thu Quỹ Lớp Mới — ${activeClassName}`
                      : `Lập Phiếu Chi Quỹ Lớp Mới — ${activeClassName}`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Người thực hiện: <strong className="text-slate-700">{currentUser.name} ({currentUser.title})</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
              {/* Switch Type: Phiếu Thu vs Phiếu Chi */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setFormType('income');
                    setFormCategory('Initial_Fund');
                    if (!editingTx) setFormVoucherCode(generateNextVoucherCode('income'));
                  }}
                  className={`py-2.5 px-3 rounded-xl font-bold border flex items-center justify-center gap-2 transition-all ${
                    formType === 'income'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Phiếu Thu Quỹ Lớp (+)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormType('expense');
                    setFormCategory('Photocopy_Study');
                    if (!editingTx) setFormVoucherCode(generateNextVoucherCode('expense'));
                  }}
                  className={`py-2.5 px-3 rounded-xl font-bold border flex items-center justify-center gap-2 transition-all ${
                    formType === 'expense'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <TrendingDown className="w-4 h-4" />
                  <span>Phiếu Chi Hoạt Động (-)</span>
                </button>
              </div>

              {/* Voucher Code, Amount, Date, Week */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mã phiếu:
                  </label>
                  <input
                    type="text"
                    value={formVoucherCode}
                    onChange={(e) => setFormVoucherCode(e.target.value)}
                    placeholder="PT-001"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">
                    Số tiền (VNĐ) <span className="text-rose-500">*</span>:
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    placeholder="100000"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Ngày ghi phiếu:
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 font-semibold text-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tuần học:
                  </label>
                  <select
                    value={formWeek}
                    onChange={(e) => setFormWeek(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 font-bold text-slate-900 focus:bg-white focus:outline-none"
                  >
                    {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                      <option key={w} value={w}>
                        Tuần {w} ({w <= 18 ? 'HK I' : 'HK II'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quick preset amounts */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">
                  Chọn nhanh mệnh giá:
                </span>
                {[50000, 100000, 150000, 200000, 300000, 500000, 1000000, 3600000].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormAmount(String(preset))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        Number(formAmount) === preset
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {formatVND(preset)}
                    </button>
                  )
                )}
              </div>

              {/* Category & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hạng mục {formType === 'income' ? 'Thu' : 'Chi'}:
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as FinanceCategory)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-semibold text-slate-900 focus:bg-white focus:outline-none"
                  >
                    {(Object.keys(FINANCE_CATEGORY_META) as FinanceCategory[]).map(
                      (catKey) => (
                        <option key={catKey} value={catKey}>
                          {FINANCE_CATEGORY_META[catKey].label}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hình thức thanh toán:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormPaymentMethod('cash')}
                      className={`py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 ${
                        formPaymentMethod === 'cash'
                          ? 'bg-indigo-50 text-indigo-800 border-indigo-300'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      <span>Tiền mặt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormPaymentMethod('transfer')}
                      className={`py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 ${
                        formPaymentMethod === 'transfer'
                          ? 'bg-indigo-50 text-indigo-800 border-indigo-300'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Chuyển khoản</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Title & Detailed Note */}
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nội dung {formType === 'income' ? 'khoản thu' : 'khoản chi'}{' '}
                    <span className="text-rose-500">*</span>:
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={
                      formType === 'income'
                        ? 'VD: Thu quỹ lớp Học kỳ I / Tiền thưởng Nhất thi đua tháng...'
                        : 'VD: Chi photo đề cương ôn tập giữa kỳ / Mua nước uống & chổi quét lớp...'
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Diễn giải chi tiết / Số lượng / Đơn giá (tuỳ chọn):
                  </label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="VD: 36 bộ đề cương x 15.000đ/bộ, có hoá đơn đính kèm..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Payer / Receiver with Quick Student Filter by Tổ & Search */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    <span>
                      {formType === 'income'
                        ? 'Người nộp tiền / Tập thể đóng quỹ:'
                        : 'Người nhận tiền / Đơn vị cung cấp:'}
                    </span>
                  </label>

                  {/* Quick Group Selector */}
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500 mr-1 flex items-center gap-1">
                      <Users className="w-3 h-3" /> Lọc Tổ:
                    </span>
                    {(['all', 1, 2, 3, 4] as const).map((g) => (
                      <button
                        key={String(g)}
                        type="button"
                        onClick={() => {
                          setFormStudentGroupFilter(g);
                          if (g !== 'all' && !formPayerOrReceiver) {
                            setFormPayerOrReceiver(`Tập thể Tổ ${g}`);
                          }
                        }}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-colors ${
                          formStudentGroupFilter === g
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {g === 'all' ? 'Cả lớp' : `Tổ ${g}`}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={formPayerOrReceiver}
                  onChange={(e) => setFormPayerOrReceiver(e.target.value)}
                  placeholder={
                    formType === 'income'
                      ? 'Nhập tên học sinh, Tổ, hoặc Tập thể lớp...'
                      : 'Nhập tên người nhận hoặc cửa hàng/đơn vị...'
                  }
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />

                {/* Quick Student Picker by Tổ + Search */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={formStudentSearch}
                      onChange={(e) => setFormStudentSearch(e.target.value)}
                      placeholder="Tìm nhanh tên học sinh trong lớp..."
                      className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Chọn học sinh nộp hoặc nhận tiền"
                    value={formSelectedStudentId}
                    onChange={(e) => {
                      const stId = e.target.value;
                      setFormSelectedStudentId(stId);
                      const st = students.find((s) => s.id === stId);
                      if (st) {
                        setFormPayerOrReceiver(
                          `${st.fullName} (Tổ ${st.group} - ${st.code})`
                        );
                        setFormStudentGroupFilter(st.group);
                      }
                    }}
                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <option value="">
                      -- Chọn nhanh học sinh ({modalFilteredStudents.length} HS) --
                    </option>
                    {modalFilteredStudents.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.fullName} — Tổ {st.group} ({st.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-white font-bold shadow-xs transition-colors ${
                    formType === 'income'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {editingTx
                    ? 'Lưu Cập Nhật Phiếu'
                    : formType === 'income'
                    ? 'Lưu Phiếu Thu Quỹ Lớp'
                    : 'Lưu Phiếu Chi Quỹ Lớp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
