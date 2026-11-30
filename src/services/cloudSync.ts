import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  Student,
  DailyLogEntry,
  ManualScoreAdjustment,
  CriteriaItem,
  CriteriaCategory,
  ClassConfig,
  AccessCodesConfig,
  NotificationRecord,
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
import {
  DEFAULT_ACCESS_CODES,
  DEFAULT_DELEGATED_USERS,
  DEFAULT_SCHEDULED_ACTIVITIES,
  DEFAULT_HOMEROOM_CLASSES,
  LEGACY_SAMPLE_FINANCE_IDS,
} from '../utils/storage';

// Collection and Document paths
const PATHS = {
  STUDENTS: 'students',
  DAILY_LOGS: 'daily_logs',
  MANUAL_ADJUSTMENTS: 'manual_adjustments',
  CRITERIA_ITEMS: 'criteria_items',
  CRITERIA_CATEGORIES: 'criteria_categories',
  SETTINGS: 'settings',
  CONFIG_DOC: 'class_config',
  ACCESS_CODES_DOC: 'access_codes',
  NOTIFICATIONS: 'notifications',
  DELEGATED_USERS: 'delegated_users',
  SCHEDULED_ACTIVITIES: 'scheduled_activities',
  HOMEROOM_CLASSES: 'homeroom_classes',
  FINANCE_TRANSACTIONS: 'finance_transactions',
  FINANCE_REPORTS: 'finance_reports',
};

export interface FinanceReportSummary {
  id: string;
  className: string;
  academicYear: string;
  treasurerName: string;
  monitorName: string;
  homeroomTeacher: string;
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  incomeCount: number;
  expenseCount: number;
  transactionCount: number;
  updatedAt: string;
}

// Helper to strip undefined fields before writing to Firestore (Firestore throws on undefined values)
function sanitizeForFirestore<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

