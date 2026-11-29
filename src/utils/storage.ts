import {
  Student,
  CriteriaCategory,
  CriteriaItem,
  DailyLogEntry,
  ManualScoreAdjustment,
  ClassConfig,
  NotificationRecord,
  AccessCodesConfig,
  DelegatedUser,
  ScheduledActivity,
  HomeroomClass,
  FinanceTransaction,
} from '../types';
import { DEFAULT_CRITERIA_CATEGORIES, DEFAULT_CRITERIA_ITEMS } from '../data/defaultCriteria';
import { DEFAULT_STUDENTS } from '../data/defaultStudents';
import {
  DEFAULT_CLASS_CONFIG,
  DEFAULT_DAILY_LOGS,
  DEFAULT_MANUAL_ADJUSTMENTS,
} from '../data/defaultLogs';

export const DEFAULT_ACCESS_CODES: AccessCodesConfig = {
  teacher: 'CN230876',
  team1: 'TO1_2025',
  team2: 'TO2_2025',
  team3: 'TO3_2025',
  team4: 'TO4_2025',
  monitor: 'BCS_2025',
  treasurer: 'TQ_2025',
};

export const DEFAULT_DELEGATED_USERS: DelegatedUser[] = [
  {
    id: 'del_math_01',
    name: 'Thầy Nguyễn Hữu Hoàng',
    title: 'Giáo viên bộ môn Toán',
    accessCode: 'UQ_TOAN10',
    isActive: true,
    notes: 'Phụ trách ghi nhận nề nếp, phát biểu và chấm điểm tốt tiết Toán',
    createdAt: '2026-09-05T08:00:00.000Z',
    delegatedBy: 'Bồ Công Lâm (GVCN)',
    permissions: {
      canLogDaily: true,
      canEditLogs: true,
      canDeleteLogs: false,
      canAdjustScores: false,
      canSendNotice: true,
      canManageSchedule: true,
      groupScope: 'all',
    },
  },
  {
    id: 'del_giamthi_02',
    name: 'Cô Phạm Thị Mai Nga',
    title: 'Cán bộ Giám thị Khối 10',
    accessCode: 'UQ_GTK10',
    isActive: true,
    notes: 'Kiểm tra trật tự, tác phong, đồng phục và chuyên cần',
    createdAt: '2026-09-05T08:00:00.000Z',
    delegatedBy: 'Bồ Công Lâm (GVCN)',
    permissions: {
      canLogDaily: true,
      canEditLogs: true,
      canDeleteLogs: true,
      canAdjustScores: true,
      canSendNotice: true,
      canManageSchedule: true,
      groupScope: 'all',
    },
  },
];

