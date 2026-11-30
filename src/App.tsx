import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Student,
  CriteriaCategory,
  CriteriaItem,
  DailyLogEntry,
  ManualScoreAdjustment,
  ClassConfig,
  NotificationRecord,
  CurrentUser,
  AccessCodesConfig,
  GroupNumber,
  DelegatedUser,
  ScheduledActivity,
  HomeroomClass,
  FinanceTransaction,
} from './types';
import {
  loadStoredData,
  saveToStorage,
  subscribeToCrossTabSync,
  reconcileHomeroomClassesWithStudents,
  reconcileFinanceTransactionsWithStudents,
  DEFAULT_ACCESS_CODES,
  DEFAULT_DELEGATED_USERS,
  DEFAULT_SCHEDULED_ACTIVITIES,
  DEFAULT_HOMEROOM_CLASSES,
  DEFAULT_FINANCE_TRANSACTIONS,
} from './utils/storage';
import {
  calculateStudentWeeklyScores,
  calculateGroupSummaries,
} from './utils/scoring';
import {
  initializeCloudDatabaseIfNeeded,
  subscribeToStudents,
  subscribeToDailyLogs,
  subscribeToAdjustments,
  subscribeToCriteriaItems,
  subscribeToCategories,
  subscribeToClassConfig,
  subscribeToAccessCodes,
  subscribeToNotifications,
  subscribeToDelegatedUsers,
  subscribeToScheduledActivities,
  subscribeToHomeroomClasses,
  subscribeToFinanceTransactions,
  cloudSaveStudent,
  cloudDeleteStudent,
  cloudBatchDeleteStudents,
  cloudBatchSaveStudents,
  cloudSaveDailyLog,
  cloudDeleteDailyLog,
  cloudSaveManualAdjustment,
  cloudDeleteManualAdjustment,
  cloudSaveClassConfig,
  cloudSaveAccessCodes,
  cloudSaveCriteriaItems,
  cloudSaveCategories,
  cloudSaveNotification,
  cloudSaveDelegatedUser,
  cloudDeleteDelegatedUser,
  cloudSaveScheduledActivity,
  cloudBatchSaveScheduledActivities,
  cloudDeleteScheduledActivity,
  cloudBatchDeleteScheduledActivities,
  cloudSaveHomeroomClass,
  cloudDeleteHomeroomClass,
  cloudSaveFinanceTransaction,
  cloudBatchSaveFinanceTransactions,
  cloudDeleteFinanceTransaction,
  cloudBatchDeleteFinanceTransactions,
  cloudBatchSaveFinanceReportSummaries,
  FinanceReportSummary,
} from './services/cloudSync';
import { auth, onAuthStateChanged, SUPER_ADMIN_EMAIL } from './firebase';
import { HeaderNav } from './components/HeaderNav';
import { DashboardOverview } from './components/DashboardOverview';
import { DailySessionSheet } from './components/DailySessionSheet';
import { EmulationRankingTable } from './components/EmulationRankingTable';
import { StudentManagementModal } from './components/StudentManagementModal';
import { CriteriaConfigModal } from './components/CriteriaConfigModal';
import { PrintWeeklyReport } from './components/PrintWeeklyReport';
import { ParentNotificationModal } from './components/ParentNotificationModal';
import { ClassSettingsModal } from './components/ClassSettingsModal';
import { BackupSyncModal } from './components/BackupSyncModal';
import { AccessCodeAuthModal, PendingRoleAuth } from './components/AccessCodeAuthModal';
import { ManageAccessCodesModal } from './components/ManageAccessCodesModal';
import { ActivityScheduleManager } from './components/ActivityScheduleManager';
import { SuperAdminMultiClassModal } from './components/SuperAdminMultiClassModal';
import { ClassFinanceManager } from './components/ClassFinanceManager';