// Check and seed initial data if Firestore database is empty
export async function initializeCloudDatabaseIfNeeded() {
  try {
    const studentsSnap = await getDocs(collection(db, PATHS.STUDENTS));
    if (studentsSnap.empty) {
      console.log('Seeding initial class data to Cloud Firestore...');
      const batch = writeBatch(db);

      // Seed Class Config
      const configRef = doc(db, PATHS.SETTINGS, PATHS.CONFIG_DOC);
      batch.set(configRef, DEFAULT_CLASS_CONFIG);

      // Seed Access Codes
      const codesRef = doc(db, PATHS.SETTINGS, PATHS.ACCESS_CODES_DOC);
      batch.set(codesRef, DEFAULT_ACCESS_CODES);

      // Seed Categories
      for (const cat of DEFAULT_CRITERIA_CATEGORIES) {
        batch.set(doc(db, PATHS.CRITERIA_CATEGORIES, cat.id), cat);
      }

      // Seed Criteria Items
      for (const item of DEFAULT_CRITERIA_ITEMS) {
        batch.set(doc(db, PATHS.CRITERIA_ITEMS, item.id), item);
      }

      // Seed Students
      for (const st of DEFAULT_STUDENTS) {
        batch.set(doc(db, PATHS.STUDENTS, st.id), st);
      }

      // Seed Initial Logs
      for (const log of DEFAULT_DAILY_LOGS) {
        batch.set(doc(db, PATHS.DAILY_LOGS, log.id), log);
      }

      // Seed Adjustments
      for (const adj of DEFAULT_MANUAL_ADJUSTMENTS) {
        batch.set(doc(db, PATHS.MANUAL_ADJUSTMENTS, adj.id), adj);
      }

      // Seed Delegated Users
      for (const du of DEFAULT_DELEGATED_USERS) {
        batch.set(doc(db, PATHS.DELEGATED_USERS, du.id), du);
      }

      // Seed Scheduled Activities
      for (const sa of DEFAULT_SCHEDULED_ACTIVITIES) {
        batch.set(doc(db, PATHS.SCHEDULED_ACTIVITIES, sa.id), sanitizeForFirestore(sa));
      }

      // Seed Homeroom Classes
      for (const hc of DEFAULT_HOMEROOM_CLASSES) {
        batch.set(doc(db, PATHS.HOMEROOM_CLASSES, hc.id), sanitizeForFirestore(hc));
      }

      await batch.commit();
      console.log('Initial class data successfully seeded to Cloud Firestore!');
    } else {
      // Check if delegated users need initial seed
      getDocs(collection(db, PATHS.DELEGATED_USERS)).then((delSnap) => {
        if (delSnap.empty) {
          const b = writeBatch(db);
          for (const du of DEFAULT_DELEGATED_USERS) {
            b.set(doc(db, PATHS.DELEGATED_USERS, du.id), sanitizeForFirestore(du));
          }
          b.commit().catch(console.error);
        }
      }).catch(console.error);

      // Sync scheduled_activities from localStorage (or defaults if empty) to Cloud Firestore
      getDocs(collection(db, PATHS.SCHEDULED_ACTIVITIES)).then((schedSnap) => {
        const b = writeBatch(db);
        let hasOps = false;
        const existingCloudIds = new Set<string>();
        schedSnap.forEach((docSnap) => {
          existingCloudIds.add(docSnap.id);
        });

        let localList: ScheduledActivity[] = [];
        try {
          const rawLocal = localStorage.getItem('thidua_scheduled_activities_v1');
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal) as ScheduledActivity[];
            if (Array.isArray(parsed)) {
              localList = parsed;
            }
          }
        } catch {
          // ignore parse error
        }

        const manuallyCleared =
          localStorage.getItem('thidua_schedule_manually_cleared_v1') === 'true';

        if (schedSnap.empty && localList.length === 0 && !manuallyCleared) {
          localList = DEFAULT_SCHEDULED_ACTIVITIES;
          localStorage.setItem(
            'thidua_scheduled_activities_v1',
            JSON.stringify(DEFAULT_SCHEDULED_ACTIVITIES)
          );
        }

        for (const sa of localList) {
          if (sa && sa.id && !existingCloudIds.has(sa.id)) {
            b.set(
              doc(db, PATHS.SCHEDULED_ACTIVITIES, sa.id),
              sanitizeForFirestore(sa)
            );
            hasOps = true;
          }
        }

        if (hasOps) {
          b.commit().catch(console.error);
        }
      }).catch(console.error);

      // Check if homeroom classes need initial seed
      getDocs(collection(db, PATHS.HOMEROOM_CLASSES)).then((clsSnap) => {
        if (clsSnap.empty) {
          const b = writeBatch(db);
          for (const hc of DEFAULT_HOMEROOM_CLASSES) {
            b.set(doc(db, PATHS.HOMEROOM_CLASSES, hc.id), sanitizeForFirestore(hc));
          }
          b.commit().catch(console.error);
        }
      }).catch(console.error);

      // Purge legacy sample finance transactions from Cloud and push any real local finance transactions
      getDocs(collection(db, PATHS.FINANCE_TRANSACTIONS)).then((finSnap) => {
        const b = writeBatch(db);
        let hasOps = false;
        const existingCloudIds = new Set<string>();

        finSnap.forEach((docSnap) => {
          if (LEGACY_SAMPLE_FINANCE_IDS.has(docSnap.id)) {
            b.delete(doc(db, PATHS.FINANCE_TRANSACTIONS, docSnap.id));
            hasOps = true;
          } else {
            existingCloudIds.add(docSnap.id);
          }
        });

        try {
          const rawLocal = localStorage.getItem('thidua_finance_transactions_v1');
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal) as FinanceTransaction[];
            if (Array.isArray(parsed)) {
              for (const ft of parsed) {
                if (
                  ft &&
                  ft.id &&
                  !LEGACY_SAMPLE_FINANCE_IDS.has(ft.id) &&
                  !existingCloudIds.has(ft.id)
                ) {
                  b.set(
                    doc(db, PATHS.FINANCE_TRANSACTIONS, ft.id),
                    sanitizeForFirestore(ft)
                  );
                  hasOps = true;
                }
              }
            }
          }
        } catch {
          // ignore parse error
        }

        if (hasOps) {
          b.commit().catch(console.error);
        }
      }).catch(console.error);

      // Ensure multi-class sample students for Lớp 10A1 and Lớp 11A2 are seeded if not present yet
      const hasMultiClassStudents = studentsSnap.docs.some((d) => {
        const st = d.data() as Student;
        return st.className === 'Lớp 10A1' || st.className === 'Lớp 11A2';
      });
      if (!hasMultiClassStudents) {
        const multiClassSeeds = DEFAULT_STUDENTS.filter(
          (st) => st.className === 'Lớp 10A1' || st.className === 'Lớp 11A2'
        );
        if (multiClassSeeds.length > 0) {
          const b = writeBatch(db);
          for (const st of multiClassSeeds) {
            b.set(doc(db, PATHS.STUDENTS, st.id), st);
          }
          b.commit().catch(console.error);
        }
      }

      // Check if access codes or class config need update to CN230876 and Bồ Công Lâm
      const codesDocRef = doc(db, PATHS.SETTINGS, PATHS.ACCESS_CODES_DOC);
      const configDocRef = doc(db, PATHS.SETTINGS, PATHS.CONFIG_DOC);
      // Asynchronously update if needed
      getDocs(collection(db, PATHS.SETTINGS)).then((settingsSnap) => {
        settingsSnap.forEach((d) => {
          if (d.id === PATHS.ACCESS_CODES_DOC) {
            const data = d.data() as AccessCodesConfig;
            if (data.teacher === 'GVCN2025') {
              setDoc(codesDocRef, { ...data, teacher: 'CN230876' }, { merge: true });
            }
          }
          if (d.id === PATHS.CONFIG_DOC) {
            const cfg = d.data() as ClassConfig;
            if (cfg.homeroomTeacher === 'Nguyễn Thị Bích Thủy') {
              setDoc(configDocRef, { ...cfg, homeroomTeacher: 'Bồ Công Lâm', className: 'Lớp 10A3', academicYear: '2026 - 2027', teacherEmail: 'boconglam@huynhtanphat.edu.vn', teacherPhone: '09845119015' }, { merge: true });
            }
          }
        });
      }).catch(console.error);
    }
  } catch (error) {
    console.error('Error initializing Firestore data:', error);
  }
}