export const DEFAULT_SCHEDULED_ACTIVITIES: ScheduledActivity[] = [
  // LỊCH HẰNG NGÀY (DAILY)
  {
    id: 'sched_daily_01',
    title: 'Trực nhật vệ sinh lớp học & tưới bồn hoa hành lang',
    description: 'Quét lớp, lau bảng, đổ rác, sắp xếp bàn ghế ngay ngắn và tưới cây bồn hoa trước giờ truy bài sáng.',
    frequency: 'daily',
    category: 'cleaning',
    dayOfWeek: 'Monday',
    timeSlot: '06:35 - 06:50',
    session: 'morning',
    assignedScope: 'group',
    assignedGroup: 1,
    status: 'completed',
    priority: 'normal',
    autoRemind: true,
    reminderCount: 1,
    lastRemindedAt: '2026-10-26T06:15:00.000Z',
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-05T07:00:00.000Z',
  },
  {
    id: 'sched_daily_02',
    title: 'Kiểm tra sĩ số, đồng phục & phù hiệu đầu giờ',
    description: 'Tổ trưởng 4 tổ kiểm tra tác phong, khăn quàng/phù hiệu, giày dép và điểm danh sĩ số báo cáo Lớp trưởng.',
    frequency: 'daily',
    category: 'discipline',
    dayOfWeek: 'All',
    timeSlot: '06:50 - 07:00',
    session: 'morning',
    assignedScope: 'officers',
    status: 'in_progress',
    priority: 'high',
    autoRemind: true,
    reminderCount: 2,
    lastRemindedAt: '2026-10-27T06:30:00.000Z',
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-05T07:10:00.000Z',
  },
  {
    id: 'sched_daily_03',
    title: 'Truy bài đầu giờ & kiểm tra bài tập về nhà',
    description: 'Lớp phó học tập phối hợp các Tổ trưởng kiểm tra việc chuẩn bị bài cũ và hoàn thành BTVN của các thành viên.',
    frequency: 'daily',
    category: 'academic',
    dayOfWeek: 'Tuesday',
    timeSlot: '06:50 - 07:00',
    session: 'morning',
    assignedScope: 'group',
    assignedGroup: 2,
    status: 'pending',
    priority: 'high',
    autoRemind: true,
    reminderCount: 0,
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-05T07:15:00.000Z',
  },
  {
    id: 'sched_daily_04',
    title: 'Khóa cửa sổ, tắt quạt, điện & vệ sinh cuối buổi chiều',
    description: 'Kiểm tra ngăn bàn, tắt toàn bộ thiết bị điện, đóng cửa sổ phòng học sau tiết 5 buổi chiều.',
    frequency: 'daily',
    category: 'cleaning',
    dayOfWeek: 'Wednesday',
    timeSlot: '16:30 - 16:45',
    session: 'afternoon',
    assignedScope: 'group',
    assignedGroup: 3,
    status: 'pending',
    priority: 'normal',
    autoRemind: true,
    reminderCount: 0,
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-05T07:20:00.000Z',
  },

  // LỊCH HẰNG TUẦN (WEEKLY)
  {
    id: 'sched_weekly_01',
    title: 'Chào cờ đầu tuần & xếp hàng tập trung sân trường',
    description: 'Toàn lớp mặc đồng phục lễ phục đúng quy định, mang ghế chào cờ, tập trung đúng vị trí trước 06:45.',
    frequency: 'weekly',
    category: 'discipline',
    dayOfWeek: 'Monday',
    week: 8,
    timeSlot: '06:45 - 07:45 (Tiết 1)',
    session: 'morning',
    assignedScope: 'all',
    status: 'completed',
    priority: 'high',
    autoRemind: true,
    reminderCount: 1,
    lastRemindedAt: '2026-10-25T19:30:00.000Z',
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-06T08:00:00.000Z',
  },
  {
    id: 'sched_weekly_02',
    title: 'Chốt sổ nhật ký thi đua 4 Tổ & tổng hợp điểm tuần',
    description: 'Các Tổ trưởng hoàn tất nhập liệu vi phạm/tuyên dương trên hệ thống trước 17:00 Thứ Sáu để GVCN duyệt bảng điểm.',
    frequency: 'weekly',
    category: 'meeting',
    dayOfWeek: 'Friday',
    week: 8,
    timeSlot: '16:30 - 17:30',
    session: 'afternoon',
    assignedScope: 'officers',
    status: 'pending',
    priority: 'urgent',
    autoRemind: true,
    reminderCount: 1,
    lastRemindedAt: '2026-10-29T14:00:00.000Z',
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-06T08:30:00.000Z',
  },
  {
    id: 'sched_weekly_03',
    title: 'Tiết Sinh hoạt lớp cuối tuần & gửi phiếu báo cáo Phụ huynh',
    description: 'Tổng kết thi đua tuần, tuyên dương học sinh xuất sắc, nhắc nhở tồn tại và xuất phiếu PDF gửi Zalo cho phụ huynh.',
    frequency: 'weekly',
    category: 'meeting',
    dayOfWeek: 'Saturday',
    week: 8,
    timeSlot: '10:30 - 11:15 (Tiết 5)',
    session: 'morning',
    assignedScope: 'all',
    status: 'pending',
    priority: 'high',
    autoRemind: true,
    reminderCount: 0,
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-06T09:00:00.000Z',
  },
  {
    id: 'sched_weekly_04',
    title: 'Tổng vệ sinh khu vực tự quản & chăm sóc công trình thanh niên',
    description: 'Tổ trực tuần nhổ cỏ, quét dọn hành lang, lau cửa kính phòng học và khu vực cầu thang tầng 2.',
    frequency: 'weekly',
    category: 'cleaning',
    dayOfWeek: 'Saturday',
    week: 8,
    timeSlot: '11:15 - 11:35',
    session: 'morning',
    assignedScope: 'group',
    assignedGroup: 4,
    status: 'pending',
    priority: 'normal',
    autoRemind: true,
    reminderCount: 0,
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-06T09:15:00.000Z',
  },

  // LỊCH HẰNG THÁNG (MONTHLY)
  {
    id: 'sched_monthly_01',
    title: 'Sinh hoạt chủ điểm tháng & Diễn đàn Xây dựng tình bạn đẹp',
    description: 'Bí thư Chi đoàn và Ban cán sự chuẩn bị slide thuyết trình, câu hỏi đố vui và tiết mục văn nghệ sinh hoạt chuyên đề tháng.',
    frequency: 'monthly',
    category: 'movement',
    dayOfMonth: 15,
    month: 11,
    timeSlot: '07:30 - 09:00',
    session: 'morning',
    assignedScope: 'all',
    status: 'in_progress',
    priority: 'high',
    autoRemind: true,
    reminderCount: 1,
    lastRemindedAt: '2026-10-28T08:00:00.000Z',
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-10T08:00:00.000Z',
  },
  {
    id: 'sched_monthly_02',
    title: 'Đánh giá xếp loại hạnh kiểm tháng & Bình bầu Tổ Cờ Đỏ',
    description: 'Tổng hợp điểm tích lũy 4 tuần trong tháng, xét khen thưởng Tổ dẫn đầu và lập danh sách học sinh tiến bộ.',
    frequency: 'monthly',
    category: 'meeting',
    dayOfMonth: 28,
    month: 11,
    timeSlot: '10:30 - 11:30',
    session: 'morning',
    assignedScope: 'officers',
    status: 'pending',
    priority: 'urgent',
    autoRemind: true,
    reminderCount: 0,
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-10T08:30:00.000Z',
  },
  {
    id: 'sched_monthly_03',
    title: 'Phong trào Kế hoạch nhỏ & Thu gom giấy vụn gây quỹ Đoàn',
    description: 'Mỗi tổ thu gom sách báo cũ, vỏ lon phân loại tại góc lớp để nộp về Văn phòng Đoàn trường.',
    frequency: 'monthly',
    category: 'movement',
    dayOfMonth: 25,
    month: 11,
    timeSlot: '14:00 - 16:00',
    session: 'afternoon',
    assignedScope: 'all',
    status: 'pending',
    priority: 'normal',
    autoRemind: true,
    reminderCount: 0,
    createdBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-10T09:00:00.000Z',
  },
];