export default function App() {
  // Load initial data from localStorage for instant boot
  const initial = useMemo(() => loadStoredData(), []);

  const [students, setStudents] = useState<Student[]>(initial.students);
  const [categories, setCategories] = useState<CriteriaCategory[]>(initial.categories);
  const [criteria, setCriteria] = useState<CriteriaItem[]>(initial.criteria);
  const [logs, setLogs] = useState<DailyLogEntry[]>(initial.logs);
  const [adjustments, setAdjustments] = useState<ManualScoreAdjustment[]>(initial.adjustments);
  const [config, setConfig] = useState<ClassConfig>(initial.config);
  const [notifications, setNotifications] = useState<NotificationRecord[]>(initial.notifications);
  const [accessCodes, setAccessCodes] = useState<AccessCodesConfig>(initial.accessCodes || DEFAULT_ACCESS_CODES);
  const [delegatedUsers, setDelegatedUsers] = useState<DelegatedUser[]>(initial.delegatedUsers || DEFAULT_DELEGATED_USERS);
  const [scheduledActivities, setScheduledActivities] = useState<ScheduledActivity[]>(
    initial.scheduledActivities || DEFAULT_SCHEDULED_ACTIVITIES
  );
  const [homeroomClasses, setHomeroomClasses] = useState<HomeroomClass[]>(
    initial.homeroomClasses || DEFAULT_HOMEROOM_CLASSES
  );
  const [financeTransactions, setFinanceTransactions] = useState<FinanceTransaction[]>(
    initial.financeTransactions || DEFAULT_FINANCE_TRANSACTIONS
  );
  const [financeSyncStatus, setFinanceSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('synced');
  const [lastFinanceSyncTime, setLastFinanceSyncTime] = useState<string>(() =>
    new Date().toLocaleTimeString('vi-VN')
  );
  const deletedFinanceIdsRef = useRef<Set<string>>(new Set());
  const pendingOrLocalFinanceMapRef = useRef<Map<string, FinanceTransaction>>(
    new Map(
      (initial.financeTransactions || []).map((tx) => [tx.id, tx])
    )
  );

  const [scheduleSyncStatus, setScheduleSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('synced');
  const [lastScheduleSyncTime, setLastScheduleSyncTime] = useState<string>(() =>
    new Date().toLocaleTimeString('vi-VN')
  );
  const deletedScheduleIdsRef = useRef<Set<string>>(new Set());
  const pendingOrLocalScheduleMapRef = useRef<Map<string, ScheduledActivity>>(
    new Map(
      (initial.scheduledActivities || DEFAULT_SCHEDULED_ACTIVITIES).map((act) => [act.id, act])
    )
  );

  // App navigation and current role: Mặc định mở ứng dụng là khoá phân quyền
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [currentUser, setCurrentUser] = useState<CurrentUser>({
    role: 'student',
    name: 'Học sinh / Phụ huynh',
    groupAccess: 'all',
    title: 'Chế độ xem tra cứu (Đã khoá quyền)',
  });

  // Role Authentication states
  const [pendingAuth, setPendingAuth] = useState<PendingRoleAuth | null>(null);
  const [isManageCodesOpen, setIsManageCodesOpen] = useState(false);
  const [isSuperAdminModalOpen, setIsSuperAdminModalOpen] = useState(false);

  // Other Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCriteriaOpen, setIsCriteriaOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [reportTargetStudentId, setReportTargetStudentId] = useState<string | undefined>(undefined);
  const [notificationTargetStudentId, setNotificationTargetStudentId] = useState<string | undefined>(undefined);

  // 1. Initialize Cloud Firestore and subscribe to real-time sync across devices
  useEffect(() => {
    // Check and seed initial data if Firestore database is empty
    initializeCloudDatabaseIfNeeded();

    // Listen to Firebase Google Auth state for Super Admin
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (
        firebaseUser &&
        firebaseUser.email &&
        firebaseUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
      ) {
        setCurrentUser({
          role: 'super_admin',
          name: firebaseUser.displayName || 'Super Admin',
          groupAccess: 'all',
          title: 'Super Admin',
        });
      }
    });

    // Setup real-time listeners for all collections
    const unsubStudents = subscribeToStudents((cloudStudents) => {
      if (cloudStudents && cloudStudents.length > 0) {
        const has10A3Treasurer = cloudStudents.some(
          (s) => (s.className || 'Lớp 10A3') === 'Lớp 10A3' && s.role === 'Thủ quỹ'
        );
        let normalized = cloudStudents;
        if (!has10A3Treasurer) {
          const hs04 = cloudStudents.find((s) => s.id === 'hs_04' && s.role === 'Học sinh');
          if (hs04) {
            const updatedHs04: Student = { ...hs04, role: 'Thủ quỹ' };
            normalized = cloudStudents.map((s) => (s.id === 'hs_04' ? updatedHs04 : s));
            cloudSaveStudent(updatedHs04).catch(console.error);
          }
        }
        setStudents(normalized);
        saveToStorage('STUDENTS', normalized);
      }
    });

    const unsubLogs = subscribeToDailyLogs((cloudLogs) => {
      setLogs(cloudLogs);
      saveToStorage('LOGS', cloudLogs);
    });

    const unsubAdjustments = subscribeToAdjustments((cloudAdjs) => {
      setAdjustments(cloudAdjs);
      saveToStorage('ADJUSTMENTS', cloudAdjs);
    });

    const unsubCriteria = subscribeToCriteriaItems((cloudCriteria) => {
      if (cloudCriteria && cloudCriteria.length > 0) {
        setCriteria(cloudCriteria);
        saveToStorage('CRITERIA', cloudCriteria);
      }
    });

    const unsubCategories = subscribeToCategories((cloudCats) => {
      if (cloudCats && cloudCats.length > 0) {
        setCategories(cloudCats);
        saveToStorage('CATEGORIES', cloudCats);
      }
    });

    const unsubConfig = subscribeToClassConfig((cloudConfig) => {
      if (cloudConfig) {
        setConfig(cloudConfig);
        saveToStorage('CONFIG', cloudConfig);
      }
    });

    const unsubCodes = subscribeToAccessCodes((cloudCodes) => {
      if (cloudCodes) {
        setAccessCodes(cloudCodes);
        saveToStorage('ACCESS_CODES', cloudCodes);
      }
    });

    const unsubNotifications = subscribeToNotifications((cloudNotifs) => {
      setNotifications(cloudNotifs);
      saveToStorage('NOTIFICATIONS', cloudNotifs);
    });

    const unsubDelegated = subscribeToDelegatedUsers((cloudDelegated) => {
      if (cloudDelegated && cloudDelegated.length > 0) {
        setDelegatedUsers(cloudDelegated);
        saveToStorage('DELEGATED_USERS', cloudDelegated);
      }
    });

    const unsubScheduled = subscribeToScheduledActivities((cloudScheduled, fromCache) => {
      if (cloudScheduled) {
        const cloudMap = new Map<string, ScheduledActivity>();
        for (const act of cloudScheduled) {
          if (act && act.id && !deletedScheduleIdsRef.current.has(act.id)) {
            cloudMap.set(act.id, act);
          }
        }

        // Load any local scheduled activities from localStorage if not deleted
        try {
          const rawLocal = localStorage.getItem('thidua_scheduled_activities_v1');
          if (rawLocal) {
            const parsedLocal = JSON.parse(rawLocal) as ScheduledActivity[];
            for (const lact of parsedLocal) {
              if (
                lact &&
                lact.id &&
                !deletedScheduleIdsRef.current.has(lact.id) &&
                !cloudMap.has(lact.id) &&
                !pendingOrLocalScheduleMapRef.current.has(lact.id)
              ) {
                pendingOrLocalScheduleMapRef.current.set(lact.id, lact);
              }
            }
          }
        } catch {
          // ignore parse error
        }

        // If both cloud and pending map are empty and not manually cleared, seed DEFAULT_SCHEDULED_ACTIVITIES
        if (
          cloudMap.size === 0 &&
          pendingOrLocalScheduleMapRef.current.size === 0 &&
          localStorage.getItem('thidua_schedule_manually_cleared_v1') !== 'true'
        ) {
          for (const defAct of DEFAULT_SCHEDULED_ACTIVITIES) {
            if (!deletedScheduleIdsRef.current.has(defAct.id)) {
              pendingOrLocalScheduleMapRef.current.set(defAct.id, defAct);
            }
          }
        }

        const toPushToCloud: ScheduledActivity[] = [];
        pendingOrLocalScheduleMapRef.current.forEach((localAct, localId) => {
          if (deletedScheduleIdsRef.current.has(localId)) {
            pendingOrLocalScheduleMapRef.current.delete(localId);
            return;
          }
          const cloudAct = cloudMap.get(localId);
          if (cloudAct) {
            const cloudTime = cloudAct.lastRemindedAt || cloudAct.createdAt || '';
            const localTime = localAct.lastRemindedAt || localAct.createdAt || '';
            const statusDiff = cloudAct.status !== localAct.status;
            if (localTime > cloudTime || statusDiff) {
              cloudMap.set(localId, localAct);
              toPushToCloud.push(localAct);
            } else if (!fromCache) {
              pendingOrLocalScheduleMapRef.current.delete(localId);
            }
          } else {
            // Not in Cloud yet — preserve local schedule item and push to Cloud immediately
            cloudMap.set(localId, localAct);
            toPushToCloud.push(localAct);
          }
        });

        const mergedList = Array.from(cloudMap.values());
        setScheduledActivities(mergedList);
        saveToStorage('SCHEDULED_ACTIVITIES', mergedList, false);
        setScheduleSyncStatus('synced');
        setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));

        if (toPushToCloud.length > 0) {
          cloudBatchSaveScheduledActivities(toPushToCloud).catch((err) => {
            console.error('Error pushing scheduled activities to Firestore:', err);
          });
        }
      }
    });

    const unsubHomeroomClasses = subscribeToHomeroomClasses((cloudClasses) => {
      if (cloudClasses && cloudClasses.length > 0) {
        setHomeroomClasses(cloudClasses);
        saveToStorage('HOMEROOM_CLASSES', cloudClasses);
      }
    });

    const unsubFinance = subscribeToFinanceTransactions((cloudFinance, fromCache) => {
      if (cloudFinance) {
        // 1. Strip any legacy sample transactions and delete them from Cloud
        const {
          transactions: cleanedCloud,
          changedTransactions,
          removedSampleIds,
        } = reconcileFinanceTransactionsWithStudents(cloudFinance);

        if (removedSampleIds.length > 0) {
          cloudBatchDeleteFinanceTransactions(removedSampleIds).catch(console.error);
        }

        // 2. Filter out locally deleted transaction IDs
        const cloudMap = new Map<string, FinanceTransaction>();
        for (const tx of cleanedCloud) {
          if (!deletedFinanceIdsRef.current.has(tx.id)) {
            cloudMap.set(tx.id, tx);
          }
        }

        // 3. Also load any latest localStorage transactions into pendingOrLocalFinanceMapRef if not deleted
        try {
          const rawLocal = localStorage.getItem('thidua_finance_transactions_v1');
          if (rawLocal) {
            const parsedLocal = JSON.parse(rawLocal) as FinanceTransaction[];
            const { transactions: cleanedLocal } =
              reconcileFinanceTransactionsWithStudents(parsedLocal);
            for (const ltx of cleanedLocal) {
              if (
                !deletedFinanceIdsRef.current.has(ltx.id) &&
                !cloudMap.has(ltx.id) &&
                !pendingOrLocalFinanceMapRef.current.has(ltx.id)
              ) {
                pendingOrLocalFinanceMapRef.current.set(ltx.id, ltx);
              }
            }
          }
        } catch {
          // ignore parse error
        }

        // 4. Reconcile pending/local transactions with Cloud snapshot
        // Note: Push unsynced local transactions unconditionally (do not wait for !fromCache because an empty server collection only fires onSnapshot once with fromCache=true)
        const toPushToCloud: FinanceTransaction[] = [];
        pendingOrLocalFinanceMapRef.current.forEach((localTx, localId) => {
          if (deletedFinanceIdsRef.current.has(localId)) {
            pendingOrLocalFinanceMapRef.current.delete(localId);
            return;
          }
          const cloudTx = cloudMap.get(localId);
          if (cloudTx) {
            const cloudTime = cloudTx.updatedAt || cloudTx.createdAt || '';
            const localTime = localTx.updatedAt || localTx.createdAt || '';
            if (localTime > cloudTime) {
              cloudMap.set(localId, localTx);
              toPushToCloud.push(localTx);
            } else if (!fromCache) {
              // Confirmed on Cloud server! Remove from pending map so future remote deletes work
              pendingOrLocalFinanceMapRef.current.delete(localId);
            }
          } else {
            // Not in Cloud yet — preserve local transaction and push to Cloud immediately
            cloudMap.set(localId, localTx);
            toPushToCloud.push(localTx);
          }
        });

        const mergedList = Array.from(cloudMap.values()).sort((a, b) => {
          if (a.date !== b.date) return a.date > b.date ? -1 : 1;
          return a.createdAt > b.createdAt ? -1 : 1;
        });

        setFinanceTransactions(mergedList);
        saveToStorage('FINANCE_TRANSACTIONS', mergedList, false);
        setFinanceSyncStatus('synced');
        setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));

        const allUpdatesToCloud = [...toPushToCloud, ...changedTransactions];
        if (allUpdatesToCloud.length > 0) {
          cloudBatchSaveFinanceTransactions(allUpdatesToCloud).catch(console.error);
        }
      }
    });

    // Instant cross-tab synchronization via BroadcastChannel & storage event
    const unsubCrossTab = subscribeToCrossTabSync((key, data) => {
      if (key === 'FINANCE_TRANSACTIONS' && Array.isArray(data)) {
        setFinanceTransactions(data as FinanceTransaction[]);
        setFinanceSyncStatus('synced');
        setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));
      } else if (key === 'SCHEDULED_ACTIVITIES' && Array.isArray(data)) {
        setScheduledActivities(data as ScheduledActivity[]);
        setScheduleSyncStatus('synced');
        setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));
      } else if (key === 'HOMEROOM_CLASSES' && Array.isArray(data)) {
        setHomeroomClasses(data as HomeroomClass[]);
      } else if (key === 'STUDENTS' && Array.isArray(data)) {
        setStudents(data as Student[]);
      } else if (key === 'LOGS' && Array.isArray(data)) {
        setLogs(data as DailyLogEntry[]);
      } else if (key === 'CONFIG' && data && typeof data === 'object') {
        setConfig(data as ClassConfig);
      } else if (key === 'ACCESS_CODES' && data && typeof data === 'object') {
        setAccessCodes(data as AccessCodesConfig);
      } else if (key === 'DELEGATED_USERS' && Array.isArray(data)) {
        setDelegatedUsers(data as DelegatedUser[]);
      }
    });

    return () => {
      unsubAuth();
      unsubStudents();
      unsubLogs();
      unsubAdjustments();
      unsubCriteria();
      unsubCategories();
      unsubConfig();
      unsubCodes();
      unsubNotifications();
      unsubDelegated();
      unsubScheduled();
      unsubHomeroomClasses();
      unsubFinance();
      unsubCrossTab();
    };
  }, []);

  // Reconcile Ban cán sự / Tổ trưởng / Thủ quỹ in homeroomClasses with actual students of each class
  useEffect(() => {
    if (homeroomClasses.length === 0 || students.length === 0) return;
    const { classes: reconciled, changedClasses } = reconcileHomeroomClassesWithStudents(
      homeroomClasses,
      students
    );
    if (changedClasses.length > 0) {
      setHomeroomClasses(reconciled);
      saveToStorage('HOMEROOM_CLASSES', reconciled);
      changedClasses.forEach((cls) => {
        cloudSaveHomeroomClass(cls).catch(console.error);
      });
    }
  }, [students, homeroomClasses]);

  // Helper to compute per-class FinanceReportSummary documents and push them to finance_reports in Firestore
  const computeFinanceReportSummaries = useMemo((): FinanceReportSummary[] => {
    const nowIso = new Date().toISOString();
    return homeroomClasses.map((cls) => {
      const classTxs = financeTransactions.filter(
        (t) => (t.className || 'Lớp 10A3') === cls.className
      );
      let totalIncome = 0;
      let totalExpense = 0;
      let incomeCount = 0;
      let expenseCount = 0;
      for (const tx of classTxs) {
        if (tx.type === 'income') {
          totalIncome += Number(tx.amount) || 0;
          incomeCount += 1;
        } else {
          totalExpense += Number(tx.amount) || 0;
          expenseCount += 1;
        }
      }
      const classSt = students.filter(
        (s) => (s.className || 'Lớp 10A3') === cls.className
      );
      const treasurerSt = classSt.find((s) => s.role === 'Thủ quỹ');
      const monitorSt = classSt.find((s) => s.role === 'Lớp trưởng');

      return {
        id: cls.id || `report_${cls.className.replace(/\s+/g, '_').toLowerCase()}`,
        className: cls.className,
        academicYear: cls.academicYear || config.academicYear,
        homeroomTeacher: cls.homeroomTeacher || config.homeroomTeacher,
        treasurerName:
          treasurerSt?.fullName ||
          cls.officers?.treasurerName ||
          'Chưa chỉ định',
        monitorName:
          monitorSt?.fullName ||
          cls.officers?.monitorName ||
          'Chưa chỉ định',
        totalIncome,
        totalExpense,
        currentBalance: totalIncome - totalExpense,
        transactionCount: classTxs.length,
        incomeCount,
        expenseCount,
        updatedAt: nowIso,
      };
    });
  }, [homeroomClasses, financeTransactions, students, config.academicYear, config.homeroomTeacher]);

  // Sync live per-class Financial Report Summaries to Cloud Firestore (finance_reports collection)
  useEffect(() => {
    if (computeFinanceReportSummaries.length === 0) return;
    cloudBatchSaveFinanceReportSummaries(computeFinanceReportSummaries).catch((err) => {
      console.error('Error syncing finance report summaries to Firestore:', err);
    });
  }, [computeFinanceReportSummaries]);

  // Students belonging to the currently active homeroom class (legacy records default to 'Lớp 10A3')
  const currentClassStudents = useMemo(() => {
    const activeClass = config.className || 'Lớp 10A3';
    return students.filter((s) => (s.className || 'Lớp 10A3') === activeClass);
  }, [students, config.className]);

  // Dynamic calculations for current week & semester (scoped to current active class)
  const weeklyScores = useMemo(() => {
    return calculateStudentWeeklyScores(
      currentClassStudents,
      logs,
      adjustments,
      config.currentWeek,
      config.currentSemester,
      config.baseScore
    );
  }, [currentClassStudents, logs, adjustments, config.currentWeek, config.currentSemester, config.baseScore]);

  const groupSummaries = useMemo(() => {
    return calculateGroupSummaries(weeklyScores);
  }, [weeklyScores]);

  // Severe infractions alert count (scoped to current active class)
  const severeAlertCount = useMemo(() => {
    const classStudentIds = new Set(currentClassStudents.map((s) => s.id));
    return logs.filter(
      (l) =>
        classStudentIds.has(l.studentId) &&
        l.week === config.currentWeek &&
        l.semester === config.currentSemester &&
        (l.criteriaName.includes('Sử dụng ĐT') ||
          l.criteriaName.includes('không phép') ||
          l.delta <= -3)
    ).length;
  }, [logs, currentClassStudents, config.currentWeek, config.currentSemester]);

  // Pending scheduled activities count
  const pendingScheduleCount = useMemo(() => {
    return scheduledActivities.filter((a) => a.status !== 'completed').length;
  }, [scheduledActivities]);

  // Keep currentUser.delegatedPermissions in sync with live Firestore updates to delegatedUsers
  useEffect(() => {
    if (currentUser.role !== 'delegated' || !currentUser.delegatedUserId) return;
    const latestDelUser = delegatedUsers.find(
      (u) => u.id === currentUser.delegatedUserId
    );
    if (latestDelUser) {
      const prevPermsJson = JSON.stringify(currentUser.delegatedPermissions || {});
      const nextPermsJson = JSON.stringify(latestDelUser.permissions || {});
      if (prevPermsJson !== nextPermsJson) {
        setCurrentUser((prev) => ({
          ...prev,
          delegatedPermissions: latestDelUser.permissions,
          groupAccess: latestDelUser.permissions.groupScope,
        }));
      }
    }
  }, [delegatedUsers, currentUser.role, currentUser.delegatedUserId, currentUser.delegatedPermissions]);

  // Central Cloud Firestore Sync & Local Backup Permission Calculation
  const canUserSyncCloudData = useMemo(() => {
    if (currentUser.role === 'super_admin') return true;

    const activeClassName =
      currentUser.assignedClassName || config.className || 'Lớp 10A3';
    const activeCls = homeroomClasses.find(
      (c) => c.className === activeClassName
    );
    const roleSyncPerms =
      activeCls?.accessCodes?.cloudSyncPermissions ||
      accessCodes.cloudSyncPermissions;

    if (currentUser.role === 'teacher') {
      return roleSyncPerms?.teacher !== false;
    }
    if (currentUser.role === 'treasurer') {
      return Boolean(roleSyncPerms?.treasurer);
    }
    if (currentUser.role === 'class_monitor') {
      return Boolean(roleSyncPerms?.monitor);
    }
    if (currentUser.role === 'team_leader') {
      return Boolean(roleSyncPerms?.teamLeader);
    }
    if (currentUser.role === 'delegated') {
      if (currentUser.delegatedUserId) {
        const liveUser = delegatedUsers.find(
          (u) => u.id === currentUser.delegatedUserId
        );
        if (liveUser) {
          return Boolean(liveUser.permissions?.canSyncCloudData);
        }
      }
      return Boolean(currentUser.delegatedPermissions?.canSyncCloudData);
    }
    return false;
  }, [
    currentUser,
    config.className,
    homeroomClasses,
    accessCodes.cloudSyncPermissions,
    delegatedUsers,
  ]);

  // Role authentication request handler
  const handleRequestRoleChange = (roleValue: string) => {
    const shortCls = (config.className || '10A3').replace(/^Lớp\s*/i, '').trim();
    if (roleValue === 'super_admin') {
      setPendingAuth({
        role: 'super_admin',
        groupAccess: 'all',
        name: 'Quản trị hệ thống',
        title: 'Super Admin',
      });
    } else if (roleValue === 'teacher') {
      setPendingAuth({
        role: 'teacher',
        groupAccess: 'all',
        name: config.homeroomTeacher || `GVCN ${shortCls}`,
        title: `GVCN ${shortCls}`,
        assignedClassName: config.className,
        roleKey: 'teacher',
      });
    } else if (roleValue === 'treasurer') {
      const currentCls = homeroomClasses.find(
        (c) => c.className === config.className
      );
      const roleStudent = currentClassStudents.find(
        (s) => s.role === 'Thủ quỹ'
      );
      setPendingAuth({
        role: 'treasurer',
        groupAccess: 'all',
        name:
          roleStudent?.fullName ||
          (currentCls?.officers?.treasurerName &&
          currentCls.officers.treasurerName !== 'Chưa chỉ định'
            ? currentCls.officers.treasurerName
            : `Thủ quỹ ${shortCls}`),
        title: `Thủ quỹ ${shortCls}`,
        assignedClassName: config.className,
        roleKey: 'treasurer',
      });
    } else if (roleValue.startsWith('team_leader_')) {
      const g = Number(roleValue.replace('team_leader_', '')) as GroupNumber;
      const key = `team${g}` as Exclude<
        keyof AccessCodesConfig,
        'cloudSyncPermissions'
      >;
      setPendingAuth({
        role: 'team_leader',
        groupAccess: g,
        name: `Tổ trưởng Tổ ${g}`,
        title: `Tổ ${g} • ${shortCls}`,
        assignedClassName: config.className,
        roleKey: key,
      });
    } else if (roleValue === 'class_monitor') {
      setPendingAuth({
        role: 'class_monitor',
        groupAccess: 'all',
        name: `Ban cán sự ${shortCls}`,
        title: `BCS ${shortCls}`,
        assignedClassName: config.className,
        roleKey: 'monitor',
      });
    } else if (roleValue === 'delegated_prompt') {
      setPendingAuth({
        role: 'delegated',
        groupAccess: 'all',
        name: 'Người được uỷ quyền',
        title: `Admin ${shortCls}`,
        assignedClassName: config.className,
      });
    } else if (roleValue.startsWith('delegated_')) {
      const delId = roleValue.replace('delegated_', '');
      const matched = delegatedUsers.find((u) => u.id === delId);
      if (matched) {
        setPendingAuth({
          role: 'delegated',
          groupAccess: matched.permissions.groupScope,
          name: matched.name,
          title: `Admin ${shortCls}`,
          assignedClassName: config.className,
          delegatedUserId: matched.id,
          delegatedPermissions: matched.permissions,
        });
      }
    }
  };

  const handleAuthSuccess = (roleAuth: PendingRoleAuth) => {
    // If the authenticated role belongs to a specific homeroom class, switch workspace to that class
    // and persist any updated teacher name / academic year / treasurer name
    if (roleAuth.matchedClass) {
      if (
        roleAuth.updatedTeacherName ||
        roleAuth.updatedAcademicYear ||
        roleAuth.updatedTreasurerName
      ) {
        handleSaveHomeroomClass(roleAuth.matchedClass);
      }
      if (roleAuth.updatedTreasurerName) {
        const targetClass = roleAuth.matchedClass.className;
        const matchedSt = students.find(
          (s) =>
            (s.className || 'Lớp 10A3') === targetClass &&
            s.fullName.toLowerCase() ===
              roleAuth.updatedTreasurerName!.trim().toLowerCase()
        );
        if (matchedSt && matchedSt.role !== 'Thủ quỹ') {
          handleUpdateStudent({ ...matchedSt, role: 'Thủ quỹ' });
        }
      }
      handleSwitchHomeroomClass(roleAuth.matchedClass);
    }

    setCurrentUser({
      role: roleAuth.role,
      name: roleAuth.name,
      email: roleAuth.email,
      assignedClassName:
        roleAuth.role === 'super_admin'
          ? undefined
          : roleAuth.assignedClassName || config.className,
      groupAccess: roleAuth.groupAccess,
      title: roleAuth.title,
      delegatedPermissions: roleAuth.delegatedPermissions,
      delegatedUserId: roleAuth.delegatedUserId,
    });
    setPendingAuth(null);
  };

  // Multi-Class Homeroom handlers
  const handleSaveHomeroomClass = (item: HomeroomClass) => {
    setHomeroomClasses((prev) => {
      const exists = prev.some((c) => c.id === item.id);
      const updated = exists
        ? prev.map((c) => (c.id === item.id ? item : c))
        : [item, ...prev];
      saveToStorage('HOMEROOM_CLASSES', updated);
      return updated;
    });
    cloudSaveHomeroomClass(item).catch(console.error);

    // If the modified class is currently active, sync its config & accessCodes too
    if (item.className === config.className) {
      const nextCodes: AccessCodesConfig = {
        ...item.accessCodes,
      };
      setAccessCodes(nextCodes);
      cloudSaveAccessCodes(nextCodes).catch(console.error);
    }
  };

  const handleDeleteHomeroomClass = (classId: string) => {
    setHomeroomClasses((prev) => {
      const updated = prev.filter((c) => c.id !== classId);
      saveToStorage('HOMEROOM_CLASSES', updated);
      return updated;
    });
    cloudDeleteHomeroomClass(classId).catch(console.error);
  };

  const handleSwitchHomeroomClass = (item: HomeroomClass) => {
    const updatedConfig: ClassConfig = {
      ...config,
      className: item.className,
      schoolName: item.schoolName,
      academicYear: item.academicYear,
      homeroomTeacher: item.homeroomTeacher,
      teacherEmail: item.teacherEmail,
      teacherPhone: item.teacherPhone,
    };
    setConfig(updatedConfig);
    saveToStorage('CONFIG', updatedConfig);
    cloudSaveClassConfig(updatedConfig).catch(console.error);

    const updatedCodes: AccessCodesConfig = {
      ...item.accessCodes,
    };
    setAccessCodes(updatedCodes);
    saveToStorage('ACCESS_CODES', updatedCodes);
    cloudSaveAccessCodes(updatedCodes).catch(console.error);
  };

  // Delegated Users handlers
  const handleSaveDelegatedUser = (user: DelegatedUser) => {
    setDelegatedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      const updated = exists ? prev.map((u) => (u.id === user.id ? user : u)) : [user, ...prev];
      saveToStorage('DELEGATED_USERS', updated);
      return updated;
    });
    cloudSaveDelegatedUser(user).catch(console.error);
  };

  const handleDeleteDelegatedUser = (userId: string) => {
    setDelegatedUsers((prev) => {
      const updated = prev.filter((u) => u.id !== userId);
      saveToStorage('DELEGATED_USERS', updated);
      return updated;
    });
    cloudDeleteDelegatedUser(userId).catch(console.error);
  };

  // Scheduled Activities handlers — Instant Real-time Sync to Firestore
  const handleSaveScheduledActivity = (activity: ScheduledActivity) => {
    deletedScheduleIdsRef.current.delete(activity.id);
    pendingOrLocalScheduleMapRef.current.set(activity.id, activity);
    localStorage.removeItem('thidua_schedule_manually_cleared_v1');
    setScheduleSyncStatus('syncing');
    setScheduledActivities((prev) => {
      const exists = prev.some((a) => a.id === activity.id);
      const updated = exists
        ? prev.map((a) => (a.id === activity.id ? activity : a))
        : [activity, ...prev];
      saveToStorage('SCHEDULED_ACTIVITIES', updated);
      return updated;
    });
    cloudSaveScheduledActivity(activity)
      .then(() => {
        setScheduleSyncStatus('synced');
        setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));
      })
      .catch((err) => {
        console.error('Error syncing scheduled activity:', err);
        setScheduleSyncStatus('error');
      });
  };

  const handleDeleteScheduledActivity = (activityId: string) => {
    deletedScheduleIdsRef.current.add(activityId);
    pendingOrLocalScheduleMapRef.current.delete(activityId);
    setScheduleSyncStatus('syncing');
    setScheduledActivities((prev) => {
      const updated = prev.filter((a) => a.id !== activityId);
      if (updated.length === 0) {
        localStorage.setItem('thidua_schedule_manually_cleared_v1', 'true');
      }
      saveToStorage('SCHEDULED_ACTIVITIES', updated);
      return updated;
    });
    cloudDeleteScheduledActivity(activityId)
      .then(() => {
        setScheduleSyncStatus('synced');
        setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));
      })
      .catch((err) => {
        console.error('Error deleting scheduled activity:', err);
        setScheduleSyncStatus('error');
      });
  };

  const handleBatchDeleteScheduledActivities = (activityIds: string[]) => {
    if (activityIds.length === 0) return;
    activityIds.forEach((id) => {
      deletedScheduleIdsRef.current.add(id);
      pendingOrLocalScheduleMapRef.current.delete(id);
    });
    setScheduleSyncStatus('syncing');
    const idSet = new Set(activityIds);
    setScheduledActivities((prev) => {
      const updated = prev.filter((a) => !idSet.has(a.id));
      if (updated.length === 0) {
        localStorage.setItem('thidua_schedule_manually_cleared_v1', 'true');
      }
      saveToStorage('SCHEDULED_ACTIVITIES', updated);
      return updated;
    });
    cloudBatchDeleteScheduledActivities(activityIds)
      .then(() => {
        setScheduleSyncStatus('synced');
        setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));
      })
      .catch((err) => {
        console.error('Error batch deleting scheduled activities:', err);
        setScheduleSyncStatus('error');
      });
  };

  const handleForceSyncSchedule = async () => {
    setScheduleSyncStatus('syncing');
    try {
      await cloudBatchSaveScheduledActivities(scheduledActivities);
      saveToStorage('SCHEDULED_ACTIVITIES', scheduledActivities);
      setScheduleSyncStatus('synced');
      setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));
    } catch (err) {
      console.error('Force sync schedule error:', err);
      setScheduleSyncStatus('error');
    }
  };

  // Finance Transactions handlers (Treasurer / GVCN) — Instant Real-time Sync
  const handleSaveFinanceTransaction = (tx: FinanceTransaction) => {
    deletedFinanceIdsRef.current.delete(tx.id);
    pendingOrLocalFinanceMapRef.current.set(tx.id, tx);
    setFinanceSyncStatus('syncing');
    setFinanceTransactions((prev) => {
      const exists = prev.some((item) => item.id === tx.id);
      const updated = exists
        ? prev.map((item) => (item.id === tx.id ? tx : item))
        : [tx, ...prev];
      updated.sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? -1 : 1;
        return a.createdAt > b.createdAt ? -1 : 1;
      });
      saveToStorage('FINANCE_TRANSACTIONS', updated);
      return updated;
    });
    cloudSaveFinanceTransaction(tx)
      .then(() => {
        setFinanceSyncStatus('synced');
        setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));
      })
      .catch((err) => {
        console.error('Error syncing finance transaction:', err);
        setFinanceSyncStatus('error');
      });
  };

  const handleDeleteFinanceTransaction = (txId: string) => {
    deletedFinanceIdsRef.current.add(txId);
    pendingOrLocalFinanceMapRef.current.delete(txId);
    setFinanceSyncStatus('syncing');
    setFinanceTransactions((prev) => {
      const updated = prev.filter((item) => item.id !== txId);
      saveToStorage('FINANCE_TRANSACTIONS', updated);
      return updated;
    });
    cloudDeleteFinanceTransaction(txId)
      .then(() => {
        setFinanceSyncStatus('synced');
        setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));
      })
      .catch((err) => {
        console.error('Error deleting finance transaction:', err);
        setFinanceSyncStatus('error');
      });
  };

  const handleBatchDeleteFinanceTransactions = (txIds: string[]) => {
    if (txIds.length === 0) return;
    txIds.forEach((id) => {
      deletedFinanceIdsRef.current.add(id);
      pendingOrLocalFinanceMapRef.current.delete(id);
    });
    setFinanceSyncStatus('syncing');
    const idSet = new Set(txIds);
    setFinanceTransactions((prev) => {
      const updated = prev.filter((item) => !idSet.has(item.id));
      saveToStorage('FINANCE_TRANSACTIONS', updated);
      return updated;
    });
    cloudBatchDeleteFinanceTransactions(txIds)
      .then(() => {
        setFinanceSyncStatus('synced');
        setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));
      })
      .catch((err) => {
        console.error('Error batch deleting finance transactions:', err);
        setFinanceSyncStatus('error');
      });
  };

  const handleForceSyncFinance = async () => {
    setFinanceSyncStatus('syncing');
    try {
      await cloudBatchSaveFinanceTransactions(financeTransactions);
      if (computeFinanceReportSummaries.length > 0) {
        await cloudBatchSaveFinanceReportSummaries(computeFinanceReportSummaries);
      }
      const currentCls = homeroomClasses.find((c) => c.className === config.className);
      if (currentCls) {
        await cloudSaveHomeroomClass(currentCls);
      }
      saveToStorage('FINANCE_TRANSACTIONS', financeTransactions);
      setFinanceSyncStatus('synced');
      setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));
    } catch (err) {
      console.error('Force sync finance error:', err);
      setFinanceSyncStatus('error');
    }
  };

  // Handlers for Logs (Synced to Cloud)
  const handleAddLog = (newLogData: Omit<DailyLogEntry, 'id' | 'createdAt'>) => {
    const newEntry: DailyLogEntry = {
      ...newLogData,
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    // Optimistic local update
    setLogs((prev) => [newEntry, ...prev]);
    // Sync to Cloud Firestore
    cloudSaveDailyLog(newEntry);

    // Celebrate praise
    if (newEntry.delta >= 3) {
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 },
        });
      } catch (e) {
        // ignore
      }
    }
  };

  const handleDeleteLog = (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
    cloudDeleteDailyLog(id);
  };

  const handleUpdateLog = (updatedLog: DailyLogEntry) => {
    setLogs((prev) => prev.map((l) => (l.id === updatedLog.id ? updatedLog : l)));
    cloudSaveDailyLog(updatedLog);
  };

  // Handlers for Manual Adjustments (Synced to Cloud)
  const handleSaveManualAdjustment = (studentId: string, delta: number, reason: string) => {
    const existingAdj = adjustments.find(
      (a) => a.studentId === studentId && a.week === config.currentWeek && a.semester === config.currentSemester
    );

    if (delta === 0) {
      if (existingAdj) {
        cloudDeleteManualAdjustment(existingAdj.id);
        setAdjustments((prev) => prev.filter((a) => a.id !== existingAdj.id));
      }
      return;
    }

    const newAdj: ManualScoreAdjustment = {
      id: existingAdj ? existingAdj.id : `adj_${Date.now()}`,
      studentId,
      week: config.currentWeek,
      semester: config.currentSemester,
      delta,
      reason,
      adjustedBy: `${currentUser.name} (${currentUser.title})`,
      updatedAt: new Date().toISOString(),
    };

    setAdjustments((prev) => {
      const filtered = prev.filter((a) => a.id !== newAdj.id);
      return [...filtered, newAdj];
    });

    cloudSaveManualAdjustment(newAdj);
  };

  // Helper: Sync Treasurer Name into homeroomClasses when a student is assigned 'Thủ quỹ' role or typed from keyboard
  const syncClassTreasurerName = (targetClassName: string, treasurerFullName: string) => {
    const cleanName = treasurerFullName.trim();
    if (!cleanName) return;
    setHomeroomClasses((prev) => {
      const target = prev.find((c) => c.className === targetClassName);
      if (!target) return prev;
      const updatedCls: HomeroomClass = {
        ...target,
        officers: {
          ...target.officers,
          treasurerName: cleanName,
        },
      };
      cloudSaveHomeroomClass(updatedCls).catch(console.error);
      const next = prev.map((c) => (c.id === updatedCls.id ? updatedCls : c));
      saveToStorage('HOMEROOM_CLASSES', next);
      return next;
    });
  };

  // Helper: Sync Monitor Name into homeroomClasses when a student is assigned 'Lớp trưởng' role
  const syncClassMonitorName = (targetClassName: string, monitorFullName: string) => {
    const cleanName = monitorFullName.trim();
    if (!cleanName) return;
    setHomeroomClasses((prev) => {
      const target = prev.find((c) => c.className === targetClassName);
      if (!target) return prev;
      const updatedCls: HomeroomClass = {
        ...target,
        officers: {
          ...target.officers,
          monitorName: cleanName,
        },
      };
      cloudSaveHomeroomClass(updatedCls).catch(console.error);
      const next = prev.map((c) => (c.id === updatedCls.id ? updatedCls : c));
      saveToStorage('HOMEROOM_CLASSES', next);
      return next;
    });
  };

  const handleUpdateTreasurerName = (newName: string, studentId?: string) => {
    const cleanName = newName.trim();
    if (!cleanName) return;
    const activeCls = config.className || 'Lớp 10A3';

    // 1. Update officers.treasurerName in HomeroomClass
    syncClassTreasurerName(activeCls, cleanName);

    // 2. If currently logged in as Treasurer, also update currentUser.name
    if (currentUser.role === 'treasurer') {
      setCurrentUser((prev) => ({ ...prev, name: cleanName }));
    }

    // 3. If a student was selected or matches the typed name, sync their Student.role to 'Thủ quỹ'
    const matchedStudent = studentId
      ? students.find((s) => s.id === studentId)
      : currentClassStudents.find(
          (s) => s.fullName.toLowerCase() === cleanName.toLowerCase()
        );

    if (matchedStudent && matchedStudent.role !== 'Thủ quỹ') {
      handleUpdateStudent({
        ...matchedStudent,
        role: 'Thủ quỹ',
      });
    }
  };

  // Handlers for Students (Synced to Cloud & Scoped by Class)
  const handleAddStudent = (data: Omit<Student, 'id'>) => {
    const targetCls = data.className || config.className;
    const newStudent: Student = {
      ...data,
      className: targetCls,
      id: `hs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setStudents((prev) => {
      const updated = [...prev, newStudent];
      saveToStorage('STUDENTS', updated);
      return updated;
    });
    cloudSaveStudent(newStudent);
    if (newStudent.role === 'Thủ quỹ') {
      syncClassTreasurerName(targetCls, newStudent.fullName);
    }
    if (newStudent.role === 'Lớp trưởng') {
      syncClassMonitorName(targetCls, newStudent.fullName);
    }
  };

  const handleBatchAddStudents = (
    newStudentsData: Omit<Student, 'id'>[],
    targetClassName: string
  ) => {
    if (newStudentsData.length === 0) return;
    const now = Date.now();
    const createdList: Student[] = newStudentsData.map((data, idx) => ({
      ...data,
      className: data.className || targetClassName || config.className,
      id: `hs_${now}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    }));

    setStudents((prev) => {
      const updated = [...prev, ...createdList];
      saveToStorage('STUDENTS', updated);
      return updated;
    });
    cloudBatchSaveStudents(createdList);
    const newTreasurer = createdList.find((s) => s.role === 'Thủ quỹ');
    if (newTreasurer) {
      syncClassTreasurerName(
        newTreasurer.className || targetClassName || config.className,
        newTreasurer.fullName
      );
    }
    const newMonitor = createdList.find((s) => s.role === 'Lớp trưởng');
    if (newMonitor) {
      syncClassMonitorName(
        newMonitor.className || targetClassName || config.className,
        newMonitor.fullName
      );
    }
  };

  const handleUpdateStudent = (updated: Student) => {
    const targetCls = updated.className || config.className;
    const normalized: Student = {
      ...updated,
      className: targetCls,
    };
    setStudents((prev) => {
      const next = prev.map((s) => (s.id === normalized.id ? normalized : s));
      saveToStorage('STUDENTS', next);
      return next;
    });
    cloudSaveStudent(normalized);
    if (normalized.role === 'Thủ quỹ') {
      syncClassTreasurerName(targetCls, normalized.fullName);
    }
    if (normalized.role === 'Lớp trưởng') {
      syncClassMonitorName(targetCls, normalized.fullName);
    }
  };

  const handleBatchUpdateStudents = (updatedList: Student[]) => {
    if (updatedList.length === 0) return;
    const updateMap = new Map(updatedList.map((s) => [s.id, s]));
    setStudents((prev) => {
      const next = prev.map((s) => updateMap.get(s.id) || s);
      saveToStorage('STUDENTS', next);
      return next;
    });
    cloudBatchSaveStudents(updatedList);
    const updatedTreasurer = updatedList.find((s) => s.role === 'Thủ quỹ');
    if (updatedTreasurer) {
      syncClassTreasurerName(
        updatedTreasurer.className || config.className,
        updatedTreasurer.fullName
      );
    }
    const updatedMonitor = updatedList.find((s) => s.role === 'Lớp trưởng');
    if (updatedMonitor) {
      syncClassMonitorName(
        updatedMonitor.className || config.className,
        updatedMonitor.fullName
      );
    }
  };

  const handleDeleteStudent = (id: string) => {
    setStudents((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveToStorage('STUDENTS', next);
      return next;
    });
    cloudDeleteStudent(id);
  };

  // BATCH DELETE STUDENTS HANDLER (Synced to Cloud)
  const handleBatchDeleteStudents = (studentIds: string[]) => {
    if (studentIds.length === 0) return;
    const idsSet = new Set(studentIds);

    // Remove from students
    setStudents((prev) => {
      const next = prev.filter((s) => !idsSet.has(s.id));
      saveToStorage('STUDENTS', next);
      return next;
    });

    // Clean up related logs and adjustments
    const logsToDelete = logs.filter((l) => idsSet.has(l.studentId));
    setLogs((prev) => prev.filter((l) => !idsSet.has(l.studentId)));
    for (const l of logsToDelete) {
      cloudDeleteDailyLog(l.id);
    }

    const adjsToDelete = adjustments.filter((a) => idsSet.has(a.studentId));
    setAdjustments((prev) => prev.filter((a) => !idsSet.has(a.studentId)));
    for (const a of adjsToDelete) {
      cloudDeleteManualAdjustment(a.id);
    }

    // Batch delete students in Cloud Firestore
    cloudBatchDeleteStudents(studentIds);
  };

  const handleBatchImportStudents = (
    newStudents: Student[],
    mode: 'append' | 'replace' = 'append',
    targetClassName: string = config.className
  ) => {
    const stamped = newStudents.map((s) => ({
      ...s,
      className: s.className || targetClassName,
    }));

    if (mode === 'append') {
      setStudents((prev) => {
        const next = [...prev, ...stamped];
        saveToStorage('STUDENTS', next);
        return next;
      });
      cloudBatchSaveStudents(stamped);
    } else {
      // Replace only students belonging to targetClassName, preserving other classes
      const oldClassIds = students
        .filter((s) => (s.className || 'Lớp 10A3') === targetClassName)
        .map((s) => s.id);

      setStudents((prev) => {
        const otherClassesStudents = prev.filter(
          (s) => (s.className || 'Lớp 10A3') !== targetClassName
        );
        const next = [...otherClassesStudents, ...stamped];
        saveToStorage('STUDENTS', next);
        return next;
      });

      if (oldClassIds.length > 0) {
        cloudBatchDeleteStudents(oldClassIds);
      }
      cloudBatchSaveStudents(stamped);
    }
  };

  // Handlers for Config and Access Codes (Synced to Cloud & synced with homeroomClasses)
  const handleUpdateConfig = (newConfig: ClassConfig) => {
    setConfig(newConfig);
    saveToStorage('CONFIG', newConfig);
    cloudSaveClassConfig(newConfig);

    // Sync updated homeroomTeacher / academicYear / schoolName to the matching class in homeroomClasses
    const matchingCls = homeroomClasses.find(
      (c) => c.className === newConfig.className || c.className === config.className
    );
    if (matchingCls) {
      const updatedCls: HomeroomClass = {
        ...matchingCls,
        className: newConfig.className,
        schoolName: newConfig.schoolName,
        academicYear: newConfig.academicYear,
        homeroomTeacher: newConfig.homeroomTeacher,
        teacherEmail: newConfig.teacherEmail,
        teacherPhone: newConfig.teacherPhone,
      };
      setHomeroomClasses((prev) => {
        const next = prev.map((c) => (c.id === updatedCls.id ? updatedCls : c));
        saveToStorage('HOMEROOM_CLASSES', next);
        return next;
      });
      cloudSaveHomeroomClass(updatedCls).catch(console.error);
    }
  };

  const handleUpdateAccessCodes = (newCodes: AccessCodesConfig) => {
    setAccessCodes(newCodes);
    saveToStorage('ACCESS_CODES', newCodes);
    cloudSaveAccessCodes(newCodes).catch(console.error);

    // Also sync updated accessCodes (including cloudSyncPermissions) to the active class in homeroomClasses & Firestore
    const matchingCls = homeroomClasses.find(
      (c) => c.className === config.className
    );
    if (matchingCls) {
      const updatedCls: HomeroomClass = {
        ...matchingCls,
        accessCodes: {
          ...matchingCls.accessCodes,
          ...newCodes,
        },
      };
      setHomeroomClasses((prev) => {
        const next = prev.map((c) => (c.id === updatedCls.id ? updatedCls : c));
        saveToStorage('HOMEROOM_CLASSES', next);
        return next;
      });
      cloudSaveHomeroomClass(updatedCls).catch(console.error);
    }
  };

  const handleUpdateCriteria = (newCriteria: CriteriaItem[]) => {
    setCriteria(newCriteria);
    cloudSaveCriteriaItems(newCriteria);
  };

  const handleUpdateCategories = (newCategories: CriteriaCategory[]) => {
    setCategories(newCategories);
    cloudSaveCategories(newCategories);
  };

  // Refresh after data restore
  const handleDataRestored = () => {
    const refreshed = loadStoredData();
    setStudents(refreshed.students);
    setCategories(refreshed.categories);
    setCriteria(refreshed.criteria);
    setLogs(refreshed.logs);
    setAdjustments(refreshed.adjustments);
    setConfig(refreshed.config);
    setNotifications(refreshed.notifications);
    setAccessCodes(refreshed.accessCodes || DEFAULT_ACCESS_CODES);
    setDelegatedUsers(refreshed.delegatedUsers || DEFAULT_DELEGATED_USERS);
    setScheduledActivities(refreshed.scheduledActivities || DEFAULT_SCHEDULED_ACTIVITIES);
    setHomeroomClasses(refreshed.homeroomClasses || DEFAULT_HOMEROOM_CLASSES);
    setFinanceTransactions(refreshed.financeTransactions || DEFAULT_FINANCE_TRANSACTIONS);

    // Push restored data to cloud
    cloudBatchSaveStudents(refreshed.students);
    cloudSaveClassConfig(refreshed.config);
    cloudSaveAccessCodes(refreshed.accessCodes || DEFAULT_ACCESS_CODES);
    cloudSaveCriteriaItems(refreshed.criteria);
    cloudSaveCategories(refreshed.categories);
    cloudBatchSaveScheduledActivities(refreshed.scheduledActivities || DEFAULT_SCHEDULED_ACTIVITIES);
    cloudBatchSaveFinanceTransactions(refreshed.financeTransactions || DEFAULT_FINANCE_TRANSACTIONS);
    for (const cls of refreshed.homeroomClasses || DEFAULT_HOMEROOM_CLASSES) {
      cloudSaveHomeroomClass(cls);
    }
    for (const delUser of refreshed.delegatedUsers || DEFAULT_DELEGATED_USERS) {
      cloudSaveDelegatedUser(delUser);
    }
  };

  // Explicit 1-click Full Cloud Sync (Only for Super Admin, Admin/GVCN, or users with canSyncCloudData permission)
  const handleForceSyncAllToCloud = async () => {
    await Promise.all([
      cloudBatchSaveStudents(students),
      cloudSaveClassConfig(config),
      cloudSaveAccessCodes(accessCodes),
      cloudSaveCriteriaItems(criteria),
      cloudSaveCategories(categories),
      cloudBatchSaveScheduledActivities(scheduledActivities),
      cloudBatchSaveFinanceTransactions(financeTransactions),
      ...(computeFinanceReportSummaries.length > 0
        ? [cloudBatchSaveFinanceReportSummaries(computeFinanceReportSummaries)]
        : []),
      ...homeroomClasses.map((cls) => cloudSaveHomeroomClass(cls)),
      ...delegatedUsers.map((delUser) => cloudSaveDelegatedUser(delUser)),
    ]);
    setFinanceSyncStatus('synced');
    setLastFinanceSyncTime(new Date().toLocaleTimeString('vi-VN'));
    setScheduleSyncStatus('synced');
    setLastScheduleSyncTime(new Date().toLocaleTimeString('vi-VN'));
  };

  const handleOpenReportForStudent = (studentId: string) => {
    setReportTargetStudentId(studentId);
    setActiveTab('reports');
  };

  const handleOpenNotificationForStudent = (studentId: string) => {
    setNotificationTargetStudentId(studentId);
    setActiveTab('notifications');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Top Navigation */}
      <HeaderNav
        config={config}
        onUpdateConfig={handleUpdateConfig}
        currentUser={currentUser}
        onChangeUser={setCurrentUser}
        onRequestRoleChange={handleRequestRoleChange}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        severeAlertCount={severeAlertCount}
        onOpenAlerts={() => setActiveTab('notifications')}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenCriteriaConfig={() => setIsCriteriaOpen(true)}
        onOpenStudentMgmt={() => setActiveTab('students')}
        onOpenBackup={() => setIsBackupOpen(true)}
        onOpenManageAccessCodes={() => setIsManageCodesOpen(true)}
        onOpenSuperAdminModal={() => setIsSuperAdminModalOpen(true)}
        onSwitchHomeroomClass={handleSwitchHomeroomClass}
        homeroomClasses={homeroomClasses}
        studentCount={currentClassStudents.length}
        delegatedUsers={delegatedUsers}
        pendingScheduleCount={pendingScheduleCount}
        canSyncCloudAndBackup={canUserSyncCloudData}
      />

      {/* Main Tab Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardOverview
            scores={weeklyScores}
            groupSummaries={groupSummaries}
            logs={logs}
            config={config}
            students={currentClassStudents}
            adjustments={adjustments}
            onNavigateToTab={setActiveTab}
            onOpenReportForStudent={handleOpenReportForStudent}
            onOpenNotificationForStudent={handleOpenNotificationForStudent}
          />
        )}

        {activeTab === 'daily_logs' && (
          <DailySessionSheet
            students={currentClassStudents}
            logs={logs}
            criteria={criteria}
            currentUser={currentUser}
            config={config}
            onAddLog={handleAddLog}
            onUpdateLog={handleUpdateLog}
            onDeleteLog={handleDeleteLog}
            onOpenNotificationModal={(stId) => handleOpenNotificationForStudent(stId)}
          />
        )}

        {activeTab === 'schedule' && (
          <ActivityScheduleManager
            activities={scheduledActivities}
            students={currentClassStudents}
            config={config}
            currentUser={currentUser}
            onSaveActivity={handleSaveScheduledActivity}
            onDeleteActivity={handleDeleteScheduledActivity}
            onBatchDeleteActivities={handleBatchDeleteScheduledActivities}
            syncStatus={scheduleSyncStatus}
            lastSyncTime={lastScheduleSyncTime}
            onForceSyncSchedule={handleForceSyncSchedule}
            canSyncCloudData={canUserSyncCloudData}
            onRecordNotification={(rec) => {
              const fullRec: NotificationRecord = {
                ...rec,
                id: `notif_${Date.now()}`,
                createdAt: new Date().toISOString(),
              };
              setNotifications((prev) => {
                const updated = [fullRec, ...prev];
                saveToStorage('NOTIFICATIONS', updated);
                return updated;
              });
              cloudSaveNotification(fullRec).catch(console.error);
            }}
          />
        )}

        {activeTab === 'emulation_table' && (
          <EmulationRankingTable
            scores={weeklyScores}
            config={config}
            currentUser={currentUser}
            students={currentClassStudents}
            logs={logs}
            adjustments={adjustments}
            onOpenReportModal={handleOpenReportForStudent}
            onOpenNotificationModal={handleOpenNotificationForStudent}
            onSaveManualAdjustment={handleSaveManualAdjustment}
          />
        )}

        {activeTab === 'students' && (
          <StudentManagementModal
            students={currentClassStudents}
            allStudents={students}
            className={config.className}
            homeroomClasses={homeroomClasses}
            currentUser={currentUser}
            onAddStudent={handleAddStudent}
            onBatchAddStudents={handleBatchAddStudents}
            onUpdateStudent={handleUpdateStudent}
            onBatchUpdateStudents={handleBatchUpdateStudents}
            onDeleteStudent={handleDeleteStudent}
            onBatchDeleteStudents={handleBatchDeleteStudents}
            onBatchImportStudents={handleBatchImportStudents}
            onSwitchHomeroomClass={handleSwitchHomeroomClass}
            onOpenAddClassModal={() => setIsSuperAdminModalOpen(true)}
          />
        )}

        {activeTab === 'finance' && (
          <ClassFinanceManager
            transactions={financeTransactions}
            students={currentClassStudents}
            config={config}
            currentUser={currentUser}
            currentHomeroomClass={homeroomClasses.find(
              (c) => c.className === config.className
            )}
            onSaveTransaction={handleSaveFinanceTransaction}
            onDeleteTransaction={handleDeleteFinanceTransaction}
            onBatchDeleteTransactions={handleBatchDeleteFinanceTransactions}
            onRequestRoleChange={handleRequestRoleChange}
            onUpdateTreasurerName={handleUpdateTreasurerName}
            syncStatus={financeSyncStatus}
            lastSyncTime={lastFinanceSyncTime}
            onForceSyncFinance={handleForceSyncFinance}
            canSyncCloudData={canUserSyncCloudData}
          />
        )}

        {activeTab === 'notifications' && (
          <ParentNotificationModal
            scores={weeklyScores}
            logs={logs}
            config={config}
            initialStudentId={notificationTargetStudentId}
            onRecordNotification={(rec) => {
              const fullRec: NotificationRecord = {
                ...rec,
                id: `notif_${Date.now()}`,
                createdAt: new Date().toISOString(),
              };
              setNotifications((prev) => [fullRec, ...prev]);
              cloudSaveNotification(fullRec);
            }}
          />
        )}

        {activeTab === 'reports' && (
          <PrintWeeklyReport
            scores={weeklyScores}
            config={config}
            categories={categories}
            initialStudentId={reportTargetStudentId}
            onBack={() => setActiveTab('emulation_table')}
          />
        )}
      </main>

      {/* Authentication Modal */}
      {pendingAuth && (
        <AccessCodeAuthModal
          pendingRole={pendingAuth}
          accessCodes={accessCodes}
          currentClassName={config.className}
          homeroomClasses={homeroomClasses}
          delegatedUsers={delegatedUsers}
          students={students}
          onSuccess={handleAuthSuccess}
          onCancel={() => setPendingAuth(null)}
        />
      )}

      {/* Super Admin Multi-Class & Class Officers Center Modal */}
      <SuperAdminMultiClassModal
        isOpen={isSuperAdminModalOpen}
        onClose={() => setIsSuperAdminModalOpen(false)}
        homeroomClasses={homeroomClasses}
        currentConfig={config}
        currentAccessCodes={accessCodes}
        students={currentClassStudents}
        allStudents={students}
        currentUser={currentUser}
        onSaveHomeroomClass={handleSaveHomeroomClass}
        onDeleteHomeroomClass={handleDeleteHomeroomClass}
        onSwitchHomeroomClass={handleSwitchHomeroomClass}
        onManageClassStudents={(cls) => {
          handleSwitchHomeroomClass(cls);
          setIsSuperAdminModalOpen(false);
          setActiveTab('students');
        }}
        onUpdateStudentRole={(studentId, newRole) => {
          const st = students.find((s) => s.id === studentId);
          if (st) {
            handleUpdateStudent({
              ...st,
              role: newRole as Student['role'],
            });
          }
        }}
      />

      {/* Manage Access Codes & Delegation Modal (for GVCN & Super Admin) */}
      {isManageCodesOpen && (
        <ManageAccessCodesModal
          accessCodes={accessCodes}
          delegatedUsers={delegatedUsers}
          className={config.className}
          teacherName={config.homeroomTeacher}
          onUpdateAccessCodes={handleUpdateAccessCodes}
          onSaveDelegatedUser={handleSaveDelegatedUser}
          onDeleteDelegatedUser={handleDeleteDelegatedUser}
          onClose={() => setIsManageCodesOpen(false)}
        />
      )}

      {/* Global Modals */}
      {isSettingsOpen && (
        <ClassSettingsModal
          config={config}
          onUpdateConfig={handleUpdateConfig}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {isCriteriaOpen && (
        <CriteriaConfigModal
          categories={categories}
          criteria={criteria}
          onUpdateCategories={handleUpdateCategories}
          onUpdateCriteria={handleUpdateCriteria}
          onClose={() => setIsCriteriaOpen(false)}
        />
      )}

      {isBackupOpen && (
        <BackupSyncModal
          currentUser={currentUser}
          canSyncCloudData={canUserSyncCloudData}
          onClose={() => setIsBackupOpen(false)}
          onDataRestored={handleDataRestored}
          onForceSyncAllToCloud={handleForceSyncAllToCloud}
        />
      )}

      {/* Footer */}
      <footer className="no-print bg-white border-t border-slate-200 py-4 mt-auto text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            {config.schoolName} — Phần mềm Quản lý Thi đua Lớp Chủ Nhiệm {config.className}
          </span>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Năm học {config.academicYear} (35 tuần)</span>
            {canUserSyncCloudData && (
              <>
                <span>•</span>
                <span className="text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Đồng bộ dữ liệu thời gian thực (Cloud Firestore)
                </span>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