// Subscribe to Realtime Students
export function subscribeToStudents(callback: (students: Student[]) => void) {
  return onSnapshot(
    collection(db, PATHS.STUDENTS),
    (snapshot) => {
      const list: Student[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as Student);
      });
      // Sort by code or ID
      list.sort((a, b) => a.code.localeCompare(b.code));
      callback(list);
    },
    (err) => console.error('Realtime students listener error:', err)
  );
}

// Subscribe to Realtime Daily Logs
export function subscribeToDailyLogs(callback: (logs: DailyLogEntry[]) => void) {
  return onSnapshot(
    collection(db, PATHS.DAILY_LOGS),
    (snapshot) => {
      const list: DailyLogEntry[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as DailyLogEntry);
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(list);
    },
    (err) => console.error('Realtime logs listener error:', err)
  );
}

// Subscribe to Realtime Manual Adjustments
export function subscribeToAdjustments(callback: (adjs: ManualScoreAdjustment[]) => void) {
  return onSnapshot(
    collection(db, PATHS.MANUAL_ADJUSTMENTS),
    (snapshot) => {
      const list: ManualScoreAdjustment[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as ManualScoreAdjustment);
      });
      callback(list);
    },
    (err) => console.error('Realtime adjustments listener error:', err)
  );
}

// Subscribe to Realtime Criteria Items
export function subscribeToCriteriaItems(callback: (items: CriteriaItem[]) => void) {
  return onSnapshot(
    collection(db, PATHS.CRITERIA_ITEMS),
    (snapshot) => {
      const list: CriteriaItem[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as CriteriaItem);
      });
      callback(list);
    },
    (err) => console.error('Realtime criteria listener error:', err)
  );
}

// Subscribe to Realtime Criteria Categories
export function subscribeToCategories(callback: (cats: CriteriaCategory[]) => void) {
  return onSnapshot(
    collection(db, PATHS.CRITERIA_CATEGORIES),
    (snapshot) => {
      const list: CriteriaCategory[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as CriteriaCategory);
      });
      callback(list);
    },
    (err) => console.error('Realtime categories listener error:', err)
  );
}

// Subscribe to Realtime Class Config
export function subscribeToClassConfig(callback: (config: ClassConfig) => void) {
  return onSnapshot(
    doc(db, PATHS.SETTINGS, PATHS.CONFIG_DOC),
    (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as ClassConfig);
      }
    },
    (err) => console.error('Realtime config listener error:', err)
  );
}

// Subscribe to Realtime Access Codes
export function subscribeToAccessCodes(callback: (codes: AccessCodesConfig) => void) {
  return onSnapshot(
    doc(db, PATHS.SETTINGS, PATHS.ACCESS_CODES_DOC),
    (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as AccessCodesConfig);
      }
    },
    (err) => console.error('Realtime access codes listener error:', err)
  );
}

// Subscribe to Realtime Notifications
export function subscribeToNotifications(callback: (notifs: NotificationRecord[]) => void) {
  return onSnapshot(
    collection(db, PATHS.NOTIFICATIONS),
    (snapshot) => {
      const list: NotificationRecord[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as NotificationRecord);
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(list);
    },
    (err) => console.error('Realtime notifications listener error:', err)
  );
}

// --- WRITE MUTATION FUNCTIONS (Synced to Cloud) ---

export async function cloudSaveStudent(student: Student) {
  await setDoc(doc(db, PATHS.STUDENTS, student.id), sanitizeForFirestore(student));
}