export const DEFAULT_HOMEROOM_CLASSES: HomeroomClass[] = [
  {
    id: 'class_10a3',
    className: 'Lớp 10A3',
    grade: '10',
    academicYear: '2026 - 2027',
    schoolName: 'Trường THPT Huỳnh Tấn Phát',
    homeroomTeacher: 'Bồ Công Lâm',
    teacherEmail: 'tdtt.htp@gmail.com',
    teacherPhone: '09845119015',
    accessCodes: {
      teacher: 'CN230876',
      team1: 'TO1_2025',
      team2: 'TO2_2025',
      team3: 'TO3_2025',
      team4: 'TO4_2025',
      monitor: 'BCS_2025',
      treasurer: 'TQ_2025',
    },
    officers: {
      monitorName: 'Lý Quỳnh Nga',
      viceAcademicName: 'Trần Thị Mai Anh',
      viceLaborName: 'Tạ Minh Triết',
      redFlagName: 'Đỗ Hà My',
      treasurerName: 'Phạm Ngọc Diệp',
      team1LeaderName: 'Nguyễn Văn An',
      team2LeaderName: 'Đặng Tuấn Kiệt',
      team3LeaderName: 'Hồ Bảo Trâm',
      team4LeaderName: 'Vũ Quốc Anh',
    },
    studentCount: 36,
    isActive: true,
    createdAt: '2026-09-05T07:00:00.000Z',
  },
  {
    id: 'class_10a1',
    className: 'Lớp 10A1',
    grade: '10',
    academicYear: '2026 - 2027',
    schoolName: 'Trường THPT Huỳnh Tấn Phát',
    homeroomTeacher: 'Trần Minh Đức',
    teacherEmail: 'duc.tm@huynhtanphat.edu.vn',
    teacherPhone: '0912345678',
    accessCodes: {
      teacher: 'CN_10A1',
      team1: 'TO1_10A1',
      team2: 'TO2_10A1',
      team3: 'TO3_10A1',
      team4: 'TO4_10A1',
      monitor: 'BCS_10A1',
      treasurer: 'TQ_10A1',
    },
    officers: {
      monitorName: 'Lê Quang Vinh',
      viceAcademicName: 'Nguyễn Hà Phương',
      viceLaborName: 'Trần Quốc Khánh',
      redFlagName: 'Hoàng Minh Anh',
      treasurerName: 'Nguyễn Hà Phương',
      team1LeaderName: 'Phan Thanh Tùng',
      team2LeaderName: 'Vũ Ngọc Mai',
      team3LeaderName: 'Đỗ Hoàng Long',
      team4LeaderName: 'Huỳnh Thảo Vy',
    },
    studentCount: 42,
    isActive: true,
    createdAt: '2026-09-05T07:10:00.000Z',
  },
  {
    id: 'class_11a2',
    className: 'Lớp 11A2',
    grade: '11',
    academicYear: '2026 - 2027',
    schoolName: 'Trường THPT Huỳnh Tấn Phát',
    homeroomTeacher: 'Lê Thị Thu Hằng',
    teacherEmail: 'hang.ltt@huynhtanphat.edu.vn',
    teacherPhone: '0987654321',
    accessCodes: {
      teacher: 'CN_11A2',
      team1: 'TO1_11A2',
      team2: 'TO2_11A2',
      team3: 'TO3_11A2',
      team4: 'TO4_11A2',
      monitor: 'BCS_11A2',
      treasurer: 'TQ_11A2',
    },
    officers: {
      monitorName: 'Phạm Minh Quân',
      viceAcademicName: 'Đinh Ngọc Ánh',
      viceLaborName: 'Nguyễn Tiến Đạt',
      redFlagName: 'Lý Bảo Ngọc',
      treasurerName: 'Đinh Ngọc Ánh',
      team1LeaderName: 'Trương Gia Bảo',
      team2LeaderName: 'Hồ Thanh Trúc',
      team3LeaderName: 'Châu Minh Hiếu',
      team4LeaderName: 'Dương Khánh Linh',
    },
    studentCount: 40,
    isActive: true,
    createdAt: '2026-09-05T07:20:00.000Z',
  },
];