export async function cloudDeleteStudent(studentId: string) {
  await deleteDoc(doc(db, PATHS.STUDENTS, studentId));
}

export async function cloudBatchDeleteStudents(studentIds: string[]) {
  if (studentIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of studentIds) {
    batch.delete(doc(db, PATHS.STUDENTS, id));
  }
  await batch.commit();
}

export async function cloudBatchSaveStudents(students: Student[]) {
  if (students.length === 0) return;
  // Firestore batches allow up to 500 writes
  const chunks: Student[][] = [];
  for (let i = 0; i < students.length; i += 400) {
    chunks.push(students.slice(i, i + 400));
  }
  for (const chunk of chunks) {
    const batch = writeBatch(db);
    for (const st of chunk) {
      batch.set(doc(db, PATHS.STUDENTS, st.id), sanitizeForFirestore(st));
    }
    await batch.commit();
  }
}

export async function cloudSaveDailyLog(log: DailyLogEntry) {
  await setDoc(doc(db, PATHS.DAILY_LOGS, log.id), sanitizeForFirestore(log));
}

export async function cloudDeleteDailyLog(logId: string) {
  await deleteDoc(doc(db, PATHS.DAILY_LOGS, logId));
}

export async function cloudSaveManualAdjustment(adj: ManualScoreAdjustment) {
  await setDoc(doc(db, PATHS.MANUAL_ADJUSTMENTS, adj.id), sanitizeForFirestore(adj));
}

export async function cloudDeleteManualAdjustment(adjId: string) {
  await deleteDoc(doc(db, PATHS.MANUAL_ADJUSTMENTS, adjId));
}

export async function cloudSaveClassConfig(config: ClassConfig) {
  await setDoc(doc(db, PATHS.SETTINGS, PATHS.CONFIG_DOC), sanitizeForFirestore(config));
}

export async function cloudSaveAccessCodes(codes: AccessCodesConfig) {
  await setDoc(doc(db, PATHS.SETTINGS, PATHS.ACCESS_CODES_DOC), sanitizeForFirestore(codes));
}

export async function cloudSaveCriteriaItems(items: CriteriaItem[]) {
  const batch = writeBatch(db);
  for (const it of items) {
    batch.set(doc(db, PATHS.CRITERIA_ITEMS, it.id), sanitizeForFirestore(it));
  }
  await batch.commit();
}

export async function cloudSaveCategories(cats: CriteriaCategory[]) {
  const batch = writeBatch(db);
  for (const c of cats) {
    batch.set(doc(db, PATHS.CRITERIA_CATEGORIES, c.id), sanitizeForFirestore(c));
  }
  await batch.commit();
}

export async function cloudSaveNotification(notif: NotificationRecord) {
  await setDoc(doc(db, PATHS.NOTIFICATIONS, notif.id), sanitizeForFirestore(notif));
}

// Subscribe to Realtime Delegated Users
export function subscribeToDelegatedUsers(callback: (users: DelegatedUser[]) => void) {
  return onSnapshot(
    collection(db, PATHS.DELEGATED_USERS),
    (snapshot) => {
      const list: DelegatedUser[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as DelegatedUser);
      });
      list.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
      callback(list);
    },
    (err) => {
      console.warn('Realtime delegated users sync fallback:', err);
    }
  );
}

export async function cloudSaveDelegatedUser(user: DelegatedUser) {
  await setDoc(doc(db, PATHS.DELEGATED_USERS, user.id), sanitizeForFirestore(user));
}

export async function cloudDeleteDelegatedUser(userId: string) {
  await deleteDoc(doc(db, PATHS.DELEGATED_USERS, userId));
}

export async function cloudBatchSaveDelegatedUsers(users: DelegatedUser[]) {
  const batch = writeBatch(db);
  for (const u of users) {
    batch.set(doc(db, PATHS.DELEGATED_USERS, u.id), sanitizeForFirestore(u));
  }
  await batch.commit();
}

// Subscribe to Realtime Scheduled Activities
export function subscribeToScheduledActivities(
  callback: (activities: ScheduledActivity[], fromCache: boolean) => void
) {
  return onSnapshot(
    collection(db, PATHS.SCHEDULED_ACTIVITIES),
    (snapshot) => {
      const list: ScheduledActivity[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as ScheduledActivity);
      });
      list.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
      callback(list, snapshot.metadata.fromCache);
    },
    (err) => {
      console.warn('Realtime scheduled activities sync fallback:', err);
    }
  );
}