const LEGACY_FAKE_NAMES = new Set([
  'Nguyễn Minh Khôi',
  'Trần Ngọc Bảo Trân',
  'Lê Hoàng Nam',
  'Phạm Gia Huy',
  'Võ Thị Mỹ Duyên',
  'Bùi Quốc Bảo',
  'Ngô Thanh Thảo',
]);

export function reconcileHomeroomClassesWithStudents(
  classes: HomeroomClass[],
  allStudents: Student[]
): { classes: HomeroomClass[]; changedClasses: HomeroomClass[] } {
  const changedClasses: HomeroomClass[] = [];

  const nextClasses = classes.map((cls) => {
    const classStudents = allStudents.filter(
      (s) => (s.className || 'Lớp 10A3') === cls.className
    );
    if (classStudents.length === 0) return cls;

    const isStudentInClass = (name?: string) =>
      Boolean(
        name &&
          name !== 'Chưa chỉ định' &&
          classStudents.some(
            (s) => s.fullName.toLowerCase() === name.trim().toLowerCase()
          )
      );

    const roleMonitor = classStudents.find((s) => s.role === 'Lớp trưởng');
    const roleViceAcademic = classStudents.find((s) => s.role === 'Lớp phó học tập');
    const roleViceLabor = classStudents.find((s) => s.role === 'Lớp phó lao động');
    const roleRedFlag = classStudents.find((s) => s.role === 'Cán sự cờ đỏ');
    const roleTreasurer = classStudents.find((s) => s.role === 'Thủ quỹ');
    const roleTeam1 = classStudents.find((s) => s.group === 1 && s.role === 'Tổ trưởng');
    const roleTeam2 = classStudents.find((s) => s.group === 2 && s.role === 'Tổ trưởng');
    const roleTeam3 = classStudents.find((s) => s.group === 3 && s.role === 'Tổ trưởng');
    const roleTeam4 = classStudents.find((s) => s.group === 4 && s.role === 'Tổ trưởng');

    const resolveOfficer = (roleStudent: Student | undefined, currentName: string) => {
      if (roleStudent) return roleStudent.fullName;
      if (isStudentInClass(currentName)) return currentName.trim();
      return 'Chưa chỉ định';
    };

    // For Treasurer: allow either the student holding 'Thủ quỹ' OR a custom name typed from the keyboard,
    // but always replace legacy fake names (like 'Trần Ngọc Bảo Trân') or empty values with the actual 'Thủ quỹ' student
    const currentTreasurer = (cls.officers?.treasurerName || '').trim();
    let resolvedTreasurer = currentTreasurer;
    if (
      !currentTreasurer ||
      currentTreasurer === 'Chưa chỉ định' ||
      LEGACY_FAKE_NAMES.has(currentTreasurer)
    ) {
      resolvedTreasurer = roleTreasurer ? roleTreasurer.fullName : 'Chưa chỉ định';
    }

    const newOfficers = {
      monitorName: resolveOfficer(roleMonitor, cls.officers?.monitorName),
      viceAcademicName: resolveOfficer(roleViceAcademic, cls.officers?.viceAcademicName),
      viceLaborName: resolveOfficer(roleViceLabor, cls.officers?.viceLaborName),
      redFlagName: resolveOfficer(roleRedFlag, cls.officers?.redFlagName),
      treasurerName: resolvedTreasurer,
      team1LeaderName: resolveOfficer(roleTeam1, cls.officers?.team1LeaderName),
      team2LeaderName: resolveOfficer(roleTeam2, cls.officers?.team2LeaderName),
      team3LeaderName: resolveOfficer(roleTeam3, cls.officers?.team3LeaderName),
      team4LeaderName: resolveOfficer(roleTeam4, cls.officers?.team4LeaderName),
    };

    const hasChanged =
      newOfficers.monitorName !== cls.officers?.monitorName ||
      newOfficers.viceAcademicName !== cls.officers?.viceAcademicName ||
      newOfficers.viceLaborName !== cls.officers?.viceLaborName ||
      newOfficers.redFlagName !== cls.officers?.redFlagName ||
      newOfficers.treasurerName !== cls.officers?.treasurerName ||
      newOfficers.team1LeaderName !== cls.officers?.team1LeaderName ||
      newOfficers.team2LeaderName !== cls.officers?.team2LeaderName ||
      newOfficers.team3LeaderName !== cls.officers?.team3LeaderName ||
      newOfficers.team4LeaderName !== cls.officers?.team4LeaderName;

    if (!hasChanged) return cls;

    const updated: HomeroomClass = {
      ...cls,
      officers: newOfficers,
    };
    changedClasses.push(updated);
    return updated;
  });

  return { classes: nextClasses, changedClasses };
}

export function reconcileFinanceTransactionsWithStudents(
  transactions: FinanceTransaction[]
): { transactions: FinanceTransaction[]; changedTransactions: FinanceTransaction[] } {
  const changedTransactions: FinanceTransaction[] = [];
  const nextTransactions = transactions.map((tx) => {
    let recordedBy = tx.recordedBy;
    let payerOrReceiver = tx.payerOrReceiver;

    if (recordedBy === 'Trần Ngọc Bảo Trân (Thủ quỹ 10A3)') {
      recordedBy = 'Phạm Ngọc Diệp (Thủ quỹ 10A3)';
    }
    if (payerOrReceiver === 'Lê Hoàng Nam (Lớp phó lao động)') {
      payerOrReceiver = 'Tạ Minh Triết (Lớp phó lao động)';
    }
    if (payerOrReceiver === 'Đặng Tuấn Kiệt (Tổ trưởng Tổ 1)') {
      payerOrReceiver = 'Nguyễn Văn An (Tổ trưởng Tổ 1)';
    }

    if (recordedBy !== tx.recordedBy || payerOrReceiver !== tx.payerOrReceiver) {
      const updated = { ...tx, recordedBy, payerOrReceiver };
      changedTransactions.push(updated);
      return updated;
    }
    return tx;
  });

  return { transactions: nextTransactions, changedTransactions };
}