export async function cloudSaveScheduledActivity(activity: ScheduledActivity) {
  await setDoc(doc(db, PATHS.SCHEDULED_ACTIVITIES, activity.id), sanitizeForFirestore(activity));
}

export async function cloudDeleteScheduledActivity(activityId: string) {
  await deleteDoc(doc(db, PATHS.SCHEDULED_ACTIVITIES, activityId));
}

export async function cloudBatchDeleteScheduledActivities(activityIds: string[]) {
  if (activityIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of activityIds) {
    batch.delete(doc(db, PATHS.SCHEDULED_ACTIVITIES, id));
  }
  await batch.commit();
}

export async function cloudBatchSaveScheduledActivities(activities: ScheduledActivity[]) {
  if (activities.length === 0) return;
  const chunks: ScheduledActivity[][] = [];
  for (let i = 0; i < activities.length; i += 400) {
    chunks.push(activities.slice(i, i + 400));
  }
  for (const chunk of chunks) {
    const batch = writeBatch(db);
    for (const act of chunk) {
      batch.set(
        doc(db, PATHS.SCHEDULED_ACTIVITIES, act.id),
        sanitizeForFirestore(act)
      );
    }
    await batch.commit();
  }
}

// Subscribe to Realtime Homeroom Classes (Multi-class management)
export function subscribeToHomeroomClasses(callback: (classes: HomeroomClass[]) => void) {
  return onSnapshot(
    collection(db, PATHS.HOMEROOM_CLASSES),
    (snapshot) => {
      const list: HomeroomClass[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as HomeroomClass);
      });
      list.sort((a, b) => a.className.localeCompare(b.className));
      callback(list);
    },
    (err) => {
      console.warn('Realtime homeroom classes sync fallback:', err);
    }
  );
}

export async function cloudSaveHomeroomClass(cls: HomeroomClass) {
  await setDoc(doc(db, PATHS.HOMEROOM_CLASSES, cls.id), sanitizeForFirestore(cls));
}

export async function cloudDeleteHomeroomClass(classId: string) {
  await deleteDoc(doc(db, PATHS.HOMEROOM_CLASSES, classId));
}

// Subscribe to Realtime Finance Transactions (Treasurer thu/chi)
export function subscribeToFinanceTransactions(
  callback: (transactions: FinanceTransaction[], fromCache: boolean) => void
) {
  return onSnapshot(
    collection(db, PATHS.FINANCE_TRANSACTIONS),
    (snapshot) => {
      const list: FinanceTransaction[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as FinanceTransaction);
      });
      list.sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? -1 : 1;
        return a.createdAt > b.createdAt ? -1 : 1;
      });
      callback(list, snapshot.metadata.fromCache);
    },
    (err) => {
      console.warn('Realtime finance transactions sync fallback:', err);
    }
  );
}

export async function cloudSaveFinanceTransaction(tx: FinanceTransaction) {
  await setDoc(
    doc(db, PATHS.FINANCE_TRANSACTIONS, tx.id),
    sanitizeForFirestore(tx)
  );
}

export async function cloudBatchSaveFinanceTransactions(
  txs: FinanceTransaction[]
) {
  if (txs.length === 0) return;
  const chunks: FinanceTransaction[][] = [];
  for (let i = 0; i < txs.length; i += 400) {
    chunks.push(txs.slice(i, i + 400));
  }
  for (const chunk of chunks) {
    const batch = writeBatch(db);
    for (const tx of chunk) {
      batch.set(
        doc(db, PATHS.FINANCE_TRANSACTIONS, tx.id),
        sanitizeForFirestore(tx)
      );
    }
    await batch.commit();
  }
}

export async function cloudDeleteFinanceTransaction(txId: string) {
  await deleteDoc(doc(db, PATHS.FINANCE_TRANSACTIONS, txId));
}

export async function cloudBatchDeleteFinanceTransactions(txIds: string[]) {
  if (txIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of txIds) {
    batch.delete(doc(db, PATHS.FINANCE_TRANSACTIONS, id));
  }
  await batch.commit();
}

export async function cloudSaveFinanceReportSummary(report: FinanceReportSummary) {
  await setDoc(
    doc(db, PATHS.FINANCE_REPORTS, report.id),
    sanitizeForFirestore(report)
  );
}

export async function cloudBatchSaveFinanceReportSummaries(
  reports: FinanceReportSummary[]
) {
  if (reports.length === 0) return;
  const batch = writeBatch(db);
  for (const rep of reports) {
    batch.set(
      doc(db, PATHS.FINANCE_REPORTS, rep.id),
      sanitizeForFirestore(rep)
    );
  }
  await batch.commit();
}