export const DEFAULT_FINANCE_TRANSACTIONS: FinanceTransaction[] = [
  {
    id: 'fin_10a3_01',
    className: 'Lớp 10A3',
    type: 'income',
    amount: 3600000,
    category: 'Initial_Fund',
    title: 'Thu quỹ lớp Học kỳ I (36 học sinh x 100.000đ)',
    description: '4 Tổ trưởng thu đủ 100% học sinh trong lớp và bàn giao cho Thủ quỹ.',
    date: '2026-09-12',
    week: 2,
    semester: 1,
    payerOrReceiver: 'Tập thể 36 học sinh Lớp 10A3',
    group: 'all',
    paymentMethod: 'cash',
    voucherCode: 'PT-001',
    recordedBy: 'Phạm Ngọc Diệp (Thủ quỹ 10A3)',
    approvedBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-09-12T09:00:00.000Z',
  },
  {
    id: 'fin_10a3_02',
    className: 'Lớp 10A3',
    type: 'income',
    amount: 300000,
    category: 'Award_Bonus',
    title: 'Tiền thưởng Nhất thi đua tháng 10 của Đoàn trường',
    description: 'Đoàn trường khen thưởng tập thể lớp dẫn đầu nề nếp và học tập.',
    date: '2026-10-26',
    week: 7,
    semester: 1,
    payerOrReceiver: 'BCH Đoàn Trường THPT Huỳnh Tấn Phát',
    group: 'all',
    paymentMethod: 'cash',
    voucherCode: 'PT-002',
    recordedBy: 'Phạm Ngọc Diệp (Thủ quỹ 10A3)',
    approvedBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-10-26T10:30:00.000Z',
  },
  {
    id: 'fin_10a3_03',
    className: 'Lớp 10A3',
    type: 'income',
    amount: 180000,
    category: 'Scrap_Plan',
    title: 'Thu phong trào Kế hoạch nhỏ & thu gom giấy vụn đợt 1',
    description: 'Bán giấy báo cũ, vỏ lon của 4 tổ đóng góp xây dựng quỹ lớp.',
    date: '2026-10-28',
    week: 8,
    semester: 1,
    payerOrReceiver: '4 Tổ (Tổ 1, Tổ 2, Tổ 3, Tổ 4)',
    group: 'all',
    paymentMethod: 'cash',
    voucherCode: 'PT-003',
    recordedBy: 'Phạm Ngọc Diệp (Thủ quỹ 10A3)',
    approvedBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-10-28T16:15:00.000Z',
  },
  {
    id: 'fin_10a3_04',
    className: 'Lớp 10A3',
    type: 'expense',
    amount: 540000,
    category: 'Photocopy_Study',
    title: 'Chi photo đề cương ôn tập kiểm tra giữa kỳ I (6 môn)',
    description: '36 bộ đề cương Toán, Lý, Hóa, Anh, Văn, Sử (15.000đ/bộ).',
    date: '2026-10-20',
    week: 7,
    semester: 1,
    payerOrReceiver: 'Tiệm Photocopy Minh Trí',
    group: 'all',
    paymentMethod: 'transfer',
    voucherCode: 'PC-001',
    recordedBy: 'Phạm Ngọc Diệp (Thủ quỹ 10A3)',
    approvedBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-10-20T14:20:00.000Z',
  },
  {
    id: 'fin_10a3_05',
    className: 'Lớp 10A3',
    type: 'expense',
    amount: 285000,
    category: 'Class_Cleaning',
    title: 'Mua nước uống tinh khiết tháng 10, chổi quét lớp & khăn lau bảng',
    description: '15 bình nước uống 20L + 3 cây chổi cỏ + 2 hộp phấn không bụi.',
    date: '2026-10-24',
    week: 7,
    semester: 1,
    payerOrReceiver: 'Tạ Minh Triết (Lớp phó lao động)',
    group: 'all',
    paymentMethod: 'cash',
    voucherCode: 'PC-002',
    recordedBy: 'Phạm Ngọc Diệp (Thủ quỹ 10A3)',
    approvedBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-10-24T11:10:00.000Z',
  },
  {
    id: 'fin_10a3_06',
    className: 'Lớp 10A3',
    type: 'expense',
    amount: 250000,
    category: 'Reward_Students',
    title: 'Thưởng Tổ 1 đạt Cờ đầu tuần 8 & 5 học sinh điểm thi đua cao nhất',
    description: '10 cuốn tập + bút bi khen thưởng tiết Sinh hoạt lớp cuối tuần.',
    date: '2026-10-31',
    week: 8,
    semester: 1,
    payerOrReceiver: 'Nguyễn Văn An (Tổ trưởng Tổ 1)',
    group: 1,
    paymentMethod: 'cash',
    voucherCode: 'PC-003',
    recordedBy: 'Phạm Ngọc Diệp (Thủ quỹ 10A3)',
    approvedBy: 'Bồ Công Lâm (GVCN)',
    createdAt: '2026-10-31T10:45:00.000Z',
  },
  {
    id: 'fin_10a1_01',
    className: 'Lớp 10A1',
    type: 'income',
    amount: 4200000,
    category: 'Initial_Fund',
    title: 'Thu quỹ lớp Học kỳ I Lớp 10A1 (42 học sinh x 100.000đ)',
    description: 'Thu đủ 42 học sinh theo danh sách lớp 10A1.',
    date: '2026-09-14',
    week: 2,
    semester: 1,
    payerOrReceiver: 'Tập thể 42 học sinh Lớp 10A1',
    group: 'all',
    paymentMethod: 'cash',
    voucherCode: 'PT-001',
    recordedBy: 'Nguyễn Hà Phương (Thủ quỹ 10A1)',
    approvedBy: 'Trần Minh Đức (GVCN)',
    createdAt: '2026-09-14T08:30:00.000Z',
  },
];

const STORAGE_KEYS = {
  STUDENTS: 'thidua_students_v1',
  CATEGORIES: 'thidua_categories_v1',
  CRITERIA: 'thidua_criteria_v1',
  LOGS: 'thidua_logs_v1',
  ADJUSTMENTS: 'thidua_adjustments_v1',
  CONFIG: 'thidua_config_v1',
  NOTIFICATIONS: 'thidua_notifications_v1',
  ACCESS_CODES: 'thidua_access_codes_v1',
  DELEGATED_USERS: 'thidua_delegated_users_v1',
  SCHEDULED_ACTIVITIES: 'thidua_scheduled_activities_v1',
  HOMEROOM_CLASSES: 'thidua_homeroom_classes_v1',
  FINANCE_TRANSACTIONS: 'thidua_finance_transactions_v1',
};

export function loadStoredData() {
  try {
    const students = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    const categories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    const criteria = localStorage.getItem(STORAGE_KEYS.CRITERIA);
    const logs = localStorage.getItem(STORAGE_KEYS.LOGS);
    const adjustments = localStorage.getItem(STORAGE_KEYS.ADJUSTMENTS);
    const config = localStorage.getItem(STORAGE_KEYS.CONFIG);
    const notifications = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const accessCodes = localStorage.getItem(STORAGE_KEYS.ACCESS_CODES);
    const delegatedUsers = localStorage.getItem(STORAGE_KEYS.DELEGATED_USERS);
    const scheduledActivities = localStorage.getItem(STORAGE_KEYS.SCHEDULED_ACTIVITIES);
    const homeroomClasses = localStorage.getItem(STORAGE_KEYS.HOMEROOM_CLASSES);
    const financeTransactions = localStorage.getItem(STORAGE_KEYS.FINANCE_TRANSACTIONS);

    let parsedAccessCodes = accessCodes
      ? (JSON.parse(accessCodes) as AccessCodesConfig)
      : DEFAULT_ACCESS_CODES;

    // Ensure teacher code defaults to CN230876 if it was GVCN2025 and treasurer defaults to TQ_2025
    if (!parsedAccessCodes || parsedAccessCodes.teacher === 'GVCN2025') {
      parsedAccessCodes = { ...DEFAULT_ACCESS_CODES, ...(parsedAccessCodes || {}), teacher: 'CN230876' };
    }
    if (!parsedAccessCodes.treasurer) {
      parsedAccessCodes = { ...parsedAccessCodes, treasurer: 'TQ_2025' };
    }

    const parsedStudents: Student[] = students
      ? (JSON.parse(students) as Student[])
      : DEFAULT_STUDENTS;

    // Ensure hs_04 (Phạm Ngọc Diệp) in stored students has role 'Thủ quỹ' if no student in Lớp 10A3 holds 'Thủ quỹ'
    const has10A3Treasurer = parsedStudents.some(
      (s) => (s.className || 'Lớp 10A3') === 'Lớp 10A3' && s.role === 'Thủ quỹ'
    );
    const normalizedStudents = has10A3Treasurer
      ? parsedStudents
      : parsedStudents.map((s) =>
          s.id === 'hs_04' && s.role === 'Học sinh' ? { ...s, role: 'Thủ quỹ' as const } : s
        );

    const rawHomeroomClasses = homeroomClasses
      ? (JSON.parse(homeroomClasses) as HomeroomClass[])
      : DEFAULT_HOMEROOM_CLASSES;
    const { classes: reconciledClasses } = reconcileHomeroomClassesWithStudents(
      rawHomeroomClasses,
      normalizedStudents
    );

    const rawFinance = financeTransactions
      ? (JSON.parse(financeTransactions) as FinanceTransaction[])
      : DEFAULT_FINANCE_TRANSACTIONS;
    const { transactions: reconciledFinance } = reconcileFinanceTransactionsWithStudents(rawFinance);

    return {
      students: normalizedStudents,
      categories: categories
        ? (JSON.parse(categories) as CriteriaCategory[])
        : DEFAULT_CRITERIA_CATEGORIES,
      criteria: criteria ? (JSON.parse(criteria) as CriteriaItem[]) : DEFAULT_CRITERIA_ITEMS,
      logs: logs ? (JSON.parse(logs) as DailyLogEntry[]) : DEFAULT_DAILY_LOGS,
      adjustments: adjustments
        ? (JSON.parse(adjustments) as ManualScoreAdjustment[])
        : DEFAULT_MANUAL_ADJUSTMENTS,
      config: config ? (JSON.parse(config) as ClassConfig) : DEFAULT_CLASS_CONFIG,
      notifications: notifications
        ? (JSON.parse(notifications) as NotificationRecord[])
        : [],
      accessCodes: parsedAccessCodes,
      delegatedUsers: delegatedUsers
        ? (JSON.parse(delegatedUsers) as DelegatedUser[])
        : DEFAULT_DELEGATED_USERS,
      scheduledActivities: scheduledActivities
        ? (JSON.parse(scheduledActivities) as ScheduledActivity[])
        : DEFAULT_SCHEDULED_ACTIVITIES,
      homeroomClasses: reconciledClasses,
      financeTransactions: reconciledFinance,
    };
  } catch (err) {
    console.error('Error loading data from localStorage, fallback to defaults:', err);
    return {
      students: DEFAULT_STUDENTS,
      categories: DEFAULT_CRITERIA_CATEGORIES,
      criteria: DEFAULT_CRITERIA_ITEMS,
      logs: DEFAULT_DAILY_LOGS,
      adjustments: DEFAULT_MANUAL_ADJUSTMENTS,
      config: DEFAULT_CLASS_CONFIG,
      notifications: [],
      accessCodes: DEFAULT_ACCESS_CODES,
      delegatedUsers: DEFAULT_DELEGATED_USERS,
      scheduledActivities: DEFAULT_SCHEDULED_ACTIVITIES,
      homeroomClasses: DEFAULT_HOMEROOM_CLASSES,
      financeTransactions: DEFAULT_FINANCE_TRANSACTIONS,
    };
  }
}

export function saveToStorage<T>(key: keyof typeof STORAGE_KEYS, data: T) {
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(data));
  } catch (err) {
    console.error(`Failed to save ${key} to localStorage:`, err);
  }
}

export function exportFullBackupJSON() {
  const data = loadStoredData();
  const backupObject = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    ...data,
  };
  const blob = new Blob([JSON.stringify(backupObject, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup_thidua_${data.config.className}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function resetAllToDefaults() {
  localStorage.clear();
  return {
    students: DEFAULT_STUDENTS,
    categories: DEFAULT_CRITERIA_CATEGORIES,
    criteria: DEFAULT_CRITERIA_ITEMS,
    logs: DEFAULT_DAILY_LOGS,
    adjustments: DEFAULT_MANUAL_ADJUSTMENTS,
    config: DEFAULT_CLASS_CONFIG,
    notifications: [],
    accessCodes: DEFAULT_ACCESS_CODES,
    delegatedUsers: DEFAULT_DELEGATED_USERS,
    scheduledActivities: DEFAULT_SCHEDULED_ACTIVITIES,
    homeroomClasses: DEFAULT_HOMEROOM_CLASSES,
    financeTransactions: DEFAULT_FINANCE_TRANSACTIONS,
  };
}
