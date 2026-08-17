import { createContext, type ButtonHTMLAttributes, type FormEvent, type HTMLAttributes, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AlertCircle, ArrowUpRight, BarChart3, BriefcaseBusiness, Building2, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Coins, Database, Fingerprint, Globe2, LayoutDashboard, LifeBuoy, Menu, Network, Plus, RefreshCw, Search, ShieldCheck, SlidersHorizontal, Users, X, Zap } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { ErrorBoundary, type ErrorFallbackProps } from '@/components/error-boundary';
import NotFound from '@/pages/not-found';
import {
  useGetWorkspace, useGetDashboardSummary, useListDepartments, useCreateDepartment,
  useListBranches, useCreateBranch, useListEmployees, useCreateEmployee, useGetEmployee,
  useUpdateEmployee, useGetAttendanceToday, useListAttendanceHistory, useCheckIn, useCheckOut, useCorrectAttendance,
  useListLeaveBalances, useListLeaveRequests, useCreateLeaveRequest, useDecideLeaveRequest,
  useListPermissionRequests, useCreatePermissionRequest, useDecidePermissionRequest,
  useGetAttendanceRules, useUpdateAttendanceRules, useGetAttendanceReport,
  useListPayrollPeriods, useCreatePayrollPeriod, useCalculatePayroll, useGetPayrollCalculation, useFinalizePayroll,
  useListPayrollAdjustments, useCreatePayrollAdjustment, useDeletePayrollAdjustment,
  useListDevices, useCreateDevice, useSyncDevice, useTestDeviceConnection,
  useListDeviceMappings, useCreateDeviceMapping, useDeleteDeviceMapping, useListAttendanceLocations, useCreateAttendanceLocation, useUpdateAttendanceLocation,
  useGetSubscription, useListPlatformCompanies,
  getGetWorkspaceQueryKey, getGetDashboardSummaryQueryKey, getListDepartmentsQueryKey,
  getListBranchesQueryKey, getListEmployeesQueryKey, getGetEmployeeQueryKey,
  getGetAttendanceTodayQueryKey, getListAttendanceHistoryQueryKey, getListLeaveBalancesQueryKey,
  getListLeaveRequestsQueryKey, getListPermissionRequestsQueryKey, getGetAttendanceRulesQueryKey,
   getGetAttendanceReportQueryKey, getListPayrollPeriodsQueryKey, getGetPayrollCalculationQueryKey, getListPayrollAdjustmentsQueryKey,
   getListDevicesQueryKey, getListDeviceMappingsQueryKey,
   getListAttendanceLocationsQueryKey,
  getGetSubscriptionQueryKey, getListPlatformCompaniesQueryKey,
} from '@workspace/api-client-react';

const queryClient = new QueryClient();

type Locale = 'en' | 'ar' | 'fr' | 'de';
type WorkspaceRole = 'platform_owner' | 'company_owner' | 'manager' | 'employee';
type NavItem = {
  href: string;
  key: keyof typeof copy.en;
  icon: typeof LayoutDashboard;
  roles: WorkspaceRole[];
  capability?: string;
};

const nav: NavItem[] = [
  { href: '/', key: 'overview', icon: LayoutDashboard, roles: ['platform_owner', 'company_owner', 'manager', 'employee'] },
  { href: '/employees', key: 'employees', icon: Users, roles: ['platform_owner', 'company_owner', 'manager'], capability: 'employees.view' },
  { href: '/attendance', key: 'attendance', icon: Clock3, roles: ['platform_owner', 'company_owner', 'manager', 'employee'], capability: 'attendance.view' },
  { href: '/requests', key: 'requests', icon: CalendarDays, roles: ['platform_owner', 'company_owner', 'manager', 'employee'] },
  { href: '/rules', key: 'rules', icon: SlidersHorizontal, roles: ['platform_owner', 'company_owner'], capability: 'attendance.correct' },
  { href: '/reports', key: 'reports', icon: BarChart3, roles: ['platform_owner', 'company_owner', 'manager'], capability: 'reports.view' },
  { href: '/payroll', key: 'payroll', icon: Coins, roles: ['platform_owner', 'company_owner'], capability: 'payroll.view' },
  { href: '/devices', key: 'devices', icon: Fingerprint, roles: ['platform_owner', 'company_owner'] },
];
const secondaryNav: NavItem[] = [
  { href: '/subscription', key: 'subscription', icon: Zap, roles: ['platform_owner', 'company_owner'], capability: 'payroll.view' },
  { href: '/platform', key: 'platformOwner', icon: Network, roles: ['platform_owner'], capability: 'platform.view' },
];

const copy = {
  en: {
    overview: 'Overview', employees: 'Employees', attendance: 'Attendance', requests: 'Requests',
    rules: 'Rules', reports: 'Reports', payroll: 'Payroll', devices: 'Devices',
     subscription: 'Subscription', platformOwner: 'Platform owner', workspace: 'Workspace',
     departmentOperations: 'Operations', departmentPeopleCulture: 'People & Culture',
     branchAlexandriaHub: 'Alexandria Hub', branchCairoHq: 'Cairo HQ',
     cityAlexandria: 'Alexandria', cityCairo: 'Cairo', planBusiness: 'Business',
     deviceCairoEntranceReader: 'Cairo entrance reader',
     manufacturerGenericBiometricReader: 'Generic biometric reader', modelAdapterPending: 'Adapter pending',
    account: 'Account', operationsDesk: 'operations desk', activeWorkspace: 'Active workspace',
    support: 'Support', language: 'Language', demoSafe: 'Demo-safe workspace',
    openNavigation: 'Open navigation', closeNavigation: 'Close navigation',
     languageEnglish: 'English', languageArabic: 'Arabic', languageFrench: 'French', languageGerman: 'German',
      roleEmployee: 'Employee', roleManager: 'Manager', roleCompanyOwner: 'Company owner', rolePlatformOwner: 'Platform owner', fallbackWorkspaceName: 'VAR HR workspace',
     errorTitle: 'Something went wrong', errorDetail: 'This part of the app hit an error. The rest of the app is still running.', tryAgain: 'Try again',
     authNotConnected: 'Authentication is not connected. Data remains scoped to the active API workspace.',
     retry: 'Retry', closeDialog: 'Close dialog',
     operationalFeedLoadFailed: 'The operational feed could not be loaded.',
     checkWorkspace: 'Check the workspace connection and try again.',
     notAvailable: 'Not available',
      statusActive: 'Active', statusInactive: 'Inactive', statusLocked: 'Locked', statusConnected: 'Connected', statusApproved: 'Approved',
     statusPresent: 'Present', statusLate: 'Late', statusCalculated: 'Calculated', statusFinalized: 'Finalized', statusConfigured: 'Configured',
     statusCompleted: 'Completed', statusAttention: 'Attention', statusPending: 'Pending',
     statusTrial: 'Trial', statusDraft: 'Draft', statusSyncing: 'Syncing',
     statusIncomplete: 'Incomplete', statusRejected: 'Rejected', statusOffline: 'Offline',
     statusSuspended: 'Suspended', statusPastDue: 'Past due', statusAbsent: 'Absent',
      statusOutsideGeofence: 'Outside geofence',
       statusNotConfigured: 'Not configured', statusAdapterPending: 'Adapter pending',
       statusUnavailable: 'Unavailable', statusCancelled: 'Cancelled',
       statusOnLeave: 'On leave', statusHoliday: 'Holiday',
       severityInfo: 'Info', severityWarning: 'Warning', severityCritical: 'Critical',
      present: 'Present', late: 'Late', absent: 'Absent',
      mondayOperationalOverview: 'Monday · operational overview',
      goodMorningAmina: 'Good morning, Amina.',
      decisionSurfaceReviewExceptions: 'Decision surface for {date}. Review the exceptions first.',
      liveWorkspace: 'Live workspace',
      todayAtAGlance: 'Today at a glance',
      peopleAccountedFor: 'people accounted for',
      lateAbsent: '{late} late · {absent} absent',
      presencePercent: '{percent}% presence',
      requestsToDecide: 'Requests to decide',
      openQueue: 'Open queue →',
      payrollPosture: 'Payroll posture',
      inspectCalculation: 'Inspect calculation →',
      signalsRequiringAttention: 'Signals requiring attention',
      exceptionsSurfaced: 'Exceptions are intentionally surfaced, not buried.',
      noAlertsInQueue: 'No alerts in the queue',
      operatingPictureClean: 'The operating picture is clean right now.',
      operatingFootprint: 'Operating footprint',
      activeTenantStructured: 'How the active tenant is structured.',
      branchesDepartmentsDevicesConnected: '{branches} branches · {departments} departments · {connected}/{total} devices connected',
      workforceRegistry: 'Workforce registry',
      searchReviewMaintainPeople: 'Search, review, and maintain the people behind the operating picture.',
      addEmployee: 'Add employee',
      searchByNameNumberEmail: 'Search by name, number, or email',
      allStatuses: 'All statuses',
      employee: 'Employee',
      department: 'Department',
      branch: 'Branch',
      role: 'Role',
      joined: 'Joined',
      noEmployeesMatch: 'No employees match this view',
      adjustSearchOrAddFirstEmployee: 'Adjust the search or add the first employee to this tenant.',
      firstName: 'First name',
      lastName: 'Last name',
      email: 'Email',
      monthlySalary: 'Monthly salary',
      select: 'Select',
      createDepartment: 'Create department',
      departmentName: 'Department name',
      createBranch: 'Create branch',
      branchName: 'Branch name',
      branchCity: 'Branch city',
      cancel: 'Cancel',
      saving: 'Saving…',
      createEmployee: 'Create employee',
      employeeProfile: 'Employee profile',
      employeeNumber: 'Employee number',
      salary: 'Salary',
      markInactive: 'Mark inactive',
      reactivateEmployee: 'Reactivate employee',
      employeeAddedToWorkspace: 'Employee added to the workspace',
      couldNotCreateEmployee: 'Could not create employee',
      departmentCreated: 'Department created',
      branchCreated: 'Branch created',
      employeeStatusUpdated: 'Employee status updated',
      currentEmployeeContext: 'Current employee context',
      noEmployeeContext: 'No employee context',
      apiWillIdentifySignedInEmployee: 'The API will identify the signed-in employee.',
      status: 'Status',
      scheduledStart: 'Scheduled start',
      checkInNow: 'Check in now',
      checkOutNow: 'Check out now',
      webEventLocationPolicy: 'Web event · location policy is evaluated by the API',
      todayRegister: 'Today’s register',
      loadingOperationalDate: 'Loading operational date',
      noAttendanceRecordsYet: 'No attendance records yet',
      whenDayStartsEventsAppearHere: 'When the day starts, events will appear here.',
      date: 'Date',
      checkIn: 'Check in',
      checkOut: 'Check out',
      hours: 'Hours',
      noHistoryFound: 'No history found',
      attendanceHistoryWillPopulate: 'Attendance history will populate once events are recorded.',
      requestSubmitted: 'Request submitted',
      couldNotSubmitRequest: 'Could not submit request',
      requestApproved: 'Request approved',
      requestRejected: 'Request rejected',
      leaveBalances: 'Leave balances',
      daysRemaining: 'days remaining',
      queueHygiene: 'Queue hygiene',
      pendingDecisionsAcrossBothRequestTypes: 'pending decisions across both request types',
      leave: 'Leave',
      permission: 'Permission',
      records: 'records',
      theDecisionQueueIsClear: 'The decision queue is clear',
      newLeaveAndPermissionRequestsWillAppearHere: 'New leave and permission requests will appear here.',
      createRequest: 'Create request',
      newRequest: 'New {kind} request',
      type: 'Type',
      reason: 'Reason',
      from: 'From',
      to: 'To',
      start: 'Start',
      end: 'End',
      submitRequest: 'Submit request',
      annualLeave: 'Annual leave',
      reviewedInOperationsQueue: 'Reviewed in operations queue',
      notApprovedAtThisTime: 'Not approved at this time',
      workingHours: 'Working hours',
      changesApplyEffectiveDate: 'Changes apply from the effective date. No legal or statutory interpretation is implied.',
      workStarts: 'Work starts',
      workEnds: 'Work ends',
      gracePeriodMinutes: 'Grace period (minutes)',
      overtimeAfterMinutes: 'Overtime after (minutes)',
      locationVerification: 'Location verification',
      gpsPolicy: 'GPS policy',
      disabled: 'Disabled',
      optional: 'Optional',
      required: 'Required',
      locationRadiusMeters: 'Location radius (meters)',
      explainabilityByDefault: 'Explainability by default',
      attendanceExceptionsRecorded: 'Attendance exceptions record their source, location posture, and a human-readable explanation for review.',
      saveAttendancePolicy: 'Save attendance policy',
      attendancePolicyUpdated: 'Attendance policy updated',
      savingPolicy: 'Saving policy…',
      evidenceAnalysis: 'Evidence & analysis',
      attendanceReports: 'Attendance reports',
      previewSelectedPeriod: 'Preview the selected period before exporting through your connected workflow.',
      refreshPreview: 'Refresh preview',
      previewReport: 'Preview report',
      overtimeHours: 'Overtime hours',
      employeeDetail: 'Employee detail',
      chooseReportingWindow: 'Choose a reporting window',
      setDatesAbovePreview: 'Set the dates above to preview attendance evidence.',
      generalPayrollOperations: 'General payroll operations',
      explainableCalculationHistory: 'Explainable calculation history using configured workforce inputs. This is not statutory tax advice.',
      periods: 'Periods',
      selectAPeriodToInspectOrRecalculate: 'Select a period to inspect or recalculate.',
      noPayrollPeriods: 'No payroll periods',
      periodsSuppliedByApi: 'Periods are supplied by the operational API.',
      calculationHistory: 'Calculation history',
      calculated: 'Calculated',
      calculationExplanation: 'Calculation explanation',
      selectPeriodToCreatePreview: 'Choose Calculate to create an explainable calculation preview.',
      payrollCalculationReady: 'Payroll calculation ready',
      calculationCouldNotBeCompleted: 'Calculation could not be completed',
      calculate: 'Calculate',
      calculating: 'Calculating…',
      deviceConfigurationAdded: 'Device configuration added',
      couldNotAddDevice: 'Could not add device',
      connectedOperations: 'Connected operations',
      biometricDevices: 'Biometric devices',
      configurationVisibleAdapterHonest: 'Configuration is visible here; adapter availability is reported honestly.',
      addDevice: 'Add device',
      noBiometricDevicesConfigured: 'No biometric devices configured',
      addDeviceToMakeAdapterStateVisible: 'Add a device to make its adapter state visible.',
      addConfiguration: 'Add configuration',
      sync: 'Sync',
      syncRequested: 'Sync requested',
      syncRequestUnavailable: 'Sync request unavailable',
      addBiometricDevice: 'Add biometric device',
      deviceName: 'Device name',
      manufacturer: 'Manufacturer',
      model: 'Model',
      branchSelect: 'Branch',
      selectBranch: 'Select branch',
      planCapacity: 'Plan & capacity',
      usageAndEntitlements: 'Usage and entitlements for the active workspace.',
      currentPlan: 'Current plan',
      activeEmployees: 'Active employees',
      seatsRemaining: 'seats remaining',
      includedCapabilities: 'Included capabilities',
      planChangesManaged: 'Plan changes are managed through your account team. No billing action is simulated here.',
      separateAdministrationSurface: 'Separate administration surface',
      crossTenantVisibility: 'Cross-tenant visibility for platform operations. Company actions are intentionally read-only in this surface.',
      platformScope: 'Platform scope',
      company: 'Company',
      plan: 'Plan',
      seats: 'Seats',
      lastActivity: 'Last activity',
      noCompaniesInPlatformScope: 'No companies in platform scope',
      platformApiReturnedNoTenants: 'The platform API returned no tenants for this workspace.',
      notFoundTitle: '404 Page Not Found',
      notFoundDetail: 'Did you forget to add the page to the router?',
  },
  ar: {
    overview: 'نظرة عامة', employees: 'الموظفون', attendance: 'الحضور', requests: 'الطلبات',
    rules: 'القواعد', reports: 'التقارير', payroll: 'الرواتب', devices: 'الأجهزة',
     subscription: 'الاشتراك', platformOwner: 'مالك المنصة', workspace: 'مساحة العمل',
     departmentOperations: 'العمليات', departmentPeopleCulture: 'الأفراد والثقافة',
     branchAlexandriaHub: 'مركز الإسكندرية', branchCairoHq: 'المقر الرئيسي بالقاهرة',
     cityAlexandria: 'الإسكندرية', cityCairo: 'القاهرة', planBusiness: 'الأعمال',
     deviceCairoEntranceReader: 'قارئ مدخل القاهرة',
     manufacturerGenericBiometricReader: 'قارئ بصمة عام', modelAdapterPending: 'الموصل قيد الإعداد',
    account: 'الحساب', operationsDesk: 'مكتب العمليات', activeWorkspace: 'مساحة العمل النشطة',
    support: 'الدعم', language: 'اللغة', demoSafe: 'مساحة عمل آمنة للعرض',
    openNavigation: 'فتح التنقل', closeNavigation: 'إغلاق التنقل',
     languageEnglish: 'الإنجليزية', languageArabic: 'العربية', languageFrench: 'الفرنسية', languageGerman: 'الألمانية',
      roleEmployee: 'الموظف', roleManager: 'المدير', roleCompanyOwner: 'مالك الشركة', rolePlatformOwner: 'مالك المنصة', fallbackWorkspaceName: 'مساحة عمل VAR HR',
     errorTitle: 'حدث خطأ ما', errorDetail: 'حدث خطأ في هذا الجزء من التطبيق. لا يزال باقي التطبيق قيد التشغيل.', tryAgain: 'حاول مرة أخرى',
     notFoundTitle: '404 الصفحة غير موجودة', notFoundDetail: 'هل نسيت إضافة الصفحة إلى الموجّه؟',
     authNotConnected: 'المصادقة غير متصلة. تظل البيانات محصورة في مساحة عمل API النشطة.',
     retry: 'إعادة المحاولة', closeDialog: 'إغلاق النافذة',
     operationalFeedLoadFailed: 'تعذر تحميل موجز العمليات.',
     checkWorkspace: 'تحقق من اتصال مساحة العمل وحاول مرة أخرى.',
     notAvailable: 'غير متاح',
      statusActive: 'نشط', statusInactive: 'غير نشط', statusLocked: 'مقفل', statusConnected: 'متصل', statusApproved: 'موافق عليه',
     statusPresent: 'حاضر', statusLate: 'متأخر', statusCalculated: 'تم الحساب', statusFinalized: 'معتمد نهائياً', statusConfigured: 'مُعد',
     statusCompleted: 'مكتمل', statusAttention: 'يحتاج إلى انتباه', statusPending: 'قيد الانتظار',
     statusTrial: 'تجريبي', statusDraft: 'مسودة', statusSyncing: 'جارٍ المزامنة',
     statusIncomplete: 'غير مكتمل', statusRejected: 'مرفوض', statusOffline: 'غير متصل',
     statusSuspended: 'موقوف', statusPastDue: 'متأخر السداد', statusAbsent: 'غائب',
     statusOutsideGeofence: 'خارج النطاق الجغرافي',
      statusNotConfigured: 'غير مُعد', statusAdapterPending: 'الموصل قيد الانتظار',
      statusUnavailable: 'غير متاح', statusCancelled: 'ملغى',
      statusOnLeave: 'في إجازة', statusHoliday: 'عطلة',
      severityInfo: 'معلومة', severityWarning: 'تحذير', severityCritical: 'حرج',
      present: 'حاضر', late: 'متأخر', absent: 'غائب',
  },
  fr: {
    overview: 'Vue d’ensemble', employees: 'Employés', attendance: 'Présence', requests: 'Demandes',
    rules: 'Règles', reports: 'Rapports', payroll: 'Paie', devices: 'Appareils',
     subscription: 'Abonnement', platformOwner: 'Propriétaire de la plateforme', workspace: 'Espace de travail',
     departmentOperations: 'Opérations', departmentPeopleCulture: 'People & Culture',
     branchAlexandriaHub: 'Centre d’Alexandrie', branchCairoHq: 'Siège du Caire',
     cityAlexandria: 'Alexandrie', cityCairo: 'Le Caire', planBusiness: 'Business',
     deviceCairoEntranceReader: 'Lecteur d’entrée du Caire',
     manufacturerGenericBiometricReader: 'Lecteur biométrique générique', modelAdapterPending: 'Adaptateur en attente',
    account: 'Compte', operationsDesk: 'bureau des opérations', activeWorkspace: 'Espace actif',
    support: 'Assistance', language: 'Langue', demoSafe: 'Espace de démonstration sécurisé',
    openNavigation: 'Ouvrir la navigation', closeNavigation: 'Fermer la navigation',
     languageEnglish: 'Anglais', languageArabic: 'Arabe', languageFrench: 'Français', languageGerman: 'Allemand',
      roleEmployee: 'Employé', roleManager: 'Manager', roleCompanyOwner: 'Propriétaire de l’entreprise', rolePlatformOwner: 'Propriétaire de la plateforme', fallbackWorkspaceName: 'Espace de travail VAR HR',
     errorTitle: 'Une erreur est survenue', errorDetail: 'Cette partie de l’application a rencontré une erreur. Le reste de l’application fonctionne toujours.', tryAgain: 'Réessayer',
     authNotConnected: 'L’authentification n’est pas connectée. Les données restent liées à l’espace API actif.',
     retry: 'Réessayer', closeDialog: 'Fermer la boîte de dialogue',
     operationalFeedLoadFailed: 'Le flux opérationnel n’a pas pu être chargé.',
     checkWorkspace: 'Vérifiez la connexion à l’espace de travail puis réessayez.',
     notAvailable: 'Indisponible',
      statusActive: 'Actif', statusInactive: 'Inactif', statusLocked: 'Verrouillé', statusConnected: 'Connecté', statusApproved: 'Approuvé',
     statusPresent: 'Présent', statusLate: 'En retard', statusCalculated: 'Calculé', statusFinalized: 'Finalisé', statusConfigured: 'Configuré',
     statusCompleted: 'Terminé', statusAttention: 'Attention', statusPending: 'En attente',
     statusTrial: 'Essai', statusDraft: 'Brouillon', statusSyncing: 'Synchronisation',
     statusIncomplete: 'Incomplet', statusRejected: 'Refusé', statusOffline: 'Hors ligne',
     statusSuspended: 'Suspendu', statusPastDue: 'Impayé', statusAbsent: 'Absent',
     statusOutsideGeofence: 'Hors périmètre',
      statusNotConfigured: 'Non configuré', statusAdapterPending: 'Adaptateur en attente',
      statusUnavailable: 'Indisponible', statusCancelled: 'Annulé',
      statusOnLeave: 'En congé', statusHoliday: 'Jour férié',
      severityInfo: 'Info', severityWarning: 'Avertissement', severityCritical: 'Critique',
      present: 'Présent', late: 'En retard', absent: 'Absent',
  },
  de: {
    overview: 'Übersicht', employees: 'Mitarbeitende', attendance: 'Anwesenheit', requests: 'Anfragen',
    rules: 'Regeln', reports: 'Berichte', payroll: 'Lohnabrechnung', devices: 'Geräte',
     subscription: 'Abonnement', platformOwner: 'Plattforminhaber', workspace: 'Arbeitsbereich',
     departmentOperations: 'Operations', departmentPeopleCulture: 'People & Culture',
     branchAlexandriaHub: 'Standort Alexandria', branchCairoHq: 'Hauptsitz Kairo',
     cityAlexandria: 'Alexandria', cityCairo: 'Kairo', planBusiness: 'Business',
     deviceCairoEntranceReader: 'Lesegerät am Eingang Kairo',
     manufacturerGenericBiometricReader: 'Generisches biometrisches Lesegerät', modelAdapterPending: 'Adapter steht aus',
    account: 'Konto', operationsDesk: 'Operationsbereich', activeWorkspace: 'Aktiver Arbeitsbereich',
    support: 'Support', language: 'Sprache', demoSafe: 'Sicherer Demo-Arbeitsbereich',
    openNavigation: 'Navigation öffnen', closeNavigation: 'Navigation schließen',
     languageEnglish: 'Englisch', languageArabic: 'Arabisch', languageFrench: 'Französisch', languageGerman: 'Deutsch',
      roleEmployee: 'Mitarbeitender', roleManager: 'Manager', roleCompanyOwner: 'Unternehmensinhaber', rolePlatformOwner: 'Plattforminhaber', fallbackWorkspaceName: 'VAR HR-Arbeitsbereich',
     errorTitle: 'Ein Fehler ist aufgetreten', errorDetail: 'In diesem Teil der Anwendung ist ein Fehler aufgetreten. Der Rest der Anwendung läuft weiter.', tryAgain: 'Erneut versuchen',
     authNotConnected: 'Die Authentifizierung ist nicht verbunden. Daten bleiben auf den aktiven API-Arbeitsbereich begrenzt.',
     retry: 'Erneut versuchen', closeDialog: 'Dialog schließen',
     operationalFeedLoadFailed: 'Der operative Feed konnte nicht geladen werden.',
     checkWorkspace: 'Prüfen Sie die Arbeitsbereichsverbindung und versuchen Sie es erneut.',
     notAvailable: 'Nicht verfügbar',
      statusActive: 'Aktiv', statusInactive: 'Inaktiv', statusLocked: 'Gesperrt', statusConnected: 'Verbunden', statusApproved: 'Genehmigt',
     statusPresent: 'Anwesend', statusLate: 'Verspätet', statusCalculated: 'Berechnet', statusFinalized: 'Finalisiert', statusConfigured: 'Konfiguriert',
     statusCompleted: 'Abgeschlossen', statusAttention: 'Achtung', statusPending: 'Ausstehend',
     statusTrial: 'Testphase', statusDraft: 'Entwurf', statusSyncing: 'Synchronisierung',
     statusIncomplete: 'Unvollständig', statusRejected: 'Abgelehnt', statusOffline: 'Offline',
     statusSuspended: 'Gesperrt', statusPastDue: 'Überfällig', statusAbsent: 'Abwesend',
     statusOutsideGeofence: 'Außerhalb des Bereichs',
      statusNotConfigured: 'Nicht konfiguriert', statusAdapterPending: 'Adapter steht aus',
      statusUnavailable: 'Nicht verfügbar', statusCancelled: 'Abgebrochen',
      statusOnLeave: 'Im Urlaub', statusHoliday: 'Feiertag',
      severityInfo: 'Info', severityWarning: 'Warnung', severityCritical: 'Kritisch',
      present: 'Anwesend', late: 'Verspätet', absent: 'Abwesend',
  },
} as const;

const pageCopy = {
  en: {
    employeesEyebrow: 'Workforce registry', employeesTitle: 'Employees', employeesDetail: 'Search, review, and maintain the people behind the operating picture.',
    searchEmployees: 'Search by name, number, or email', allStatuses: 'All statuses', active: 'Active', inactive: 'Inactive',
    addEmployee: 'Add employee', noEmployeesMatch: 'No employees match this view', adjustEmployeeSearch: 'Adjust the search or add the first employee to this tenant.',
    selectOption: 'Select', createDepartmentPrompt: 'Department name', createBranchPrompt: 'Branch name', branchCityPrompt: 'Branch city',
    employeeStatusUpdated: 'Employee status updated', employeeAdded: 'Employee added to the workspace', couldNotCreateEmployee: 'Could not create employee',
    departmentCreated: 'Department created', branchCreated: 'Branch created', save: 'Save', saving: 'Saving…', createEmployee: 'Create employee',
    employeeProfile: 'Employee profile', employeeNumber: 'Employee number', salary: 'Salary', markInactive: 'Mark inactive', reactivateEmployee: 'Reactivate employee',
    currentEmployeeContext: 'Current employee context', noEmployeeContext: 'No employee context', identifyEmployee: 'The API will identify the signed-in employee.',
    scheduledStart: 'Scheduled start', checkInNow: 'Check in now', checkOutNow: 'Check out now', webEventPolicy: 'Web event · location policy is evaluated by the API',
     today: 'Today', history: 'History', todayRegister: 'Today’s register', loadingOperationalDate: 'Loading operational date',
     noAttendanceRecords: 'No attendance records yet', attendanceWillAppear: 'When the day starts, events will appear here.',
     noHistory: 'No history found', historyWillAppear: 'Attendance history will populate once events are recorded.',
     companyAttendanceView: 'Company attendance view', attendanceFilters: 'Filter attendance history', filterFrom: 'From date', filterTo: 'To date', allEmployees: 'All employees', clearFilters: 'Clear filters', missing: 'Missing',
     correctAttendance: 'Correct attendance', correctionReason: 'Correction reason', correctionReasonPlaceholder: 'Explain the correction for the audit trail', saveCorrection: 'Save correction', attendanceCorrectionUpdated: 'Attendance correction saved', attendanceCorrectionFailed: 'Could not save attendance correction',
    checkInRecorded: 'Check-in recorded', checkOutRecorded: 'Check-out recorded', attendanceNotAccepted: 'Attendance event was not accepted',
    decisionQueue: 'Decision queue', requestsTitle: 'Requests', requestsDetail: 'Approve with context. Every decision stays attached to the request.',
    newRequest: 'New request', leaveBalances: 'Leave balances', daysRemaining: 'days remaining', queueHygiene: 'Queue hygiene',
    pendingDecisions: 'pending decisions across both request types', leave: 'Leave', permission: 'Permission', records: 'records',
    queueClear: 'The decision queue is clear', requestsAppear: 'New leave and permission requests will appear here.', createRequest: 'Create request',
     requestSubmitted: 'Request submitted', couldNotSubmitRequest: 'Could not submit request', requestApproved: 'Request approved', requestRejected: 'Request rejected',
     decisionReason: 'Decision reason', decisionReasonPlaceholder: 'Add context for this decision', confirmDecision: 'Confirm decision', decisionReasonRequired: 'A rejection reason is required.',
    approve: 'Approve', reject: 'Reject', newKindRequest: 'New {kind} request', type: 'Type', reason: 'Reason', from: 'From', to: 'To',
     start: 'Start', end: 'End', submitRequest: 'Submit request', annualLeave: 'Annual leave', sickLeave: 'Sick leave',
     shortAbsence: 'Short absence', lateArrival: 'Late arrival', earlyDeparture: 'Early departure', remoteWork: 'Remote work', personalErrand: 'Personal errand',
     reviewedQueue: 'Reviewed in operations queue',
    notApproved: 'Not approved at this time',
    policyControl: 'Policy control', attendanceRulesTitle: 'Attendance rules', attendanceRulesDetail: 'Versioned operating policy for time, overtime, and location verification.',
    version: 'Version', workingHours: 'Working hours', rulesEffectiveNote: 'Changes apply from the effective date. No legal or statutory interpretation is implied.',
    workStarts: 'Work starts', workEnds: 'Work ends', gracePeriod: 'Grace period (minutes)', overtimeAfter: 'Overtime after (minutes)',
    locationVerification: 'Location verification', gpsPolicy: 'GPS policy', disabled: 'Disabled', optional: 'Optional', required: 'Required',
    locationRadius: 'Location radius (meters)', explainability: 'Explainability by default',
    attendanceExceptionsNote: 'Attendance exceptions record their source, location posture, and a human-readable explanation for review.',
    saveAttendancePolicy: 'Save attendance policy', savingPolicy: 'Saving policy…', attendancePolicyUpdated: 'Attendance policy updated',
    evidenceAnalysis: 'Evidence & analysis', attendanceReportsTitle: 'Attendance reports', reportsDetail: 'Preview the selected period before exporting through your connected workflow.',
    refreshPreview: 'Refresh preview', previewReport: 'Preview report', chooseReportingWindow: 'Choose a reporting window',
    setDatesAbove: 'Set the dates above to preview attendance evidence.', overtimeHours: 'Overtime hours', employeeDetail: 'Employee detail',
    generalPayroll: 'General payroll operations', payrollTitle: 'Payroll', payrollDetail: 'Explainable calculation history using configured workforce inputs. This is not statutory tax advice.',
    periods: 'Periods', selectPeriod: 'Select a period to inspect or recalculate.', noPayrollPeriods: 'No payroll periods',
    periodsFromApi: 'Periods are supplied by the operational API.', calculationHistory: 'Calculation history', explainable: 'Explainable',
    calculatedOn: 'Calculated', calculationExplanation: 'Calculation explanation', calculate: 'Calculate', calculating: 'Calculating…',
    selectPeriodToCalculate: 'Choose Calculate to create an explainable calculation preview.', payrollReady: 'Payroll calculation ready',
     calculationFailed: 'Calculation could not be completed', payrollFoundationExplanation: 'This general payroll foundation intentionally excludes country-specific tax, insurance, and statutory calculations.', basic: 'Basic', additions: 'Additions', netSalary: 'Net salary',
     createPeriod: 'Create period', periodLabel: 'Period label', startDate: 'Start date', endDate: 'End date', createPayrollPeriod: 'Create payroll period', periodCreated: 'Payroll period created', periodCreateFailed: 'Could not create payroll period', periodDateRangeInvalid: 'The end date must be after the start date.',
     viewPeriod: 'View period', finalize: 'Finalize', finalized: 'Finalized', finalizePayroll: 'Finalize payroll', payrollFinalized: 'Payroll period finalized', finalizeFailed: 'Could not finalize payroll', mustCalculateFirst: 'Calculate the period before finalizing it.',
     employeeCount: 'Employees', employeeDetails: 'Employee payroll details', details: 'Details', closeDetails: 'Close details', regularHours: 'Regular hours', lateMinutes: 'Late minutes', earlyCheckoutMinutes: 'Early checkout minutes', missingHours: 'Missing hours', absentDays: 'Absent days', attendanceDeductions: 'Attendance deductions', otherDeductions: 'Other deductions', lineItems: 'Calculation breakdown', noLineItems: 'No calculation lines', selectEmployee: 'Select an employee to inspect the calculation.',
     adjustments: 'Adjustments', adjustment: 'Adjustment', addAdjustment: 'Add adjustment', adjustmentType: 'Adjustment type', addition: 'Addition', deduction: 'Deduction', category: 'Category', fixed: 'Fixed', variable: 'Variable', amount: 'Amount', employeeTarget: 'Employee', selectEmployeeForAdjustment: 'Select an employee', adjustmentCreated: 'Adjustment added', adjustmentCreateFailed: 'Could not add adjustment', adjustmentDeleted: 'Adjustment removed', adjustmentDeleteFailed: 'Could not remove adjustment', remove: 'Remove', noAdjustments: 'No adjustments for this period', recalculateAfterAdjustment: 'Recalculate after changing adjustments.',
    connectedOperations: 'Connected operations', biometricDevices: 'Biometric devices', devicesDetail: 'Configuration is visible here; adapter availability is reported honestly.',
     addDevice: 'Add device', deviceAdded: 'Device configuration added', deviceAddFailed: 'Could not add device', noDevices: 'No biometric devices configured', addDeviceNote: 'Add a device to make its adapter state visible.',
    addConfiguration: 'Add configuration', sync: 'Sync', syncRequested: 'Sync requested', syncUnavailable: 'Sync request unavailable',
    addBiometricDevice: 'Add biometric device', deviceName: 'Device name', manufacturer: 'Manufacturer', model: 'Model', selectBranch: 'Select branch',
    planCapacity: 'Plan & capacity', subscriptionTitle: 'Subscription', subscriptionDetail: 'Usage and entitlements for the active workspace.',
    currentPlan: 'Current plan', activeEmployees: 'Active employees', seatsRemaining: 'seats remaining', includedCapabilities: 'Included capabilities',
     planChanges: 'Plan changes are managed through your account team. No billing action is simulated here.',
      overtime: 'Overtime', adapterPendingNote: 'Connector adapter is not configured yet.', hardwareConnectorNote: 'Hardware connector is not configured. No attendance sync is being simulated.', lastSync: 'Last sync', never: 'Never',
     alertBiometricTitle: 'Biometric connector pending', alertBiometricDetail: 'Device sync is unavailable until a manufacturer adapter is configured.',
     alertPlanTitle: 'Plan usage is approaching its limit', alertPlanDetail: 'Review active employee usage before your next onboarding batch.',
      monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
      featureGpsAttendance: 'GPS attendance', featurePayrollFoundation: 'Payroll foundation', featureAdvancedReports: 'Advanced reports',
    separateAdmin: 'Separate administration surface', platformTitle: 'Platform owner',
    platformDetail: 'Cross-tenant visibility for platform operations. Company actions are intentionally read-only in this surface.',
    platformScope: 'Platform scope', noCompanies: 'No companies in platform scope', noTenants: 'The platform API returned no tenants for this workspace.',
    company: 'Company', plan: 'Plan', seats: 'Seats', lastActivity: 'Last activity',
    cancel: 'Cancel', closeDialog: 'Close dialog',
  },
  ar: {
    employeesEyebrow: 'سجل القوى العاملة', employeesTitle: 'الموظفون', employeesDetail: 'ابحث عن فريق العمل وراجعه وأدره بوضوح.',
    searchEmployees: 'البحث بالاسم أو الرقم أو البريد الإلكتروني', allStatuses: 'كل الحالات', active: 'نشط', inactive: 'غير نشط',
    addEmployee: 'إضافة موظف', noEmployeesMatch: 'لا يوجد موظفون يطابقون هذا العرض', adjustEmployeeSearch: 'عدّل البحث أو أضف أول موظف إلى مساحة العمل.',
    selectOption: 'اختر', createDepartmentPrompt: 'اسم القسم', createBranchPrompt: 'اسم الفرع', branchCityPrompt: 'مدينة الفرع',
    employeeStatusUpdated: 'تم تحديث حالة الموظف', employeeAdded: 'تمت إضافة الموظف إلى مساحة العمل', couldNotCreateEmployee: 'تعذر إنشاء الموظف',
    departmentCreated: 'تم إنشاء القسم', branchCreated: 'تم إنشاء الفرع', save: 'حفظ', saving: 'جارٍ الحفظ…', createEmployee: 'إنشاء موظف',
    employeeProfile: 'ملف الموظف', employeeNumber: 'رقم الموظف', salary: 'الراتب', markInactive: 'تعيين كغير نشط', reactivateEmployee: 'إعادة تفعيل الموظف',
    currentEmployeeContext: 'سياق الموظف الحالي', noEmployeeContext: 'لا يوجد سياق موظف', identifyEmployee: 'ستحدد واجهة API الموظف الذي سجّل الدخول.',
    scheduledStart: 'بداية الدوام المجدولة', checkInNow: 'تسجيل الحضور الآن', checkOutNow: 'تسجيل الانصراف الآن', webEventPolicy: 'حدث ويب · يقيّم API سياسة الموقع',
     today: 'اليوم', history: 'السجل', todayRegister: 'سجل اليوم', loadingOperationalDate: 'جارٍ تحميل تاريخ التشغيل',
     noAttendanceRecords: 'لا توجد سجلات حضور بعد', attendanceWillAppear: 'ستظهر الأحداث هنا عند بدء اليوم.',
     noHistory: 'لا يوجد سجل', historyWillAppear: 'سيظهر سجل الحضور بعد تسجيل الأحداث.',
     companyAttendanceView: 'عرض حضور الشركة', attendanceFilters: 'تصفية سجل الحضور', filterFrom: 'من تاريخ', filterTo: 'إلى تاريخ', allEmployees: 'كل الموظفين', clearFilters: 'مسح عوامل التصفية', missing: 'مفقود',
     correctAttendance: 'تصحيح الحضور', correctionReason: 'سبب التصحيح', correctionReasonPlaceholder: 'اشرح التصحيح لسجل التدقيق', saveCorrection: 'حفظ التصحيح', attendanceCorrectionUpdated: 'تم حفظ تصحيح الحضور', attendanceCorrectionFailed: 'تعذر حفظ تصحيح الحضور',
    checkInRecorded: 'تم تسجيل الحضور', checkOutRecorded: 'تم تسجيل الانصراف', attendanceNotAccepted: 'لم يتم قبول حدث الحضور',
    decisionQueue: 'قائمة القرارات', requestsTitle: 'الطلبات', requestsDetail: 'اتخذ القرار مع السياق واحتفظ به مرتبطاً بالطلب.',
    newRequest: 'طلب جديد', leaveBalances: 'أرصدة الإجازات', daysRemaining: 'أيام متبقية', queueHygiene: 'حالة قائمة الانتظار',
    pendingDecisions: 'قرارات معلقة من نوعي الطلبات', leave: 'إجازة', permission: 'استئذان', records: 'سجلات',
    queueClear: 'قائمة القرارات فارغة', requestsAppear: 'ستظهر طلبات الإجازة والاستئذان الجديدة هنا.', createRequest: 'إنشاء طلب',
     requestSubmitted: 'تم إرسال الطلب', couldNotSubmitRequest: 'تعذر إرسال الطلب', requestApproved: 'تمت الموافقة على الطلب', requestRejected: 'تم رفض الطلب',
     decisionReason: 'سبب القرار', decisionReasonPlaceholder: 'أضف سياقاً لهذا القرار', confirmDecision: 'تأكيد القرار', decisionReasonRequired: 'سبب الرفض مطلوب.',
    approve: 'موافقة', reject: 'رفض', newKindRequest: 'طلب {kind} جديد', type: 'النوع', reason: 'السبب', from: 'من', to: 'إلى',
     start: 'البداية', end: 'النهاية', submitRequest: 'إرسال الطلب', annualLeave: 'إجازة سنوية', sickLeave: 'إجازة مرضية',
     shortAbsence: 'غياب قصير', lateArrival: 'وصول متأخر', earlyDeparture: 'انصراف مبكر', remoteWork: 'عمل عن بُعد', personalErrand: 'شأن شخصي',
     reviewedQueue: 'تمت مراجعته في قائمة العمليات',
    notApproved: 'لم تتم الموافقة في الوقت الحالي',
    policyControl: 'التحكم في السياسة', attendanceRulesTitle: 'قواعد الحضور', attendanceRulesDetail: 'سياسة تشغيل بإصدارات للدوام والعمل الإضافي والتحقق من الموقع.',
    version: 'الإصدار', workingHours: 'ساعات العمل', rulesEffectiveNote: 'تسري التغييرات من تاريخ النفاذ ولا تمثل تفسيراً قانونياً أو نظامياً.',
    workStarts: 'بداية العمل', workEnds: 'نهاية العمل', gracePeriod: 'فترة السماح (بالدقائق)', overtimeAfter: 'العمل الإضافي بعد (بالدقائق)',
    locationVerification: 'التحقق من الموقع', gpsPolicy: 'سياسة GPS', disabled: 'معطل', optional: 'اختياري', required: 'مطلوب',
    locationRadius: 'نطاق الموقع (بالمتر)', explainability: 'قابلية التفسير افتراضياً',
    attendanceExceptionsNote: 'تسجل استثناءات الحضور مصدرها وحالة الموقع وشرحاً واضحاً للمراجعة.',
    saveAttendancePolicy: 'حفظ سياسة الحضور', savingPolicy: 'جارٍ حفظ السياسة…', attendancePolicyUpdated: 'تم تحديث سياسة الحضور',
    evidenceAnalysis: 'الأدلة والتحليل', attendanceReportsTitle: 'تقارير الحضور', reportsDetail: 'عاين الفترة المحددة قبل التصدير عبر سير العمل المتصل.',
    refreshPreview: 'تحديث المعاينة', previewReport: 'معاينة التقرير', chooseReportingWindow: 'اختر نطاق التقرير',
    setDatesAbove: 'حدد التواريخ أعلاه لمعاينة بيانات الحضور.', overtimeHours: 'ساعات إضافية', employeeDetail: 'تفاصيل الموظف',
    generalPayroll: 'عمليات الرواتب العامة', payrollTitle: 'الرواتب', payrollDetail: 'سجل حسابات قابل للتفسير باستخدام مدخلات القوى العاملة. لا يمثل استشارة ضريبية نظامية.',
    periods: 'الفترات', selectPeriod: 'اختر فترة لفحصها أو إعادة حسابها.', noPayrollPeriods: 'لا توجد فترات رواتب',
    periodsFromApi: 'يتم توفير الفترات من واجهة العمليات.', calculationHistory: 'سجل الحساب', explainable: 'قابل للتفسير',
    calculatedOn: 'تم الحساب في', calculationExplanation: 'شرح الحساب', calculate: 'حساب', calculating: 'جارٍ الحساب…',
    selectPeriodToCalculate: 'اختر حساباً لإنشاء معاينة حساب قابلة للتفسير.', payrollReady: 'حساب الرواتب جاهز',
     calculationFailed: 'تعذر إكمال الحساب', payrollFoundationExplanation: 'تستبعد قاعدة الرواتب العامة هذه الضرائب والتأمين والحسابات النظامية الخاصة بكل دولة.', basic: 'الأساسي', additions: 'الإضافات', netSalary: 'صافي الراتب',
     createPeriod: 'إنشاء فترة', periodLabel: 'اسم الفترة', startDate: 'تاريخ البداية', endDate: 'تاريخ النهاية', createPayrollPeriod: 'إنشاء فترة رواتب', periodCreated: 'تم إنشاء فترة الرواتب', periodCreateFailed: 'تعذر إنشاء فترة الرواتب', periodDateRangeInvalid: 'يجب أن يكون تاريخ النهاية بعد تاريخ البداية.',
     viewPeriod: 'عرض الفترة', finalize: 'اعتماد نهائي', finalized: 'معتمد نهائياً', finalizePayroll: 'اعتماد فترة الرواتب نهائياً', payrollFinalized: 'تم اعتماد فترة الرواتب نهائياً', finalizeFailed: 'تعذر اعتماد الرواتب نهائياً', mustCalculateFirst: 'احسب الفترة قبل اعتمادها نهائياً.',
     employeeCount: 'الموظفون', employeeDetails: 'تفاصيل رواتب الموظف', details: 'التفاصيل', closeDetails: 'إغلاق التفاصيل', regularHours: 'الساعات العادية', lateMinutes: 'دقائق التأخير', earlyCheckoutMinutes: 'دقائق الانصراف المبكر', missingHours: 'الساعات المفقودة', absentDays: 'أيام الغياب', attendanceDeductions: 'خصومات الحضور', otherDeductions: 'خصومات أخرى', lineItems: 'تفصيل الحساب', noLineItems: 'لا توجد بنود حساب', selectEmployee: 'اختر موظفاً لفحص الحساب.',
     adjustments: 'التعديلات', adjustment: 'تعديل', addAdjustment: 'إضافة تعديل', adjustmentType: 'نوع التعديل', addition: 'إضافة', deduction: 'خصم', category: 'الفئة', fixed: 'ثابت', variable: 'متغير', amount: 'المبلغ', employeeTarget: 'الموظف', selectEmployeeForAdjustment: 'اختر موظفاً', adjustmentCreated: 'تمت إضافة التعديل', adjustmentCreateFailed: 'تعذر إضافة التعديل', adjustmentDeleted: 'تمت إزالة التعديل', adjustmentDeleteFailed: 'تعذر إزالة التعديل', remove: 'إزالة', noAdjustments: 'لا توجد تعديلات لهذه الفترة', recalculateAfterAdjustment: 'أعد الحساب بعد تغيير التعديلات.',
    connectedOperations: 'العمليات المتصلة', biometricDevices: 'أجهزة البصمة', devicesDetail: 'يظهر الإعداد هنا وتُعرض حالة الموصل بصدق.',
     addDevice: 'إضافة جهاز', deviceAdded: 'تمت إضافة إعداد الجهاز', deviceAddFailed: 'تعذر إضافة الجهاز', noDevices: 'لا توجد أجهزة بصمة مُعدة', addDeviceNote: 'أضف جهازاً لعرض حالة الموصل.',
    addConfiguration: 'إضافة إعداد', sync: 'مزامنة', syncRequested: 'تم طلب المزامنة', syncUnavailable: 'طلب المزامنة غير متاح',
    addBiometricDevice: 'إضافة جهاز بصمة', deviceName: 'اسم الجهاز', manufacturer: 'الشركة المصنعة', model: 'الطراز', selectBranch: 'اختر الفرع',
    planCapacity: 'الخطة والسعة', subscriptionTitle: 'الاشتراك', subscriptionDetail: 'الاستخدام والاستحقاقات لمساحة العمل النشطة.',
    currentPlan: 'الخطة الحالية', activeEmployees: 'الموظفون النشطون', seatsRemaining: 'مقاعد متبقية', includedCapabilities: 'الإمكانات المشمولة',
     planChanges: 'تُدار تغييرات الخطة عبر فريق حسابك. لا تتم محاكاة أي إجراء فوترة هنا.',
      overtime: 'العمل الإضافي', adapterPendingNote: 'لم يتم إعداد موصل الجهاز بعد.', hardwareConnectorNote: 'لم يتم إعداد موصل الأجهزة. لا تتم محاكاة مزامنة الحضور.', lastSync: 'آخر مزامنة', never: 'لم تتم بعد',
     alertBiometricTitle: 'موصل البصمة قيد الانتظار', alertBiometricDetail: 'المزامنة غير متاحة حتى يتم إعداد موصل الشركة المصنعة.',
     alertPlanTitle: 'استخدام الخطة يقترب من الحد', alertPlanDetail: 'راجع استخدام الموظفين النشطين قبل دفعة التعيين التالية.',
      monday: 'الاثنين', tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة', saturday: 'السبت', sunday: 'الأحد',
      featureGpsAttendance: 'حضور عبر GPS', featurePayrollFoundation: 'قاعدة الرواتب', featureAdvancedReports: 'تقارير متقدمة',
    separateAdmin: 'سطح إدارة منفصل', platformTitle: 'مالك المنصة',
    platformDetail: 'رؤية عبر مساحات العمل لعمليات المنصة. إجراءات الشركات للقراءة فقط هنا.',
    platformScope: 'نطاق المنصة', noCompanies: 'لا توجد شركات في نطاق المنصة', noTenants: 'لم تُعد واجهة المنصة أي مستأجرين لمساحة العمل هذه.',
    company: 'الشركة', plan: 'الخطة', seats: 'المقاعد', lastActivity: 'آخر نشاط',
    cancel: 'إلغاء', closeDialog: 'إغلاق النافذة',
  },
  fr: {
    employeesEyebrow: 'Registre des effectifs', employeesTitle: 'Employés', employeesDetail: 'Recherchez, examinez et gérez les personnes qui font fonctionner l’activité.',
    searchEmployees: 'Rechercher par nom, numéro ou e-mail', allStatuses: 'Tous les statuts', active: 'Actif', inactive: 'Inactif',
    addEmployee: 'Ajouter un employé', noEmployeesMatch: 'Aucun employé ne correspond à cette vue', adjustEmployeeSearch: 'Modifiez la recherche ou ajoutez le premier employé à cet espace.',
    selectOption: 'Sélectionner', createDepartmentPrompt: 'Nom du département', createBranchPrompt: 'Nom de l’agence', branchCityPrompt: 'Ville de l’agence',
    employeeStatusUpdated: 'Statut de l’employé mis à jour', employeeAdded: 'Employé ajouté à l’espace de travail', couldNotCreateEmployee: 'Impossible de créer l’employé',
    departmentCreated: 'Département créé', branchCreated: 'Agence créée', save: 'Enregistrer', saving: 'Enregistrement…', createEmployee: 'Créer l’employé',
    employeeProfile: 'Profil de l’employé', employeeNumber: 'Numéro d’employé', salary: 'Salaire', markInactive: 'Désactiver', reactivateEmployee: 'Réactiver l’employé',
    currentEmployeeContext: 'Contexte de l’employé actuel', noEmployeeContext: 'Aucun contexte employé', identifyEmployee: 'L’API identifiera l’employé connecté.',
    scheduledStart: 'Début planifié', checkInNow: 'Pointer maintenant', checkOutNow: 'Sortir maintenant', webEventPolicy: 'Événement web · la politique de localisation est évaluée par l’API',
     today: 'Aujourd’hui', history: 'Historique', todayRegister: 'Registre du jour', loadingOperationalDate: 'Chargement de la date opérationnelle',
     noAttendanceRecords: 'Aucun enregistrement de présence', attendanceWillAppear: 'Les événements apparaîtront ici au début de la journée.',
     noHistory: 'Aucun historique', historyWillAppear: 'L’historique apparaîtra une fois les événements enregistrés.',
     companyAttendanceView: 'Vue de présence de l’entreprise', attendanceFilters: 'Filtrer l’historique', filterFrom: 'Date de début', filterTo: 'Date de fin', allEmployees: 'Tous les employés', clearFilters: 'Effacer les filtres', missing: 'Manquant',
     correctAttendance: 'Corriger la présence', correctionReason: 'Motif de correction', correctionReasonPlaceholder: 'Expliquez la correction pour l’audit', saveCorrection: 'Enregistrer la correction', attendanceCorrectionUpdated: 'Correction de présence enregistrée', attendanceCorrectionFailed: 'Impossible d’enregistrer la correction',
    checkInRecorded: 'Pointage d’arrivée enregistré', checkOutRecorded: 'Pointage de sortie enregistré', attendanceNotAccepted: 'L’événement de présence a été refusé',
    decisionQueue: 'File de décision', requestsTitle: 'Demandes', requestsDetail: 'Décidez avec le contexte ; chaque décision reste liée à la demande.',
    newRequest: 'Nouvelle demande', leaveBalances: 'Soldes de congés', daysRemaining: 'jours restants', queueHygiene: 'État de la file',
    pendingDecisions: 'décisions en attente pour les deux types de demandes', leave: 'Congé', permission: 'Autorisation', records: 'enregistrements',
    queueClear: 'La file de décision est vide', requestsAppear: 'Les nouvelles demandes de congé et d’autorisation apparaîtront ici.', createRequest: 'Créer une demande',
     requestSubmitted: 'Demande envoyée', couldNotSubmitRequest: 'Impossible d’envoyer la demande', requestApproved: 'Demande approuvée', requestRejected: 'Demande refusée',
     decisionReason: 'Motif de décision', decisionReasonPlaceholder: 'Ajoutez le contexte de cette décision', confirmDecision: 'Confirmer la décision', decisionReasonRequired: 'Un motif de refus est requis.',
    approve: 'Approuver', reject: 'Refuser', newKindRequest: 'Nouvelle demande de {kind}', type: 'Type', reason: 'Motif', from: 'Du', to: 'Au',
     start: 'Début', end: 'Fin', submitRequest: 'Envoyer la demande', annualLeave: 'Congé annuel', sickLeave: 'Congé maladie',
     shortAbsence: 'Absence courte', lateArrival: 'Arrivée tardive', earlyDeparture: 'Départ anticipé', remoteWork: 'Travail à distance', personalErrand: 'Affaire personnelle',
     reviewedQueue: 'Examinée dans la file des opérations',
    notApproved: 'Non approuvée pour le moment',
    policyControl: 'Contrôle de la politique', attendanceRulesTitle: 'Règles de présence', attendanceRulesDetail: 'Politique versionnée pour les horaires, les heures supplémentaires et la localisation.',
    version: 'Version', workingHours: 'Heures de travail', rulesEffectiveNote: 'Les changements s’appliquent à la date d’effet. Aucune interprétation légale ou réglementaire n’est implicite.',
    workStarts: 'Début du travail', workEnds: 'Fin du travail', gracePeriod: 'Délai de grâce (minutes)', overtimeAfter: 'Heures supplémentaires après (minutes)',
    locationVerification: 'Vérification de localisation', gpsPolicy: 'Politique GPS', disabled: 'Désactivé', optional: 'Facultatif', required: 'Obligatoire',
    locationRadius: 'Rayon de localisation (mètres)', explainability: 'Explicabilité par défaut',
    attendanceExceptionsNote: 'Les exceptions de présence enregistrent leur source, la situation de localisation et une explication lisible.',
    saveAttendancePolicy: 'Enregistrer la politique', savingPolicy: 'Enregistrement de la politique…', attendancePolicyUpdated: 'Politique de présence mise à jour',
    evidenceAnalysis: 'Preuves et analyse', attendanceReportsTitle: 'Rapports de présence', reportsDetail: 'Prévisualisez la période avant l’export via votre flux connecté.',
    refreshPreview: 'Actualiser l’aperçu', previewReport: 'Prévisualiser le rapport', chooseReportingWindow: 'Choisir une période',
    setDatesAbove: 'Définissez les dates ci-dessus pour prévisualiser les données.', overtimeHours: 'Heures supplémentaires', employeeDetail: 'Détail de l’employé',
    generalPayroll: 'Opérations générales de paie', payrollTitle: 'Paie', payrollDetail: 'Historique de calcul explicable basé sur les données configurées. Ceci ne constitue pas un conseil fiscal.',
    periods: 'Périodes', selectPeriod: 'Sélectionnez une période à examiner ou recalculer.', noPayrollPeriods: 'Aucune période de paie',
    periodsFromApi: 'Les périodes sont fournies par l’API opérationnelle.', calculationHistory: 'Historique des calculs', explainable: 'Explicable',
    calculatedOn: 'Calculé le', calculationExplanation: 'Explication du calcul', calculate: 'Calculer', calculating: 'Calcul…',
    selectPeriodToCalculate: 'Choisissez Calculer pour créer un aperçu explicable.', payrollReady: 'Calcul de paie prêt',
     calculationFailed: 'Le calcul n’a pas pu aboutir', payrollFoundationExplanation: 'Cette base de paie générale exclut les calculs fiscaux, d’assurance et réglementaires propres à chaque pays.', basic: 'Base', additions: 'Compléments', netSalary: 'Salaire net',
     createPeriod: 'Créer une période', periodLabel: 'Libellé de période', startDate: 'Date de début', endDate: 'Date de fin', createPayrollPeriod: 'Créer une période de paie', periodCreated: 'Période de paie créée', periodCreateFailed: 'Impossible de créer la période de paie', periodDateRangeInvalid: 'La date de fin doit être postérieure à la date de début.',
     viewPeriod: 'Voir la période', finalize: 'Finaliser', finalized: 'Finalisée', finalizePayroll: 'Finaliser la période de paie', payrollFinalized: 'Période de paie finalisée', finalizeFailed: 'Impossible de finaliser la paie', mustCalculateFirst: 'Calculez la période avant de la finaliser.',
     employeeCount: 'Employés', employeeDetails: 'Détail de paie de l’employé', details: 'Détails', closeDetails: 'Fermer les détails', regularHours: 'Heures normales', lateMinutes: 'Minutes de retard', earlyCheckoutMinutes: 'Minutes de départ anticipé', missingHours: 'Heures manquantes', absentDays: 'Jours d’absence', attendanceDeductions: 'Retenues de présence', otherDeductions: 'Autres retenues', lineItems: 'Détail du calcul', noLineItems: 'Aucune ligne de calcul', selectEmployee: 'Sélectionnez un employé pour examiner le calcul.',
     adjustments: 'Ajustements', adjustment: 'Ajustement', addAdjustment: 'Ajouter un ajustement', adjustmentType: 'Type d’ajustement', addition: 'Complément', deduction: 'Retenue', category: 'Catégorie', fixed: 'Fixe', variable: 'Variable', amount: 'Montant', employeeTarget: 'Employé', selectEmployeeForAdjustment: 'Sélectionner un employé', adjustmentCreated: 'Ajustement ajouté', adjustmentCreateFailed: 'Impossible d’ajouter l’ajustement', adjustmentDeleted: 'Ajustement supprimé', adjustmentDeleteFailed: 'Impossible de supprimer l’ajustement', remove: 'Supprimer', noAdjustments: 'Aucun ajustement pour cette période', recalculateAfterAdjustment: 'Recalculez après avoir modifié les ajustements.',
    connectedOperations: 'Opérations connectées', biometricDevices: 'Appareils biométriques', devicesDetail: 'La configuration est visible ; la disponibilité du connecteur est présentée honnêtement.',
     addDevice: 'Ajouter un appareil', deviceAdded: 'Configuration de l’appareil ajoutée', deviceAddFailed: 'Impossible d’ajouter l’appareil', noDevices: 'Aucun appareil biométrique configuré', addDeviceNote: 'Ajoutez un appareil pour afficher son état de connecteur.',
    addConfiguration: 'Ajouter la configuration', sync: 'Synchroniser', syncRequested: 'Synchronisation demandée', syncUnavailable: 'Synchronisation indisponible',
    addBiometricDevice: 'Ajouter un appareil biométrique', deviceName: 'Nom de l’appareil', manufacturer: 'Fabricant', model: 'Modèle', selectBranch: 'Sélectionner une agence',
    planCapacity: 'Plan et capacité', subscriptionTitle: 'Abonnement', subscriptionDetail: 'Utilisation et droits de l’espace de travail actif.',
    currentPlan: 'Plan actuel', activeEmployees: 'Employés actifs', seatsRemaining: 'places restantes', includedCapabilities: 'Fonctionnalités incluses',
     planChanges: 'Les changements de plan sont gérés par votre équipe de compte. Aucune facturation n’est simulée ici.',
      overtime: 'Heures supplémentaires', adapterPendingNote: 'Le connecteur de l’appareil n’est pas encore configuré.', hardwareConnectorNote: 'Le connecteur matériel n’est pas configuré. Aucune synchronisation de présence n’est simulée.', lastSync: 'Dernière synchronisation', never: 'Jamais',
     alertBiometricTitle: 'Connecteur biométrique en attente', alertBiometricDetail: 'La synchronisation est indisponible tant qu’un adaptateur fabricant n’est pas configuré.',
     alertPlanTitle: 'La consommation du plan approche sa limite', alertPlanDetail: 'Vérifiez l’utilisation des employés actifs avant votre prochaine vague d’intégration.',
      monday: 'Lun', tuesday: 'Mar', wednesday: 'Mer', thursday: 'Jeu', friday: 'Ven', saturday: 'Sam', sunday: 'Dim',
      featureGpsAttendance: 'Présence GPS', featurePayrollFoundation: 'Base de paie', featureAdvancedReports: 'Rapports avancés',
    separateAdmin: 'Surface d’administration séparée', platformTitle: 'Propriétaire de la plateforme',
    platformDetail: 'Visibilité inter-espaces pour les opérations de plateforme. Les actions sur les entreprises sont en lecture seule.',
    platformScope: 'Périmètre plateforme', noCompanies: 'Aucune entreprise dans le périmètre', noTenants: 'L’API plateforme n’a renvoyé aucun espace pour ce contexte.',
    company: 'Entreprise', plan: 'Plan', seats: 'Places', lastActivity: 'Dernière activité',
    cancel: 'Annuler', closeDialog: 'Fermer la boîte de dialogue',
  },
  de: {
    employeesEyebrow: 'Personalverzeichnis', employeesTitle: 'Mitarbeitende', employeesDetail: 'Suchen, prüfen und verwalten Sie die Menschen hinter dem operativen Überblick.',
    searchEmployees: 'Nach Name, Nummer oder E-Mail suchen', allStatuses: 'Alle Status', active: 'Aktiv', inactive: 'Inaktiv',
    addEmployee: 'Mitarbeitenden hinzufügen', noEmployeesMatch: 'Keine Mitarbeitenden für diese Ansicht', adjustEmployeeSearch: 'Passen Sie die Suche an oder fügen Sie den ersten Mitarbeitenden hinzu.',
    selectOption: 'Auswählen', createDepartmentPrompt: 'Abteilungsname', createBranchPrompt: 'Name der Niederlassung', branchCityPrompt: 'Stadt der Niederlassung',
    employeeStatusUpdated: 'Mitarbeiterstatus aktualisiert', employeeAdded: 'Mitarbeitender zum Arbeitsbereich hinzugefügt', couldNotCreateEmployee: 'Mitarbeitender konnte nicht erstellt werden',
    departmentCreated: 'Abteilung erstellt', branchCreated: 'Niederlassung erstellt', save: 'Speichern', saving: 'Speichern…', createEmployee: 'Mitarbeitenden erstellen',
    employeeProfile: 'Mitarbeiterprofil', employeeNumber: 'Mitarbeiternummer', salary: 'Gehalt', markInactive: 'Deaktivieren', reactivateEmployee: 'Mitarbeitenden reaktivieren',
    currentEmployeeContext: 'Aktueller Mitarbeiterkontext', noEmployeeContext: 'Kein Mitarbeiterkontext', identifyEmployee: 'Die API identifiziert den angemeldeten Mitarbeitenden.',
    scheduledStart: 'Geplanter Beginn', checkInNow: 'Jetzt einchecken', checkOutNow: 'Jetzt auschecken', webEventPolicy: 'Webereignis · die Standortregel wird von der API geprüft',
     today: 'Heute', history: 'Verlauf', todayRegister: 'Tagesregister', loadingOperationalDate: 'Betriebsdatum wird geladen',
     noAttendanceRecords: 'Noch keine Anwesenheitsdaten', attendanceWillAppear: 'Beim Start des Tages erscheinen die Ereignisse hier.',
     noHistory: 'Kein Verlauf gefunden', historyWillAppear: 'Der Anwesenheitsverlauf wird nach der Erfassung von Ereignissen angezeigt.',
     companyAttendanceView: 'Unternehmensansicht Anwesenheit', attendanceFilters: 'Anwesenheitsverlauf filtern', filterFrom: 'Startdatum', filterTo: 'Enddatum', allEmployees: 'Alle Mitarbeitenden', clearFilters: 'Filter löschen', missing: 'Fehlt',
     correctAttendance: 'Anwesenheit korrigieren', correctionReason: 'Korrekturgrund', correctionReasonPlaceholder: 'Erklären Sie die Korrektur für das Audit', saveCorrection: 'Korrektur speichern', attendanceCorrectionUpdated: 'Anwesenheitskorrektur gespeichert', attendanceCorrectionFailed: 'Anwesenheitskorrektur konnte nicht gespeichert werden',
    checkInRecorded: 'Einchecken erfasst', checkOutRecorded: 'Auschecken erfasst', attendanceNotAccepted: 'Anwesenheitsereignis wurde nicht angenommen',
    decisionQueue: 'Entscheidungswarteschlange', requestsTitle: 'Anfragen', requestsDetail: 'Entscheiden Sie mit Kontext; jede Entscheidung bleibt mit der Anfrage verbunden.',
    newRequest: 'Neue Anfrage', leaveBalances: 'Urlaubssalden', daysRemaining: 'Tage verbleibend', queueHygiene: 'Warteschlangenstatus',
    pendingDecisions: 'offene Entscheidungen über beide Anfragearten', leave: 'Urlaub', permission: 'Genehmigung', records: 'Einträge',
    queueClear: 'Die Entscheidungswarteschlange ist leer', requestsAppear: 'Neue Urlaubs- und Genehmigungsanfragen erscheinen hier.', createRequest: 'Anfrage erstellen',
     requestSubmitted: 'Anfrage gesendet', couldNotSubmitRequest: 'Anfrage konnte nicht gesendet werden', requestApproved: 'Anfrage genehmigt', requestRejected: 'Anfrage abgelehnt',
     decisionReason: 'Entscheidungsgrund', decisionReasonPlaceholder: 'Kontext für diese Entscheidung hinzufügen', confirmDecision: 'Entscheidung bestätigen', decisionReasonRequired: 'Ein Ablehnungsgrund ist erforderlich.',
    approve: 'Genehmigen', reject: 'Ablehnen', newKindRequest: 'Neue {kind}-Anfrage', type: 'Typ', reason: 'Grund', from: 'Von', to: 'Bis',
     start: 'Beginn', end: 'Ende', submitRequest: 'Anfrage senden', annualLeave: 'Jahresurlaub', sickLeave: 'Krankheitsurlaub',
     shortAbsence: 'Kurze Abwesenheit', lateArrival: 'Verspätete Ankunft', earlyDeparture: 'Früher Feierabend', remoteWork: 'Remote-Arbeit', personalErrand: 'Persönliche Angelegenheit',
     reviewedQueue: 'In der Operationswarteschlange geprüft',
    notApproved: 'Derzeit nicht genehmigt',
    policyControl: 'Richtliniensteuerung', attendanceRulesTitle: 'Anwesenheitsregeln', attendanceRulesDetail: 'Versionierte Richtlinie für Zeit, Überstunden und Standortprüfung.',
    version: 'Version', workingHours: 'Arbeitszeit', rulesEffectiveNote: 'Änderungen gelten ab dem Wirksamkeitsdatum. Keine rechtliche oder gesetzliche Auslegung ist enthalten.',
    workStarts: 'Arbeitsbeginn', workEnds: 'Arbeitsende', gracePeriod: 'Kulanzzeit (Minuten)', overtimeAfter: 'Überstunden ab (Minuten)',
    locationVerification: 'Standortprüfung', gpsPolicy: 'GPS-Richtlinie', disabled: 'Deaktiviert', optional: 'Optional', required: 'Erforderlich',
    locationRadius: 'Standortradius (Meter)', explainability: 'Erklärbarkeit als Standard',
    attendanceExceptionsNote: 'Anwesenheitsausnahmen speichern Quelle, Standortstatus und eine verständliche Erklärung zur Prüfung.',
    saveAttendancePolicy: 'Anwesenheitsrichtlinie speichern', savingPolicy: 'Richtlinie wird gespeichert…', attendancePolicyUpdated: 'Anwesenheitsrichtlinie aktualisiert',
    evidenceAnalysis: 'Belege und Analyse', attendanceReportsTitle: 'Anwesenheitsberichte', reportsDetail: 'Zeigen Sie den Zeitraum vor dem Export über Ihren verbundenen Workflow in der Vorschau an.',
    refreshPreview: 'Vorschau aktualisieren', previewReport: 'Bericht vorschauen', chooseReportingWindow: 'Berichtszeitraum auswählen',
    setDatesAbove: 'Legen Sie oben die Daten fest, um die Anwesenheitsdaten anzuzeigen.', overtimeHours: 'Überstunden', employeeDetail: 'Mitarbeiterdetails',
    generalPayroll: 'Allgemeine Lohnabrechnung', payrollTitle: 'Lohnabrechnung', payrollDetail: 'Erklärbarer Berechnungsverlauf mit konfigurierten Personaldaten. Keine gesetzliche Steuerberatung.',
    periods: 'Zeiträume', selectPeriod: 'Zeitraum zum Prüfen oder Neuberechnen auswählen.', noPayrollPeriods: 'Keine Abrechnungszeiträume',
    periodsFromApi: 'Zeiträume werden von der Betriebs-API bereitgestellt.', calculationHistory: 'Berechnungsverlauf', explainable: 'Erklärbar',
    calculatedOn: 'Berechnet am', calculationExplanation: 'Berechnungserklärung', calculate: 'Berechnen', calculating: 'Wird berechnet…',
    selectPeriodToCalculate: 'Wählen Sie Berechnen, um eine erklärbare Vorschau zu erstellen.', payrollReady: 'Lohnabrechnung ist bereit',
     calculationFailed: 'Berechnung konnte nicht abgeschlossen werden', payrollFoundationExplanation: 'Diese allgemeine Abrechnungsgrundlage schließt länderspezifische Steuer-, Versicherungs- und gesetzliche Berechnungen aus.', basic: 'Basis', additions: 'Zuschläge', netSalary: 'Nettogehalt',
     createPeriod: 'Zeitraum erstellen', periodLabel: 'Zeitraumbezeichnung', startDate: 'Startdatum', endDate: 'Enddatum', createPayrollPeriod: 'Abrechnungszeitraum erstellen', periodCreated: 'Abrechnungszeitraum erstellt', periodCreateFailed: 'Abrechnungszeitraum konnte nicht erstellt werden', periodDateRangeInvalid: 'Das Enddatum muss nach dem Startdatum liegen.',
     viewPeriod: 'Zeitraum anzeigen', finalize: 'Finalisieren', finalized: 'Finalisiert', finalizePayroll: 'Abrechnungszeitraum finalisieren', payrollFinalized: 'Abrechnungszeitraum finalisiert', finalizeFailed: 'Abrechnung konnte nicht finalisiert werden', mustCalculateFirst: 'Berechnen Sie den Zeitraum vor der Finalisierung.',
     employeeCount: 'Mitarbeitende', employeeDetails: 'Mitarbeiterabrechnungsdetails', details: 'Details', closeDetails: 'Details schließen', regularHours: 'Reguläre Stunden', lateMinutes: 'Verspätungsminuten', earlyCheckoutMinutes: 'Minuten vorzeitiger Abmeldung', missingHours: 'Fehlende Stunden', absentDays: 'Abwesenheitstage', attendanceDeductions: 'Anwesenheitsabzüge', otherDeductions: 'Sonstige Abzüge', lineItems: 'Berechnungsdetails', noLineItems: 'Keine Berechnungszeilen', selectEmployee: 'Wählen Sie einen Mitarbeitenden zur Prüfung aus.',
     adjustments: 'Anpassungen', adjustment: 'Anpassung', addAdjustment: 'Anpassung hinzufügen', adjustmentType: 'Anpassungstyp', addition: 'Zuschlag', deduction: 'Abzug', category: 'Kategorie', fixed: 'Fest', variable: 'Variabel', amount: 'Betrag', employeeTarget: 'Mitarbeitender', selectEmployeeForAdjustment: 'Mitarbeitenden auswählen', adjustmentCreated: 'Anpassung hinzugefügt', adjustmentCreateFailed: 'Anpassung konnte nicht hinzugefügt werden', adjustmentDeleted: 'Anpassung entfernt', adjustmentDeleteFailed: 'Anpassung konnte nicht entfernt werden', remove: 'Entfernen', noAdjustments: 'Keine Anpassungen für diesen Zeitraum', recalculateAfterAdjustment: 'Nach Änderungen an den Anpassungen neu berechnen.',
    connectedOperations: 'Verbundene Abläufe', biometricDevices: 'Biometrische Geräte', devicesDetail: 'Die Konfiguration ist sichtbar; die Verfügbarkeit des Adapters wird ehrlich angezeigt.',
     addDevice: 'Gerät hinzufügen', deviceAdded: 'Gerätekonfiguration hinzugefügt', deviceAddFailed: 'Gerät konnte nicht hinzugefügt werden', noDevices: 'Keine biometrischen Geräte konfiguriert', addDeviceNote: 'Fügen Sie ein Gerät hinzu, um seinen Adapterstatus anzuzeigen.',
    addConfiguration: 'Konfiguration hinzufügen', sync: 'Synchronisieren', syncRequested: 'Synchronisierung angefordert', syncUnavailable: 'Synchronisierung nicht verfügbar',
    addBiometricDevice: 'Biometrisches Gerät hinzufügen', deviceName: 'Gerätename', manufacturer: 'Hersteller', model: 'Modell', selectBranch: 'Niederlassung auswählen',
    planCapacity: 'Plan und Kapazität', subscriptionTitle: 'Abonnement', subscriptionDetail: 'Nutzung und Berechtigungen für den aktiven Arbeitsbereich.',
    currentPlan: 'Aktueller Plan', activeEmployees: 'Aktive Mitarbeitende', seatsRemaining: 'Plätze verbleibend', includedCapabilities: 'Enthaltene Funktionen',
     planChanges: 'Planänderungen werden von Ihrem Account-Team verwaltet. Es wird keine Abrechnung simuliert.',
      overtime: 'Überstunden', adapterPendingNote: 'Der Geräteadapter ist noch nicht konfiguriert.', hardwareConnectorNote: 'Der Hardware-Connector ist nicht konfiguriert. Es wird keine Anwesenheitssynchronisierung simuliert.', lastSync: 'Letzte Synchronisierung', never: 'Nie',
     alertBiometricTitle: 'Biometrischer Connector steht aus', alertBiometricDetail: 'Die Gerätesynchronisierung ist nicht verfügbar, bis ein Herstelleradapter konfiguriert ist.',
     alertPlanTitle: 'Die Plannutzung nähert sich dem Limit', alertPlanDetail: 'Prüfen Sie die Nutzung aktiver Mitarbeitender vor der nächsten Onboarding-Welle.',
      monday: 'Mo', tuesday: 'Di', wednesday: 'Mi', thursday: 'Do', friday: 'Fr', saturday: 'Sa', sunday: 'So',
      featureGpsAttendance: 'GPS-Anwesenheit', featurePayrollFoundation: 'Abrechnungsgrundlage', featureAdvancedReports: 'Erweiterte Berichte',
    separateAdmin: 'Separate Administrationsoberfläche', platformTitle: 'Plattforminhaber',
    platformDetail: 'Mandantenübergreifende Sicht für Plattformabläufe. Unternehmensaktionen sind hier absichtlich schreibgeschützt.',
    platformScope: 'Plattformbereich', noCompanies: 'Keine Unternehmen im Plattformbereich', noTenants: 'Die Plattform-API hat für diesen Arbeitsbereich keine Mandanten geliefert.',
    company: 'Unternehmen', plan: 'Plan', seats: 'Plätze', lastActivity: 'Letzte Aktivität',
    cancel: 'Abbrechen', closeDialog: 'Dialog schließen',
  },
} as const;

const commonCopy = {
  en: {
    operationsDesk: 'operations desk', workspace: 'Workspace', account: 'Account', activeWorkspace: 'Active workspace', support: 'Support', language: 'Language',
    demoSafe: 'Demo-safe workspace', authNotConnected: 'Authentication is not connected. Data remains scoped to the active API workspace.',
    authLoading: 'Loading the secure workspace…', authRequired: 'Sign-in is required to access this workspace.', authError: 'The workspace could not be initialized.',
    openNavigation: 'Open navigation', closeNavigation: 'Close navigation', retry: 'Retry',
    mondayOperationalOverview: 'Monday · operational overview', goodMorningAmina: 'Good morning, Amina.',
    decisionSurfaceReviewExceptions: 'Decision surface for {date}. Review the exceptions first.', liveWorkspace: 'Live workspace',
    todayAtAGlance: 'Today at a glance', peopleAccountedFor: 'people accounted for', lateAbsent: '{late} late · {absent} absent', presencePercent: '{percent}% presence',
    requestsToDecide: 'Requests to decide', openQueue: 'Open queue →', payrollPosture: 'Payroll posture', inspectCalculation: 'Inspect calculation →',
    signalsRequiringAttention: 'Signals requiring attention', exceptionsSurfaced: 'Exceptions are intentionally surfaced, not buried.',
    noAlertsInQueue: 'No alerts in the queue', operatingPictureClean: 'The operating picture is clean right now.',
    operatingFootprint: 'Operating footprint', activeTenantStructured: 'How the active tenant is structured.',
    branchesDepartmentsDevicesConnected: '{branches} branches · {departments} departments · {connected}/{total} devices connected',
    firstName: 'First name', lastName: 'Last name', email: 'Email', monthlySalary: 'Monthly salary', employee: 'Employee', department: 'Department',
    branch: 'Branch', role: 'Role', status: 'Status', joined: 'Joined', date: 'Date', checkIn: 'Check in', checkOut: 'Check out', hours: 'Hours',
  },
  ar: {
    operationsDesk: 'مكتب العمليات', workspace: 'مساحة العمل', account: 'الحساب', activeWorkspace: 'مساحة العمل النشطة', support: 'الدعم', language: 'اللغة',
    demoSafe: 'مساحة عمل آمنة للعرض', authNotConnected: 'المصادقة غير متصلة. تظل البيانات محصورة في مساحة عمل API النشطة.',
    authLoading: 'جارٍ تحميل مساحة العمل الآمنة…', authRequired: 'يلزم تسجيل الدخول للوصول إلى مساحة العمل هذه.', authError: 'تعذر تهيئة مساحة العمل.',
    openNavigation: 'فتح التنقل', closeNavigation: 'إغلاق التنقل', retry: 'إعادة المحاولة',
    mondayOperationalOverview: 'نظرة تشغيلية ليوم الاثنين', goodMorningAmina: 'صباح الخير، أمينة.',
    decisionSurfaceReviewExceptions: 'سطح قرار بتاريخ {date}. راجع الاستثناءات أولاً.', liveWorkspace: 'مساحة عمل مباشرة',
    todayAtAGlance: 'ملخص اليوم', peopleAccountedFor: 'أشخاص تم حصرهم', lateAbsent: '{late} متأخر · {absent} غائب', presencePercent: '{percent}% حضور',
    requestsToDecide: 'طلبات تحتاج قراراً', openQueue: 'فتح القائمة ←', payrollPosture: 'حالة الرواتب', inspectCalculation: 'فحص الحساب ←',
    signalsRequiringAttention: 'إشارات تحتاج إلى انتباه', exceptionsSurfaced: 'تظهر الاستثناءات بوضوح ولا تُخفى.',
    noAlertsInQueue: 'لا توجد تنبيهات في القائمة', operatingPictureClean: 'الصورة التشغيلية واضحة حالياً.',
    operatingFootprint: 'البصمة التشغيلية', activeTenantStructured: 'هيكل مساحة العمل النشطة.',
    branchesDepartmentsDevicesConnected: '{branches} فروع · {departments} أقسام · {connected}/{total} أجهزة متصلة',
    firstName: 'الاسم الأول', lastName: 'اسم العائلة', email: 'البريد الإلكتروني', monthlySalary: 'الراتب الشهري', employee: 'الموظف', department: 'القسم',
    branch: 'الفرع', role: 'الدور', status: 'الحالة', joined: 'تاريخ الانضمام', date: 'التاريخ', checkIn: 'الحضور', checkOut: 'الانصراف', hours: 'الساعات',
  },
  fr: {
    operationsDesk: 'bureau des opérations', workspace: 'Espace de travail', account: 'Compte', activeWorkspace: 'Espace actif', support: 'Assistance', language: 'Langue',
    demoSafe: 'Espace de démonstration sécurisé', authNotConnected: 'L’authentification n’est pas connectée. Les données restent liées à l’espace API actif.',
    authLoading: 'Chargement de l’espace de travail sécurisé…', authRequired: 'La connexion est requise pour accéder à cet espace.', authError: 'L’espace de travail n’a pas pu être initialisé.',
    openNavigation: 'Ouvrir la navigation', closeNavigation: 'Fermer la navigation', retry: 'Réessayer',
    mondayOperationalOverview: 'vue opérationnelle du lundi', goodMorningAmina: 'Bonjour, Amina.',
    decisionSurfaceReviewExceptions: 'Surface de décision du {date}. Examinez d’abord les exceptions.', liveWorkspace: 'Espace actif',
    todayAtAGlance: 'En bref aujourd’hui', peopleAccountedFor: 'personnes comptabilisées', lateAbsent: '{late} en retard · {absent} absentes', presencePercent: '{percent}% de présence',
    requestsToDecide: 'Demandes à décider', openQueue: 'Ouvrir la file →', payrollPosture: 'État de la paie', inspectCalculation: 'Inspecter le calcul →',
    signalsRequiringAttention: 'Signaux nécessitant une attention', exceptionsSurfaced: 'Les exceptions sont exposées, jamais masquées.',
    noAlertsInQueue: 'Aucune alerte dans la file', operatingPictureClean: 'La situation opérationnelle est claire.',
    operatingFootprint: 'Empreinte opérationnelle', activeTenantStructured: 'Structure de l’espace actif.',
    branchesDepartmentsDevicesConnected: '{branches} agences · {departments} départements · {connected}/{total} appareils connectés',
    firstName: 'Prénom', lastName: 'Nom', email: 'E-mail', monthlySalary: 'Salaire mensuel', employee: 'Employé', department: 'Département',
    branch: 'Agence', role: 'Rôle', status: 'Statut', joined: 'Arrivée', date: 'Date', checkIn: 'Arrivée', checkOut: 'Départ', hours: 'Heures',
  },
  de: {
    operationsDesk: 'Operationsbereich', workspace: 'Arbeitsbereich', account: 'Konto', activeWorkspace: 'Aktiver Arbeitsbereich', support: 'Support', language: 'Sprache',
    demoSafe: 'Sicherer Demo-Arbeitsbereich', authNotConnected: 'Die Authentifizierung ist nicht verbunden. Daten bleiben auf den aktiven API-Arbeitsbereich begrenzt.',
    authLoading: 'Sicherer Arbeitsbereich wird geladen…', authRequired: 'Für den Zugriff auf diesen Arbeitsbereich ist eine Anmeldung erforderlich.', authError: 'Der Arbeitsbereich konnte nicht initialisiert werden.',
    openNavigation: 'Navigation öffnen', closeNavigation: 'Navigation schließen', retry: 'Erneut versuchen',
    mondayOperationalOverview: 'operative Übersicht am Montag', goodMorningAmina: 'Guten Morgen, Amina.',
    decisionSurfaceReviewExceptions: 'Entscheidungsansicht für {date}. Prüfen Sie zuerst die Ausnahmen.', liveWorkspace: 'Aktiver Arbeitsbereich',
    todayAtAGlance: 'Heute auf einen Blick', peopleAccountedFor: 'Personen erfasst', lateAbsent: '{late} verspätet · {absent} abwesend', presencePercent: '{percent}% Anwesenheit',
    requestsToDecide: 'Zu entscheidende Anfragen', openQueue: 'Warteschlange öffnen →', payrollPosture: 'Abrechnungsstatus', inspectCalculation: 'Berechnung prüfen →',
    signalsRequiringAttention: 'Signale mit Handlungsbedarf', exceptionsSurfaced: 'Ausnahmen werden sichtbar gemacht, nicht verborgen.',
    noAlertsInQueue: 'Keine Warnungen in der Warteschlange', operatingPictureClean: 'Das operative Bild ist derzeit sauber.',
    operatingFootprint: 'Operativer Fußabdruck', activeTenantStructured: 'Struktur des aktiven Mandanten.',
    branchesDepartmentsDevicesConnected: '{branches} Niederlassungen · {departments} Abteilungen · {connected}/{total} Geräte verbunden',
    firstName: 'Vorname', lastName: 'Nachname', email: 'E-Mail', monthlySalary: 'Monatsgehalt', employee: 'Mitarbeitender', department: 'Abteilung',
    branch: 'Niederlassung', role: 'Rolle', status: 'Status', joined: 'Beitritt', date: 'Datum', checkIn: 'Einchecken', checkOut: 'Auschecken', hours: 'Stunden',
  },
} as const;

const part4Copy = {
  en: {
    deviceMetadata: 'Device metadata', connection: 'Connection', connectionType: 'Connection type', networkAddress: 'Network address',
    identifier: 'Device identifier', adapter: 'Adapter', lastHealthCheck: 'Last health check', notRecorded: 'Not recorded',
    testConnection: 'Test connection', testingConnection: 'Testing connection…', connectionTested: 'Connection test completed',
    connectionTestFailed: 'Connection test failed', testResult: 'Connection test result', testedAt: 'Tested at',
    deviceMappings: 'Employee mappings', mappingDetail: 'Device-specific employee IDs used by this reader.',
    noDeviceMappings: 'No employee mappings', noDeviceMappingsDetail: 'Map an employee when this device returns a device-specific identifier.',
    mapEmployee: 'Map employee', deviceEmployeeId: 'Device employee ID', employeeMapped: 'Employee mapped to device',
    mappingFailed: 'Could not map employee', selectEmployee: 'Select employee', activeMapping: 'Active mapping',
    attendanceLocations: 'Attendance locations', attendanceLocationsDetail: 'Company geofences used to evaluate GPS attendance events.',
    addLocation: 'Add location', editLocation: 'Edit location', locationName: 'Location name', latitude: 'Latitude',
    longitude: 'Longitude', radiusMeters: 'Radius (meters)', activeLocation: 'Active location', inactiveLocation: 'Inactive location',
    locationCreated: 'Attendance location created', locationUpdated: 'Attendance location updated', locationSaveFailed: 'Could not save attendance location',
    noAttendanceLocations: 'No attendance locations configured', noAttendanceLocationsDetail: 'Add a location before requiring GPS attendance.',
    saveLocation: 'Save location', locationState: 'GPS attendance state', locationNotRequired: 'Location not required',
    locationVerified: 'Inside geofence', locationOutside: 'Outside geofence', locationLowAccuracy: 'Low GPS accuracy',
    locationPending: 'Checking GPS position', locationUnavailable: 'GPS unavailable', locationAccuracy: 'Accuracy',
    locationCoordinates: 'Coordinates', gpsPermissionDenied: 'Browser location permission was denied. Attendance was not sent.',
    gpsUnavailable: 'Browser location is unavailable. Attendance was not sent.', gpsRequesting: 'Requesting a GPS position…',
    attendanceOutsideGeofence: 'Attendance was not accepted because the position is outside the company geofence.',
    attendanceLocationRejected: 'The attendance location could not be verified.', attendanceLocationCaptured: 'GPS position captured',
    accuracyMeters: 'Accuracy (meters)', insideGeofenceHint: 'Inside the configured attendance area.', outsideGeofenceHint: 'Outside every active configured attendance area.',
    lowAccuracyHint: 'The browser reported a low-accuracy position. Review the GPS policy and try again.',
    noCoordinatesHint: 'No coordinates were returned for this attendance event.',
    deviceConnectionLan: 'LAN', deviceConnectionHttp: 'HTTP', deviceConnectionCloud: 'Cloud', deviceConnectionUnknown: 'Unknown',
    connectionStateUnreachable: 'Unreachable', connectionStateAuthFailure: 'Authentication failure', connectionStateUnsupported: 'Unsupported',
    connectionStateConfigError: 'Configuration error', connectionStateUnknown: 'Unknown',
    metadataUnavailable: 'No metadata returned by the API.', syncResult: 'Sync result', syncCompleted: 'Sync completed',
    syncQueued: 'Sync queued', syncUnavailableResult: 'Sync unavailable', syncMessage: 'Message',
  },
  ar: {
    deviceMetadata: 'بيانات الجهاز', connection: 'الاتصال', connectionType: 'نوع الاتصال', networkAddress: 'عنوان الشبكة',
    identifier: 'معرّف الجهاز', adapter: 'الموصل', lastHealthCheck: 'آخر فحص للصحة', notRecorded: 'غير مسجل',
    testConnection: 'اختبار الاتصال', testingConnection: 'جارٍ اختبار الاتصال…', connectionTested: 'اكتمل اختبار الاتصال',
    connectionTestFailed: 'فشل اختبار الاتصال', testResult: 'نتيجة اختبار الاتصال', testedAt: 'وقت الاختبار',
    deviceMappings: 'ربط الموظفين', mappingDetail: 'معرّفات الموظفين الخاصة بهذا الجهاز كما يعيدها القارئ.',
    noDeviceMappings: 'لا توجد عمليات ربط', noDeviceMappingsDetail: 'اربط موظفاً عند استخدام معرّف خاص بالجهاز.',
    mapEmployee: 'ربط موظف', deviceEmployeeId: 'معرّف الموظف على الجهاز', employeeMapped: 'تم ربط الموظف بالجهاز',
    mappingFailed: 'تعذر ربط الموظف', selectEmployee: 'اختر موظفاً', activeMapping: 'ربط نشط',
    attendanceLocations: 'مواقع الحضور', attendanceLocationsDetail: 'النطاقات الجغرافية للشركة لتقييم أحداث الحضور عبر GPS.',
    addLocation: 'إضافة موقع', editLocation: 'تعديل الموقع', locationName: 'اسم الموقع', latitude: 'خط العرض',
    longitude: 'خط الطول', radiusMeters: 'النطاق (بالمتر)', activeLocation: 'موقع نشط', inactiveLocation: 'موقع غير نشط',
    locationCreated: 'تم إنشاء موقع الحضور', locationUpdated: 'تم تحديث موقع الحضور', locationSaveFailed: 'تعذر حفظ موقع الحضور',
    noAttendanceLocations: 'لا توجد مواقع حضور مُعدة', noAttendanceLocationsDetail: 'أضف موقعاً قبل إلزام الحضور عبر GPS.',
    saveLocation: 'حفظ الموقع', locationState: 'حالة الحضور عبر GPS', locationNotRequired: 'الموقع غير مطلوب',
    locationVerified: 'داخل النطاق الجغرافي', locationOutside: 'خارج النطاق الجغرافي', locationLowAccuracy: 'دقة GPS منخفضة',
    locationPending: 'جارٍ التحقق من الموقع', locationUnavailable: 'GPS غير متاح', locationAccuracy: 'الدقة',
    locationCoordinates: 'الإحداثيات', gpsPermissionDenied: 'تم رفض إذن الموقع في المتصفح. لم يتم إرسال الحضور.',
    gpsUnavailable: 'موقع المتصفح غير متاح. لم يتم إرسال الحضور.', gpsRequesting: 'جارٍ طلب الموقع…',
    attendanceOutsideGeofence: 'لم يُقبل الحضور لأن الموقع خارج النطاق الجغرافي للشركة.',
    attendanceLocationRejected: 'تعذر التحقق من موقع الحضور.', attendanceLocationCaptured: 'تم التقاط موقع GPS',
    accuracyMeters: 'الدقة (بالمتر)', insideGeofenceHint: 'داخل منطقة الحضور المُعدة.', outsideGeofenceHint: 'خارج جميع مناطق الحضور النشطة.',
    lowAccuracyHint: 'أبلغ المتصفح عن موقع منخفض الدقة. راجع سياسة GPS وحاول مرة أخرى.',
    noCoordinatesHint: 'لم تُرجع إحداثيات لهذا الحدث.', deviceConnectionLan: 'شبكة محلية', deviceConnectionHttp: 'HTTP',
    deviceConnectionCloud: 'سحابي', deviceConnectionUnknown: 'غير معروف', connectionStateUnreachable: 'لا يمكن الوصول إليه',
    connectionStateAuthFailure: 'فشل المصادقة', connectionStateUnsupported: 'غير مدعوم', connectionStateConfigError: 'خطأ في الإعداد',
    connectionStateUnknown: 'غير معروف', metadataUnavailable: 'لم تُرجع الواجهة بيانات وصفية.', syncResult: 'نتيجة المزامنة',
    syncCompleted: 'اكتملت المزامنة', syncQueued: 'وُضعت المزامنة في قائمة الانتظار', syncUnavailableResult: 'المزامنة غير متاحة', syncMessage: 'الرسالة',
  },
  fr: {
    deviceMetadata: 'Métadonnées de l’appareil', connection: 'Connexion', connectionType: 'Type de connexion', networkAddress: 'Adresse réseau',
    identifier: 'Identifiant de l’appareil', adapter: 'Adaptateur', lastHealthCheck: 'Dernier contrôle', notRecorded: 'Non enregistré',
    testConnection: 'Tester la connexion', testingConnection: 'Test de connexion…', connectionTested: 'Test de connexion terminé',
    connectionTestFailed: 'Échec du test de connexion', testResult: 'Résultat du test', testedAt: 'Testé le',
    deviceMappings: 'Associations employés', mappingDetail: 'Identifiants employés propres à cet appareil.',
    noDeviceMappings: 'Aucune association', noDeviceMappingsDetail: 'Associez un employé avec l’identifiant renvoyé par cet appareil.',
    mapEmployee: 'Associer un employé', deviceEmployeeId: 'Identifiant employé appareil', employeeMapped: 'Employé associé',
    mappingFailed: 'Impossible d’associer l’employé', selectEmployee: 'Sélectionner un employé', activeMapping: 'Association active',
    attendanceLocations: 'Lieux de présence', attendanceLocationsDetail: 'Périmètres de l’entreprise utilisés pour les événements GPS.',
    addLocation: 'Ajouter un lieu', editLocation: 'Modifier le lieu', locationName: 'Nom du lieu', latitude: 'Latitude',
    longitude: 'Longitude', radiusMeters: 'Rayon (mètres)', activeLocation: 'Lieu actif', inactiveLocation: 'Lieu inactif',
    locationCreated: 'Lieu de présence créé', locationUpdated: 'Lieu de présence mis à jour', locationSaveFailed: 'Impossible d’enregistrer le lieu',
    noAttendanceLocations: 'Aucun lieu de présence configuré', noAttendanceLocationsDetail: 'Ajoutez un lieu avant d’exiger le GPS.',
    saveLocation: 'Enregistrer le lieu', locationState: 'État GPS de la présence', locationNotRequired: 'Localisation non requise',
    locationVerified: 'Dans le périmètre', locationOutside: 'Hors périmètre', locationLowAccuracy: 'Précision GPS faible',
    locationPending: 'Vérification GPS', locationUnavailable: 'GPS indisponible', locationAccuracy: 'Précision',
    locationCoordinates: 'Coordonnées', gpsPermissionDenied: 'La permission de localisation a été refusée. La présence n’a pas été envoyée.',
    gpsUnavailable: 'La localisation du navigateur est indisponible. La présence n’a pas été envoyée.', gpsRequesting: 'Demande de position GPS…',
    attendanceOutsideGeofence: 'Présence refusée : la position est hors du périmètre de l’entreprise.',
    attendanceLocationRejected: 'La localisation de la présence n’a pas pu être vérifiée.', attendanceLocationCaptured: 'Position GPS capturée',
    accuracyMeters: 'Précision (mètres)', insideGeofenceHint: 'Dans la zone de présence configurée.', outsideGeofenceHint: 'Hors de toutes les zones actives.',
    lowAccuracyHint: 'Le navigateur a fourni une position peu précise. Vérifiez la politique GPS puis réessayez.',
    noCoordinatesHint: 'Aucune coordonnée n’a été renvoyée.', deviceConnectionLan: 'LAN', deviceConnectionHttp: 'HTTP',
    deviceConnectionCloud: 'Cloud', deviceConnectionUnknown: 'Inconnu', connectionStateUnreachable: 'Injoignable',
    connectionStateAuthFailure: 'Échec d’authentification', connectionStateUnsupported: 'Non pris en charge', connectionStateConfigError: 'Erreur de configuration',
    connectionStateUnknown: 'Inconnu', metadataUnavailable: 'Aucune métadonnée renvoyée par l’API.', syncResult: 'Résultat de synchronisation',
    syncCompleted: 'Synchronisation terminée', syncQueued: 'Synchronisation en file', syncUnavailableResult: 'Synchronisation indisponible', syncMessage: 'Message',
  },
  de: {
    deviceMetadata: 'Gerätemetadaten', connection: 'Verbindung', connectionType: 'Verbindungstyp', networkAddress: 'Netzwerkadresse',
    identifier: 'Gerätekennung', adapter: 'Adapter', lastHealthCheck: 'Letzte Gesundheitsprüfung', notRecorded: 'Nicht erfasst',
    testConnection: 'Verbindung testen', testingConnection: 'Verbindung wird getestet…', connectionTested: 'Verbindungstest abgeschlossen',
    connectionTestFailed: 'Verbindungstest fehlgeschlagen', testResult: 'Verbindungstestergebnis', testedAt: 'Getestet am',
    deviceMappings: 'Mitarbeiterzuordnungen', mappingDetail: 'Gerätespezifische Mitarbeiter-IDs dieses Lesegeräts.',
    noDeviceMappings: 'Keine Zuordnungen', noDeviceMappingsDetail: 'Ordnen Sie einen Mitarbeitenden mit der gerätespezifischen ID zu.',
    mapEmployee: 'Mitarbeitenden zuordnen', deviceEmployeeId: 'Gerätespezifische Mitarbeiter-ID', employeeMapped: 'Mitarbeitender zugeordnet',
    mappingFailed: 'Mitarbeitender konnte nicht zugeordnet werden', selectEmployee: 'Mitarbeitenden auswählen', activeMapping: 'Aktive Zuordnung',
    attendanceLocations: 'Anwesenheitsstandorte', attendanceLocationsDetail: 'Unternehmens-Geofences zur Bewertung von GPS-Anwesenheitsereignissen.',
    addLocation: 'Standort hinzufügen', editLocation: 'Standort bearbeiten', locationName: 'Standortname', latitude: 'Breitengrad',
    longitude: 'Längengrad', radiusMeters: 'Radius (Meter)', activeLocation: 'Aktiver Standort', inactiveLocation: 'Inaktiver Standort',
    locationCreated: 'Anwesenheitsstandort erstellt', locationUpdated: 'Anwesenheitsstandort aktualisiert', locationSaveFailed: 'Anwesenheitsstandort konnte nicht gespeichert werden',
    noAttendanceLocations: 'Keine Anwesenheitsstandorte konfiguriert', noAttendanceLocationsDetail: 'Fügen Sie einen Standort hinzu, bevor GPS-Anwesenheit erforderlich ist.',
    saveLocation: 'Standort speichern', locationState: 'GPS-Anwesenheitsstatus', locationNotRequired: 'Standort nicht erforderlich',
    locationVerified: 'Innerhalb des Geofences', locationOutside: 'Außerhalb des Geofences', locationLowAccuracy: 'Niedrige GPS-Genauigkeit',
    locationPending: 'GPS-Standort wird geprüft', locationUnavailable: 'GPS nicht verfügbar', locationAccuracy: 'Genauigkeit',
    locationCoordinates: 'Koordinaten', gpsPermissionDenied: 'Die Browser-Standortberechtigung wurde verweigert. Anwesenheit wurde nicht gesendet.',
    gpsUnavailable: 'Browser-Standort ist nicht verfügbar. Anwesenheit wurde nicht gesendet.', gpsRequesting: 'GPS-Position wird angefordert…',
    attendanceOutsideGeofence: 'Anwesenheit abgelehnt: Die Position liegt außerhalb des Unternehmens-Geofences.',
    attendanceLocationRejected: 'Der Anwesenheitsstandort konnte nicht geprüft werden.', attendanceLocationCaptured: 'GPS-Position erfasst',
    accuracyMeters: 'Genauigkeit (Meter)', insideGeofenceHint: 'Innerhalb des konfigurierten Anwesenheitsbereichs.', outsideGeofenceHint: 'Außerhalb aller aktiven Bereiche.',
    lowAccuracyHint: 'Der Browser meldete eine ungenaue Position. Prüfen Sie die GPS-Richtlinie und versuchen Sie es erneut.',
    noCoordinatesHint: 'Für dieses Ereignis wurden keine Koordinaten zurückgegeben.', deviceConnectionLan: 'LAN', deviceConnectionHttp: 'HTTP',
    deviceConnectionCloud: 'Cloud', deviceConnectionUnknown: 'Unbekannt', connectionStateUnreachable: 'Nicht erreichbar',
    connectionStateAuthFailure: 'Authentifizierungsfehler', connectionStateUnsupported: 'Nicht unterstützt', connectionStateConfigError: 'Konfigurationsfehler',
    connectionStateUnknown: 'Unbekannt', metadataUnavailable: 'Die API hat keine Metadaten geliefert.', syncResult: 'Synchronisierungsergebnis',
    syncCompleted: 'Synchronisierung abgeschlossen', syncQueued: 'Synchronisierung eingereiht', syncUnavailableResult: 'Synchronisierung nicht verfügbar', syncMessage: 'Nachricht',
  },
} as const;

type CopyKey = keyof typeof copy.en;
type AppCopyKey = CopyKey | keyof typeof pageCopy.en | keyof typeof commonCopy.en | keyof typeof part4Copy.en;
const dictionaries: Record<Locale, Partial<Record<AppCopyKey, string>>> = {
  en: { ...copy.en, ...pageCopy.en, ...commonCopy.en, ...part4Copy.en },
  ar: { ...copy.en, ...copy.ar, ...pageCopy.ar, ...commonCopy.ar, ...part4Copy.ar },
  fr: { ...copy.en, ...copy.fr, ...pageCopy.fr, ...commonCopy.fr, ...part4Copy.fr },
  de: { ...copy.en, ...copy.de, ...pageCopy.de, ...commonCopy.de, ...part4Copy.de },
};
const I18nContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void; t: (key: AppCopyKey) => string }>({
  locale: 'en',
  setLocale: () => undefined,
  t: (key) => dictionaries.en[key] ?? key,
});
function useI18n() { return useContext(I18nContext); }

function cn(...parts: Array<string | false | null | undefined>) { return parts.filter(Boolean).join(' '); }
function queryStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' ? status : null;
}
function apiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  const data = (error as { data?: unknown }).data;
  if (data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string') {
    return (data as { error: string }).error;
  }
  return fallback;
}
function activeIntlLocale() {
  const locale = document.documentElement.lang || 'en';
  return locale === 'ar' ? 'ar-EG' : locale;
}
function money(value: number | undefined, currency = 'EGP') {
  return new Intl.NumberFormat(activeIntlLocale(), { style: 'currency', currency, maximumFractionDigits: 0 }).format(value || 0);
}
function date(value?: string) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(activeIntlLocale(), { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
}
function time(value?: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(activeIntlLocale(), { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}
function periodLabel(value?: string) {
  if (!value) return '—';
  const match = /^([A-Za-z]+)\s+(\d{4})$/.exec(value.trim());
  if (!match) return value;
  const month = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december',
  ].indexOf(match[1].toLowerCase());
  if (month < 0) return value;
  return new Intl.DateTimeFormat(activeIntlLocale(), { month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(Number(match[2]), month, 1)),
  );
}

function Button({ children, variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' | 'outline' | 'danger' }) {
  return <button {...props} className={cn('inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all duration-200 focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50', variant === 'primary' && 'bg-primary text-primary-foreground hover:brightness-110', variant === 'quiet' && 'text-muted-foreground hover:bg-muted hover:text-foreground', variant === 'outline' && 'border border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted/40', variant === 'danger' && 'border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive/15', className)}>{children}</button>;
}
function Card({ children, className = '', ...props }: HTMLAttributes<HTMLDivElement>) { return <section {...props} className={cn('rounded-xl border border-border bg-card shadow-[var(--shadow-sm)]', className)}>{children}</section>; }
function Badge({ children, tone = 'neutral', ...props }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'accent' }) { return <span {...props} className={cn('inline-flex items-center rounded-full px-2 py-1 text-[11px] font-bold uppercase tracking-[.08em]', tone === 'good' && 'bg-primary/10 text-primary', tone === 'warn' && 'bg-accent/15 text-primary-dark', tone === 'bad' && 'bg-destructive/10 text-destructive', tone === 'accent' && 'bg-secondary/10 text-secondary', tone === 'neutral' && 'bg-muted text-muted-foreground')}>{children}</span>; }
function Skeleton({ className = '' }: { className?: string }) { return <div className={cn('animate-pulse rounded-md bg-muted', className)} />; }
function Empty({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) { return <div className="flex min-h-44 flex-col items-center justify-center p-8 text-center"><div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground"><Database size={18} /></div><h3 className="font-display font-semibold">{title}</h3><p className="mt-1 max-w-sm text-sm text-muted-foreground">{detail}</p>{action && <div className="mt-4">{action}</div>}</div>; }
function ErrorState({ retry }: { retry: () => void }) { const { t } = useI18n(); return <div className="flex min-h-36 flex-col items-center justify-center gap-2 p-6 text-center"><AlertCircle className="text-destructive" size={22} /><p className="text-sm font-semibold">{t('operationalFeedLoadFailed')}</p><p className="text-xs text-muted-foreground">{t('checkWorkspace')}</p><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>; }
function SectionTitle({ eyebrow, title, detail, action }: { eyebrow?: string; title: string; detail?: string; action?: ReactNode }) { return <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-1 text-[11px] font-bold uppercase tracking-[.16em] text-primary">{eyebrow}</p><h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>{detail && <p className="mt-1 text-sm text-muted-foreground">{detail}</p>}</div>{action}</div>; }
function Status({ value }: { value: string }) {
  const { t } = useI18n();
   const tone = ['active', 'connected', 'approved', 'present', 'calculated', 'finalized', 'configured', 'completed'].includes(value) ? 'good' : ['attention', 'pending', 'trial', 'draft', 'syncing', 'incomplete', 'late', 'not_configured', 'adapter_pending', 'unavailable'].includes(value) ? 'warn' : ['rejected', 'offline', 'suspended', 'past_due', 'absent', 'outside_geofence', 'cancelled', 'inactive'].includes(value) ? 'bad' : 'neutral';
  const statusKey: Record<string, AppCopyKey> = {
     active: 'statusActive', inactive: 'statusInactive', locked: 'statusLocked', connected: 'statusConnected', approved: 'statusApproved',
      present: 'statusPresent', late: 'statusLate', calculated: 'statusCalculated', finalized: 'statusFinalized', configured: 'statusConfigured',
    completed: 'statusCompleted', attention: 'statusAttention', pending: 'statusPending',
    trial: 'statusTrial', draft: 'statusDraft', syncing: 'statusSyncing',
    incomplete: 'statusIncomplete', rejected: 'statusRejected', offline: 'statusOffline',
    suspended: 'statusSuspended', past_due: 'statusPastDue', absent: 'statusAbsent',
    outside_geofence: 'statusOutsideGeofence', not_configured: 'statusNotConfigured',
    adapter_pending: 'statusAdapterPending', unavailable: 'statusUnavailable',
    cancelled: 'statusCancelled', on_leave: 'statusOnLeave', holiday: 'statusHoliday',
  };
  return <Badge tone={tone as any}>{statusKey[value] ? t(statusKey[value]) : value.replaceAll('_', ' ')}</Badge>;
}

function statusLabel(value: string, t: (key: AppCopyKey) => string) {
  const keys: Record<string, AppCopyKey> = {
    present: 'statusPresent',
    late: 'statusLate',
    absent: 'statusAbsent',
    on_leave: 'statusOnLeave',
    incomplete: 'statusIncomplete',
    holiday: 'statusHoliday',
  };
  return keys[value] ? t(keys[value]) : value.replaceAll('_', ' ');
}

function severityLabel(value: string) {
  const { t } = useI18n();
  const key: Record<string, AppCopyKey> = {
    info: 'severityInfo',
    warning: 'severityWarning',
    critical: 'severityCritical',
  };
  return key[value] ? t(key[value]) : value;
}

function featureLabel(value: string) {
  const { t } = useI18n();
  const key: Record<string, AppCopyKey> = {
    gps_attendance: 'featureGpsAttendance',
    payroll_foundation: 'featurePayrollFoundation',
    advanced_reports: 'featureAdvancedReports',
  };
  return key[value] ? t(key[value]) : value.replaceAll('_', ' ');
}

function roleLabel(value: string, t: (key: AppCopyKey) => string) {
  const key: Record<string, AppCopyKey> = {
     employee: 'roleEmployee',
     manager: 'roleManager',
     company_owner: 'roleCompanyOwner',
     platform_owner: 'rolePlatformOwner',
  };
  return key[value] ? t(key[value]) : value.replaceAll('_', ' ');
}

function requestTypeLabel(value: string, t: (key: AppCopyKey) => string) {
  const key: Record<string, AppCopyKey> = {
    'Annual leave': 'annualLeave',
    'Sick leave': 'sickLeave',
    'Short absence': 'shortAbsence',
    'Late arrival': 'lateArrival',
    'Early departure': 'earlyDeparture',
    'Remote work': 'remoteWork',
    'Personal errand': 'personalErrand',
  };
  return key[value] ? t(key[value]) : value;
}

function localizedValue(value: string | undefined, keys: Record<string, AppCopyKey>, t: (key: AppCopyKey) => string) {
  return value && keys[value] ? t(keys[value]) : value || '—';
}

function departmentLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, {
    Operations: 'departmentOperations',
    'People & Culture': 'departmentPeopleCulture',
  }, t);
}

function branchLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, {
    'Alexandria Hub': 'branchAlexandriaHub',
    'Cairo HQ': 'branchCairoHq',
  }, t);
}

function cityLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, {
    Alexandria: 'cityAlexandria',
    Cairo: 'cityCairo',
  }, t);
}

function planLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, { Business: 'planBusiness' }, t);
}

function deviceNameLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, { 'Cairo entrance reader': 'deviceCairoEntranceReader' }, t);
}

function manufacturerLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, { 'Generic biometric reader': 'manufacturerGenericBiometricReader' }, t);
}

function modelLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return localizedValue(value, { 'Adapter pending': 'modelAdapterPending' }, t);
}

function deviceNoteLabel(value: string | undefined, t: (key: AppCopyKey) => string) {
  return value === 'Hardware connector is not configured. No attendance sync is being simulated.'
    ? t('hardwareConnectorNote')
    : value || '';
}

function WorkspaceState({ kind, retry }: { kind: 'loading' | 'unauthorized' | 'error'; retry?: () => void }) {
  const { t } = useI18n();
  const title = kind === 'loading' ? t('authLoading') : kind === 'unauthorized' ? t('authRequired') : t('authError');
  const detail = kind === 'loading' ? t('checkWorkspace') : kind === 'unauthorized' ? t('authNotConnected') : t('checkWorkspace');
  return <div className="min-h-[100dvh] bg-background px-4 py-10 sm:px-8"><div className="mx-auto flex min-h-[70dvh] max-w-xl items-center justify-center"><Card className="w-full p-7 text-center sm:p-10"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary"><ShieldCheck size={22} /></div><h1 className="mt-5 font-display text-2xl font-semibold">{title}</h1><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">{detail}</p>{kind !== 'loading' && retry ? <Button className="mt-6" onClick={retry}>{t('retry')}</Button> : null}</Card></div></div>;
}

function Shell({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const { locale, setLocale, t } = useI18n();
  const isArabic = locale === 'ar';
  const workspaceQuery = useGetWorkspace();
  const summaryQuery = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey(), enabled: Boolean(workspaceQuery.data) } });
  useEffect(() => {
    setOpen(false);
  }, [location]);
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);
  if (workspaceQuery.isLoading) return <WorkspaceState kind="loading" />;
  if (workspaceQuery.isError || !workspaceQuery.data) {
    const status = queryStatus(workspaceQuery.error);
    return <WorkspaceState kind={status === 401 || status === 403 ? 'unauthorized' : 'error'} retry={() => void workspaceQuery.refetch()} />;
  }
  const workspace = workspaceQuery.data;
  const labels: Record<Locale, string> = {
    en: t('languageEnglish'),
    ar: t('languageArabic'),
    fr: t('languageFrench'),
    de: t('languageGerman'),
  };
  const capabilities = workspace.capabilities || [];
  const canSee = (item: NavItem) =>
    item.roles.includes(workspace.role as WorkspaceRole) &&
    (!item.capability || capabilities.includes(item.capability));
  const visibleNav = nav.filter(canSee);
  const visibleSecondaryNav = secondaryNav.filter(canSee);
  const pendingRequests = (summaryQuery.data?.requests.pendingLeave ?? 0) + (summaryQuery.data?.requests.pendingPermissions ?? 0);
  return <div className="app-noise min-h-[100dvh] bg-background" dir={isArabic ? 'rtl' : 'ltr'}>
     <aside id="workspace-navigation" className={cn('fixed inset-y-0 z-50 flex w-[248px] flex-col bg-secondary px-4 py-5 text-sidebar-foreground shadow-2xl transition-transform duration-300 lg:translate-x-0', isArabic ? 'right-0' : 'left-0', open ? 'translate-x-0' : isArabic ? 'translate-x-full' : '-translate-x-full')} dir={isArabic ? 'rtl' : 'ltr'}>
      <div className="flex items-center gap-3 px-3 pb-8"><div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><span className="font-display text-lg font-bold">V</span></div><div><div className="font-display text-[17px] font-bold tracking-tight">VAR HR</div><div className="text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/55">{t('operationsDesk')}</div></div></div>
      <Button variant="quiet" className={cn('absolute top-4 p-2 text-sidebar-foreground/70 hover:bg-white/10 hover:text-sidebar-foreground lg:hidden', isArabic ? 'left-4' : 'right-4')} onClick={() => setOpen(false)} aria-label={t('closeNavigation')} data-testid="button-close-navigation"><X size={18} /></Button>
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.15em] text-sidebar-foreground/45">{t('workspace')}</div>
      <nav className="space-y-1">{visibleNav.map(({ href, key, icon: Icon }) => <Link key={href} href={href} onClick={() => setOpen(false)} data-testid={`link-nav-${key}`} className={cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', location === href ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 hover:bg-white/5 hover:text-sidebar-foreground')}><Icon size={17} strokeWidth={1.8} /><span>{t(key)}</span>{href === '/requests' && pendingRequests > 0 && <span className="ms-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-secondary">{pendingRequests}</span>}</Link>)}</nav>
      <div className="my-5 border-t border-sidebar-border" />
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.15em] text-sidebar-foreground/45">{t('account')}</div>
      <nav className="space-y-1">{visibleSecondaryNav.map(({ href, key, icon: Icon }) => <Link key={href} href={href} onClick={() => setOpen(false)} data-testid={`link-nav-${key}`} className={cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', location === href ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 hover:bg-white/5 hover:text-sidebar-foreground')}><Icon size={17} strokeWidth={1.8} /><span>{t(key)}</span></Link>)}</nav>
      <div className="mt-auto rounded-xl border border-white/10 bg-white/5 p-3"><div className="flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={15} className="text-primary" /> {t('demoSafe')}</div><p className="mt-1 text-[11px] leading-relaxed text-sidebar-foreground/55">{t('authNotConnected')}</p></div>
    </aside>
      <button aria-label={t('closeNavigation')} aria-hidden={!open} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className={cn('fixed inset-0 z-40 bg-secondary/45 backdrop-blur-[1px] transition-opacity duration-300 lg:hidden', open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0')} />
      <div className={isArabic ? 'lg:pr-[248px]' : 'lg:pl-[248px]'}>
       <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/80 bg-background/90 px-4 backdrop-blur-md sm:px-8"><div className="flex min-w-0 items-center gap-3"><Button variant="outline" className="min-h-9 min-w-9 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label={t('openNavigation')} aria-controls="workspace-navigation" aria-expanded={open} data-testid="button-open-navigation"><span aria-hidden="true" className="flex w-5 flex-col gap-1"><span className="h-0.5 w-full rounded-full bg-foreground" /><span className="h-0.5 w-full rounded-full bg-foreground" /><span className="h-0.5 w-full rounded-full bg-foreground" /></span></Button><div className="hidden text-xs text-muted-foreground sm:block">{t('activeWorkspace')}</div><div className="flex min-w-0 items-center gap-2 truncate font-semibold"><Building2 size={16} className="shrink-0 text-primary" />{workspace.company.name}<ChevronDown size={14} className="shrink-0 text-muted-foreground" /></div></div><div className="flex items-center gap-1 sm:gap-2"><div className="hidden text-xs font-medium text-muted-foreground sm:block">{roleLabel(workspace.role, t)}</div><div className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1.5 text-xs text-muted-foreground sm:gap-2 sm:px-3 sm:py-2"><Globe2 size={14} className="shrink-0" /> <select aria-label={t('language')} data-testid="select-language" value={locale} onChange={(e) => setLocale(e.target.value as Locale)} className="max-w-[76px] bg-transparent font-medium outline-none sm:max-w-none">{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div><Button variant="quiet" className="hidden p-2 sm:inline-flex" title={t('support')} aria-label={t('support')} data-testid="button-support"><LifeBuoy size={18} /></Button></div></header>
      <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">{children}</main>
    </div>
  </div>;
}

function tr(key: AppCopyKey, vars: Record<string, string | number> = {}) { const { t } = useI18n(); return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key)); }
function Overview() {
  const { t } = useI18n();
  const q = useGetDashboardSummary(); const d = q.data; const departments = useListDepartments(); const branches = useListBranches(); const workspace = useGetWorkspace();
  const currency = workspace.data?.company.currency ?? 'EGP';
  const localizedAlerts = d?.alerts?.map((alert: any) => alert.id === 'device-adapter'
    ? { ...alert, title: t('alertBiometricTitle'), detail: t('alertBiometricDetail') }
    : alert.id === 'employee-limit'
      ? { ...alert, title: t('alertPlanTitle'), detail: t('alertPlanDetail') }
      : alert);
  if (q.isLoading) return <><Skeleton className="h-10 w-64" /><div className="mt-8 grid gap-4 md:grid-cols-3"><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /></div></>;
  if (q.isError || !d) return <ErrorState retry={() => q.refetch()} />;
  return <div className="animate-in">
     <SectionTitle eyebrow={t('mondayOperationalOverview')} title={t('goodMorningAmina')} detail={tr('decisionSurfaceReviewExceptions', { date: date(d.date) })} action={<div className="flex items-center gap-2"><Badge tone="good"><span className="me-1 h-1.5 w-1.5 rounded-full bg-primary" />{t('liveWorkspace')}</Badge><Button variant="outline" onClick={() => q.refetch()}><RefreshCw size={15} />{t('retry')}</Button></div>} />
    <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr_1fr]">
      <Card className="overflow-hidden bg-secondary p-5 text-sidebar-foreground sm:p-6"><div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-[.16em] text-sidebar-foreground/55">{t('todayAtAGlance')}</p><h2 className="mt-3 font-display text-4xl font-semibold">{d.attendance.present}<span className="text-lg text-sidebar-foreground/45"> / {d.workforce.activeEmployees}</span></h2><p className="mt-1 text-sm text-sidebar-foreground/65">{t('peopleAccountedFor')}</p></div><div className="rounded-lg bg-primary/20 p-2 text-primary"><Users size={20} /></div></div><div className="mt-7 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (d.attendance.present / Math.max(1, d.workforce.activeEmployees)) * 100)}%` }} /></div><div className="mt-3 flex justify-between text-xs text-sidebar-foreground/55"><span>{tr('lateAbsent', { late: d.attendance.late, absent: d.attendance.absent })}</span><span>{tr('presencePercent', { percent: Math.round((d.attendance.present / Math.max(1, d.workforce.activeEmployees)) * 100) })}</span></div></Card>
      <Card className="p-5 sm:p-6"><p className="text-xs uppercase tracking-[.16em] text-muted-foreground">{t('requestsToDecide')}</p><div className="mt-4 flex items-end justify-between"><div className="font-display text-4xl font-semibold">{d.requests.pendingLeave + d.requests.pendingPermissions}</div><ArrowUpRight className="text-accent" size={20} /></div><p className="mt-2 text-sm text-muted-foreground">{d.requests.pendingLeave} {t('leave')} · {d.requests.pendingPermissions} {t('permission')}</p><Link href="/requests" className="mt-6 inline-flex text-sm font-bold text-primary hover:underline">{t('openQueue')}</Link></Card>
       <Card className="p-5 sm:p-6"><p className="text-xs uppercase tracking-[.16em] text-muted-foreground">{t('payrollPosture')}</p><div className="mt-4 font-display text-2xl font-semibold">{periodLabel(d.payroll.periodLabel)}</div><div className="mt-2 flex items-center gap-2"><Status value={d.payroll.status} /><span className="text-sm text-muted-foreground">{money(d.payroll.totalNet, currency)}</span></div><Link href="/payroll" className="mt-6 inline-flex text-sm font-bold text-primary hover:underline">{t('inspectCalculation')}</Link></Card>
    </div>
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
       <Card><div className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-display text-lg font-semibold">{t('signalsRequiringAttention')}</h2><p className="text-sm text-muted-foreground">{t('exceptionsSurfaced')}</p></div><AlertCircle size={18} className="text-accent" /></div>{localizedAlerts?.length ? <div className="divide-y divide-border">{localizedAlerts.map((a: any) => <div key={a.id} className="flex gap-4 p-5" data-testid={`alert-${a.id}`}><div className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', a.severity === 'critical' ? 'bg-destructive' : a.severity === 'warning' ? 'bg-accent' : 'bg-primary')} /><div><div className="font-semibold">{a.title}</div><p className="mt-1 text-sm text-muted-foreground">{a.detail}</p></div><Badge tone={a.severity === 'critical' ? 'bad' : a.severity === 'warning' ? 'warn' : 'neutral'}>{severityLabel(a.severity)}</Badge></div>)}</div> : <Empty title={t('noAlertsInQueue')} detail={t('operatingPictureClean')} />}</Card>
        <Card><div className="border-b border-border p-5"><h2 className="font-display text-lg font-semibold">{t('operatingFootprint')}</h2><p className="text-sm text-muted-foreground">{t('activeTenantStructured')}</p></div><div className="space-y-1 p-3">{departments.data?.slice(0, 4).map((item: any) => <div className="flex items-center justify-between rounded-lg px-3 py-3 hover:bg-muted/60" key={item.id}><div className="flex items-center gap-3"><div className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary"><BriefcaseBusiness size={15} /></div><span className="text-sm font-semibold">{departmentLabel(item.name, t)}</span></div><span className="font-mono text-xs text-muted-foreground">{item.employeeCount}</span></div>) || <Skeleton className="h-32" />}</div><div className="border-t border-border p-4 text-xs text-muted-foreground">{tr('branchesDepartmentsDevicesConnected', { branches: branches.data?.length || 0, departments: d.workforce.departments, connected: d.devices.connected, total: d.devices.total })}</div></Card>
    </div>
  </div>;
}

function Employees() {
  const { t } = useI18n();
  const qc = useQueryClient(); const workspaceQuery = useGetWorkspace(); const canManageEmployees = workspaceQuery.data?.capabilities?.includes('employees.manage') ?? false; const [search, setSearch] = useState(''); const [status, setStatus] = useState('all'); const [showCreate, setShowCreate] = useState(false); const [selected, setSelected] = useState<string | null>(null);
  const currency = workspaceQuery.data?.company.currency ?? 'EGP';
  const params = useMemo(() => ({ search: search || undefined, status: status as any }), [search, status]); const q = useListEmployees(params); const depts = useListDepartments(); const branches = useListBranches(); const create = useCreateEmployee(); const createDepartment = useCreateDepartment(); const createBranch = useCreateBranch(); const employee = useGetEmployee(selected || '', { query: { enabled: !!selected, queryKey: getGetEmployeeQueryKey(selected || '') } }); const update = useUpdateEmployee();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', departmentId: '', branchId: '', joinedOn: new Date().toISOString().slice(0, 10), salary: '0', role: 'employee' });
  function submit(e: FormEvent) { e.preventDefault(); create.mutate({ data: { ...form, salary: Number(form.salary), departmentId: form.departmentId, branchId: form.branchId, role: form.role as any } as any }, { onSuccess: () => { toast.success(t('employeeAdded')); setShowCreate(false); qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); }, onError: () => toast.error(t('couldNotCreateEmployee')) }); }
   return <div className="animate-in"><SectionTitle eyebrow={t('employeesEyebrow')} title={t('employeesTitle')} detail={t('employeesDetail')} action={canManageEmployees ? <Button onClick={() => setShowCreate(true)} data-testid="button-create-employee"><Plus size={16} />{t('addEmployee')}</Button> : undefined} /><Card><div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row"><div className="relative flex-1"><Search className="absolute start-3 top-2.5 text-muted-foreground" size={16} /><input data-testid="input-employee-search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('searchEmployees')} className="h-10 w-full rounded-lg border border-input bg-background ps-9 pe-3 text-sm outline-none focus:border-primary" /></div><select data-testid="select-employee-status" value={status} onChange={e => setStatus(e.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">{t('allStatuses')}</option><option value="active">{t('active')}</option><option value="inactive">{t('inactive')}</option></select></div>{q.isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : q.isError ? <ErrorState retry={() => q.refetch()} /> : q.data?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm rtl:text-right"><thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground"><tr><th className="px-5 py-3">{t('employee')}</th><th className="px-4 py-3">{t('department')}</th><th className="px-4 py-3">{t('branch')}</th><th className="px-4 py-3">{t('role')}</th><th className="px-4 py-3">{t('status')}</th><th className="px-5 py-3 text-right rtl:text-left">{t('joined')}</th></tr></thead><tbody className="divide-y divide-border">{q.data.map((item: any) => <tr key={item.id} onClick={() => setSelected(item.id)} className="cursor-pointer transition-colors hover:bg-muted/40" data-testid={`row-employee-${item.id}`}><td className="px-5 py-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{item.avatarInitials || `${item.firstName[0]}${item.lastName[0]}`}</div><div><div className="font-semibold">{item.firstName} {item.lastName}</div><div className="text-xs text-muted-foreground">{item.employeeNumber} · {item.email}</div></div></div></td><td className="px-4 py-4">{departmentLabel(item.department?.name, t)}</td><td className="px-4 py-4">{branchLabel(item.branch?.name, t)}</td><td className="px-4 py-4">{roleLabel(item.role, t)}</td><td className="px-4 py-4"><Status value={item.status} /></td><td className="px-5 py-4 text-right text-muted-foreground rtl:text-left">{date(item.joinedOn)}</td></tr>)}</tbody></table></div> : <Empty title={t('noEmployeesMatch')} detail={t('adjustEmployeeSearch')} action={canManageEmployees ? <Button onClick={() => setShowCreate(true)}><Plus size={15} />{t('addEmployee')}</Button> : undefined} />}</Card>
     {showCreate && <Modal title={t('addEmployee')} onClose={() => setShowCreate(false)}><form onSubmit={submit} className="space-y-4">{[['firstName','firstName'],['lastName','lastName'],['email','email'],['salary','monthlySalary']].map(([key,label]) => <label key={key} className="block text-sm font-semibold">{t(label as AppCopyKey)}<input required={key !== 'salary'} type={key === 'salary' ? 'number' : key === 'email' ? 'email' : 'text'} value={(form as any)[key]} onChange={e => setForm({...form, [key]: e.target.value})} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" /></label>)}<div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">{t('department')}<div className="mt-1 flex gap-2"><select required value={form.departmentId} onChange={e => setForm({...form,departmentId:e.target.value})} className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm font-normal"><option value="">{t('selectOption')}</option>{depts.data?.map((x:any)=><option key={x.id} value={x.id}>{departmentLabel(x.name, t)}</option>)}</select><Button type="button" variant="outline" className="px-2" title={t('createDepartmentPrompt')} onClick={()=>{const name=window.prompt(t('createDepartmentPrompt'));if(name)createDepartment.mutate({data:{name}},{onSuccess:()=>{toast.success(t('departmentCreated'));qc.invalidateQueries({queryKey:getListDepartmentsQueryKey()})}})}}><Plus size={15}/></Button></div></label><label className="text-sm font-semibold">{t('branch')}<div className="mt-1 flex gap-2"><select required value={form.branchId} onChange={e => setForm({...form,branchId:e.target.value})} className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm font-normal"><option value="">{t('selectOption')}</option>{branches.data?.map((x:any)=><option key={x.id} value={x.id}>{branchLabel(x.name, t)}</option>)}</select><Button type="button" variant="outline" className="px-2" title={t('createBranchPrompt')} onClick={()=>{const name=window.prompt(t('createBranchPrompt'));const city=window.prompt(t('branchCityPrompt'));if(name&&city)createBranch.mutate({data:{name,city,gpsEnabled:false}},{onSuccess:()=>{toast.success(t('branchCreated'));qc.invalidateQueries({queryKey:getListBranchesQueryKey()})}})}}><Plus size={15}/></Button></div></label></div><div className="flex justify-end gap-2 pt-2"><Button type="button" variant="quiet" onClick={() => setShowCreate(false)}>{t('cancel')}</Button><Button disabled={create.isPending} type="submit">{create.isPending ? t('saving') : t('createEmployee')}</Button></div></form></Modal>}
       {selected && <Modal title={t('employeeProfile')} onClose={() => setSelected(null)}>{employee.isLoading ? <Skeleton className="h-40" /> : employee.data ? <div><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 font-bold text-primary">{employee.data.avatarInitials}</div><div><h3 className="font-display text-xl font-semibold">{employee.data.firstName} {employee.data.lastName}</h3><p className="text-sm text-muted-foreground">{employee.data.email}</p></div></div><div className="mt-6 grid grid-cols-2 gap-3 text-sm"><Info label={t('employeeNumber')} value={employee.data.employeeNumber} /><Info label={t('department')} value={departmentLabel(employee.data.department?.name, t)} /><Info label={t('branch')} value={branchLabel(employee.data.branch?.name, t)} /><Info label={t('salary')} value={money(employee.data.salary, currency)} /></div>{canManageEmployees && <Button className="mt-6" variant="outline" onClick={() => update.mutate({ employeeId: employee.data.id, data: { status: employee.data.status === 'active' ? 'inactive' : 'active' } as any }, { onSuccess: () => { toast.success(t('employeeStatusUpdated')); qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); qc.invalidateQueries({ queryKey: getGetEmployeeQueryKey(employee.data.id) }); } })}>{employee.data.status === 'active' ? t('markInactive') : t('reactivateEmployee')}</Button>}</div> : <ErrorState retry={() => employee.refetch()} />}</Modal>}
  </div>;
}

function Attendance() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const workspace = useGetWorkspace();
  const [tab, setTab] = useState<'today' | 'history'>('today');
  const [filters, setFilters] = useState({ from: '', to: '', employeeId: '' });
  const [correction, setCorrection] = useState<any | null>(null);
  const [gpsState, setGpsState] = useState('not_required');
  const today = useGetAttendanceToday();
  const employees = useListEmployees({ status: 'active' });
  const history = useListAttendanceHistory({
    from: filters.from || undefined,
    to: filters.to || undefined,
    employeeId: filters.employeeId || undefined,
  });
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const correct = useCorrectAttendance();
  const isScoped = workspace.data?.role === 'employee' || workspace.data?.role === 'manager';
  const canCorrect = workspace.data?.capabilities?.includes('attendance.correct') ?? false;
  const record = today.data?.records?.find((item: any) => item.employee.id === workspace.data?.employeeId);
  const action = record?.checkIn && !record.checkOut ? 'out' : 'in';
  const employeeDepartment = record?.employee?.department ? departmentLabel(record.employee.department, t) : t('companyAttendanceView');
  const toDateTimeInput = (value?: string | null) => value ? new Date(value).toISOString().slice(0, 16) : '';
  const displayTime = (value?: string | null) => value ? time(value) : t('missing');
  function locationLabel(value?: string | null) {
    return value === 'verified' ? t('locationVerified')
      : value === 'outside_geofence' ? t('locationOutside')
        : value === 'low_accuracy' ? t('locationLowAccuracy')
          : value === 'pending' ? t('locationPending')
            : value === 'unavailable' ? t('locationUnavailable')
              : value === 'requesting' ? t('gpsRequesting')
                : value === 'captured' ? t('attendanceLocationCaptured')
                  : t('locationNotRequired');
  }
  async function event(kind: 'in' | 'out') {
    setGpsState('requesting');
    let location: { latitude: number; longitude: number; accuracyMeters: number; capturedAt: string } | null = null;
    if (navigator.geolocation) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }));
        location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
          capturedAt: new Date().toISOString(),
        };
      } catch (error) {
        setGpsState('unavailable');
        toast.warning((error as GeolocationPositionError)?.code === 1 ? t('gpsPermissionDenied') : t('gpsUnavailable'));
      }
    } else {
      setGpsState('unavailable');
      toast.warning(t('gpsUnavailable'));
    }
    const data = location ? { source: 'web', ...location } : { source: 'web' };
    (kind === 'in' ? checkIn : checkOut).mutate({ data } as any, {
      onSuccess: () => {
        setGpsState(location ? 'captured' : 'unavailable');
        toast.success(t(kind === 'in' ? 'checkInRecorded' : 'checkOutRecorded'));
        qc.invalidateQueries({ queryKey: getGetAttendanceTodayQueryKey() });
        qc.invalidateQueries({ queryKey: getListAttendanceHistoryQueryKey() });
      },
      onError: (error) => toast.error(apiErrorMessage(error, t('attendanceNotAccepted'))),
    });
  }
  function openCorrection(item: any) {
    setCorrection({
      id: item.id,
      checkIn: toDateTimeInput(item.checkIn),
      checkOut: toDateTimeInput(item.checkOut),
      status: item.status,
      reason: '',
    });
  }
  function submitCorrection(event: FormEvent) {
    event.preventDefault();
    if (!correction?.reason.trim()) return;
    correct.mutate({
      attendanceId: correction.id,
      data: {
        checkIn: correction.checkIn ? new Date(correction.checkIn).toISOString() : null,
        checkOut: correction.checkOut ? new Date(correction.checkOut).toISOString() : null,
        status: correction.status,
        reason: correction.reason.trim(),
      } as any,
    }, {
      onSuccess: () => {
        toast.success(t('attendanceCorrectionUpdated'));
        setCorrection(null);
        qc.invalidateQueries({ queryKey: getGetAttendanceTodayQueryKey() });
        qc.invalidateQueries({ queryKey: getListAttendanceHistoryQueryKey() });
      },
      onError: () => toast.error(t('attendanceCorrectionFailed')),
    });
  }
  return <div className="animate-in">
    <SectionTitle eyebrow={t('attendance')} title={t('attendance')} detail={t('attendanceRulesDetail')} action={<div className="flex gap-2"><Button variant={tab === 'today' ? 'primary' : 'outline'} onClick={() => setTab('today')}>{t('today')}</Button><Button variant={tab === 'history' ? 'primary' : 'outline'} onClick={() => setTab('history')}>{t('history')}</Button></div>} />
    {tab === 'today' ? <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
       <Card className="bg-secondary p-6 text-sidebar-foreground">
        <p className="text-xs uppercase tracking-[.16em] text-sidebar-foreground/55">{isScoped ? t('currentEmployeeContext') : t('companyAttendanceView')}</p>
        <h2 className="mt-3 font-display text-2xl font-semibold">{record?.employee?.name || t('companyAttendanceView')}</h2>
        <p className="mt-1 text-sm text-sidebar-foreground/60">{employeeDepartment}</p>
        <div className="my-8 h-px bg-white/10" />
         <div className="flex items-center justify-between"><div><p className="text-xs text-sidebar-foreground/50">{t('status')}</p><div className="mt-1">{record ? <Status value={record.status} /> : <Badge>{t('notAvailable')}</Badge>}</div></div><div className="text-right"><p className="text-xs text-sidebar-foreground/50">{t('scheduledStart')}</p><p className="mt-1 font-mono text-lg">{record?.scheduledStart || '—'}</p></div></div>
         <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4"><span className="text-xs text-sidebar-foreground/55">{t('locationState')}</span><Badge tone={gpsState === 'verified' || gpsState === 'captured' ? 'good' : gpsState === 'outside_geofence' || gpsState === 'low_accuracy' ? 'warn' : 'neutral'}>{locationLabel(gpsState)}</Badge></div>
         {isScoped ? <><Button disabled={!record || (action === 'in' ? checkIn.isPending : checkOut.isPending) || gpsState === 'requesting'} onClick={() => void event(action)} className="mt-7 w-full bg-accent text-secondary hover:bg-accent/90">{gpsState === 'requesting' ? t('gpsRequesting') : action === 'in' ? t('checkInNow') : t('checkOutNow')} <ArrowUpRight size={16} /></Button><p className="mt-3 text-center text-[11px] text-sidebar-foreground/45">{t('webEventPolicy')}</p></> : <p className="mt-7 text-center text-xs text-sidebar-foreground/55">{t('attendanceFilters')}</p>}
      </Card>
       <Card><div className="border-b border-border p-5"><h2 className="font-display text-lg font-semibold">{t('todayRegister')}</h2><p className="text-sm text-muted-foreground">{today.data?.date ? date(today.data.date) : t('loadingOperationalDate')}</p></div>{today.isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : today.isError ? <ErrorState retry={() => today.refetch()} /> : today.data?.records?.length ? <div className="divide-y divide-border">{today.data.records.slice(0, 12).map((x: any) => <div className="flex items-center justify-between gap-4 p-4" key={x.id}><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-muted text-xs font-bold">{x.employee.initials}</div><div><div className="font-semibold">{x.employee.name}</div><div className="text-xs text-muted-foreground">{displayTime(x.checkIn)} → {displayTime(x.checkOut)} · {x.workedHours}h</div></div></div><div className="flex flex-col items-end gap-1"><Status value={x.status} /><span className="text-[10px] text-muted-foreground">{locationLabel(x.locationStatus)}</span></div></div>)}</div> : <Empty title={t('noAttendanceRecords')} detail={t('attendanceWillAppear')} />}</Card>
    </div> : <div className="space-y-4">
      <Card className="p-4"><div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Search size={16} className="text-primary" />{t('attendanceFilters')}</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Field label={t('filterFrom')} type="date" value={filters.from} onChange={(value) => setFilters({ ...filters, from: value })} /><Field label={t('filterTo')} type="date" value={filters.to} onChange={(value) => setFilters({ ...filters, to: value })} />{workspace.data?.role !== 'employee' ? <label className="block text-sm font-semibold">{t('employee')}<select value={filters.employeeId} onChange={(event) => setFilters({ ...filters, employeeId: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="">{t('allEmployees')}</option>{employees.data?.map((item: any) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName}</option>)}</select></label> : <div />}</div><div className="mt-3 flex justify-end"><Button variant="quiet" onClick={() => setFilters({ from: '', to: '', employeeId: '' })}>{t('clearFilters')}</Button></div></Card>
      <Card>{history.isLoading ? <Skeleton className="m-5 h-48" /> : history.isError ? <ErrorState retry={() => history.refetch()} /> : history.data?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm"><thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground"><tr><th className="px-5 py-3">{t('date')}</th><th className="px-4 py-3">{t('employee')}</th><th className="px-4 py-3">{t('checkIn')}</th><th className="px-4 py-3">{t('checkOut')}</th><th className="px-4 py-3">{t('hours')}</th><th className="px-5 py-3">{t('status')}</th>{canCorrect && <th className="px-5 py-3 text-right">{t('correctAttendance')}</th>}</tr></thead><tbody className="divide-y divide-border">{history.data.map((x: any) => <tr key={x.id}><td className="px-5 py-4">{date(x.date)}</td><td className="px-4 py-4 font-semibold">{x.employee.name}</td><td className="px-4 py-4">{displayTime(x.checkIn)}</td><td className="px-4 py-4">{displayTime(x.checkOut)}</td><td className="px-4 py-4 font-mono">{x.workedHours}</td><td className="px-5 py-4"><Status value={x.status} /></td>{canCorrect && <td className="px-5 py-4 text-right"><Button variant="outline" className="text-xs" onClick={() => openCorrection(x)}>{t('correctAttendance')}</Button></td>}</tr>)}</tbody></table></div> : <Empty title={t('noHistory')} detail={t('historyWillAppear')} />}</Card>
    </div>}
    {correction && <Modal title={t('correctAttendance')} onClose={() => setCorrection(null)}><form onSubmit={submitCorrection} className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><Field label={t('checkIn')} type="datetime-local" value={correction.checkIn} onChange={(value) => setCorrection({ ...correction, checkIn: value })} /><Field label={t('checkOut')} type="datetime-local" value={correction.checkOut} onChange={(value) => setCorrection({ ...correction, checkOut: value })} /></div><label className="block text-sm font-semibold">{t('status')}<select value={correction.status} onChange={(event) => setCorrection({ ...correction, status: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal">{['present', 'late', 'absent', 'on_leave', 'incomplete', 'holiday'].map((status) => <option key={status} value={status}>{statusLabel(status, t)}</option>)}</select></label><label className="block text-sm font-semibold">{t('correctionReason')}<textarea required minLength={1} value={correction.reason} onChange={(event) => setCorrection({ ...correction, reason: event.target.value })} placeholder={t('correctionReasonPlaceholder')} className="mt-1 min-h-24 w-full rounded-lg border border-input bg-background p-3 text-sm font-normal" /></label><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setCorrection(null)}>{t('cancel')}</Button><Button type="submit" disabled={correct.isPending}>{correct.isPending ? t('saving') : t('saveCorrection')}</Button></div></form></Modal>}
  </div>;
}

function Requests() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const workspaceQuery = useGetWorkspace();
  const capabilities = workspaceQuery.data?.capabilities || [];
  const canCreateLeave = capabilities.includes('leave.create');
  const canCreatePermissions = capabilities.includes('permissions.create');
  const canApproveLeave = capabilities.includes('leave.approve');
  const canApprovePermissions = capabilities.includes('permissions.approve');
  const currentEmployeeId = workspaceQuery.data?.employeeId;
  const [kind, setKind] = useState<'leave' | 'permission'>('leave');
  const [show, setShow] = useState(false);
  const [decision, setDecision] = useState<{ id: string; approved: boolean; type: 'leave' | 'permission' } | null>(null);
  const [decisionReason, setDecisionReason] = useState('');
  const balances = useListLeaveBalances();
  const leaves = useListLeaveRequests();
  const permissions = useListPermissionRequests();
  const createLeave = useCreateLeaveRequest();
  const createPermission = useCreatePermissionRequest();
  const decideLeave = useDecideLeaveRequest();
  const decidePermission = useDecidePermissionRequest();
  const [form, setForm] = useState<any>({ type: 'Annual leave', from: '', to: '', reason: '', date: '', startTime: '', endTime: '' });
  const leaveTypes = Array.from(new Set((balances.data || []).map((balance: any) => balance.type))) as string[];
  const canCreateCurrent = kind === 'leave' ? canCreateLeave : canCreatePermissions;
  function openRequest() {
    setForm({ type: kind === 'leave' ? leaveTypes[0] || 'Annual leave' : 'Short absence', from: '', to: '', reason: '', date: '', startTime: '', endTime: '' });
    setShow(true);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const mutation = kind === 'leave' ? createLeave : createPermission;
    const data = kind === 'leave'
      ? { type: form.type, from: form.from, to: form.to, reason: form.reason }
      : { type: form.type, date: form.date, startTime: form.startTime, endTime: form.endTime, reason: form.reason };
    mutation.mutate({ data } as any, {
      onSuccess: () => {
        toast.success(t('requestSubmitted'));
        setShow(false);
        qc.invalidateQueries({ queryKey: kind === 'leave' ? getListLeaveRequestsQueryKey() : getListPermissionRequestsQueryKey() });
        qc.invalidateQueries({ queryKey: getListLeaveBalancesQueryKey() });
      },
      onError: () => toast.error(t('couldNotSubmitRequest')),
    });
  }
  function openDecision(id: string, approved: boolean, type: 'leave' | 'permission') {
    setDecision({ id, approved, type });
    setDecisionReason('');
  }
  function confirmDecision(event: FormEvent) {
    event.preventDefault();
    if (decision && !decision.approved && !decisionReason.trim()) {
      toast.error(t('decisionReasonRequired'));
      return;
    }
    if (!decision) return;
    const mutation = decision.type === 'leave' ? decideLeave : decidePermission;
    mutation.mutate({ requestId: decision.id, data: { decision: decision.approved ? 'approved' : 'rejected', reason: decisionReason.trim() || undefined } as any }, {
      onSuccess: () => {
        toast.success(decision.approved ? t('requestApproved') : t('requestRejected'));
        setDecision(null);
        qc.invalidateQueries({ queryKey: decision.type === 'leave' ? getListLeaveRequestsQueryKey() : getListPermissionRequestsQueryKey() });
        qc.invalidateQueries({ queryKey: getListLeaveBalancesQueryKey() });
      },
      onError: () => toast.error(decision.approved ? t('couldNotSubmitRequest') : t('couldNotSubmitRequest')),
    });
  }
  const rows: any[] = kind === 'leave' ? (leaves.data || []) : (permissions.data || []);
  return <div className="animate-in">
    <SectionTitle eyebrow={t('decisionQueue')} title={t('requestsTitle')} detail={t('requestsDetail')} action={canCreateCurrent ? <Button onClick={openRequest} data-testid="button-create-request"><Plus size={16} />{t('newRequest')}</Button> : undefined} />
    <div className="grid gap-6 lg:grid-cols-[.72fr_1.28fr]"><div className="space-y-4"><Card className="p-5"><div className="flex items-center gap-2"><CalendarDays size={17} className="text-primary" /><h2 className="font-display font-semibold">{t('leaveBalances')}</h2></div><div className="mt-4 space-y-3">{balances.isLoading ? <Skeleton className="h-24" /> : balances.data?.length ? balances.data.map((b: any) => <div key={b.id}><div className="flex justify-between gap-3 text-sm"><span className="font-semibold">{requestTypeLabel(b.type, t)}<span className="block text-xs font-normal text-muted-foreground">{b.employee?.name}</span></span><span className="shrink-0 font-mono text-xs text-muted-foreground">{b.remaining} {t('daysRemaining')}</span></div><div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (b.used / Math.max(1, b.allocated)) * 100)}%` }} /></div></div>) : <Empty title={t('notAvailable')} detail={t('requestsAppear')} />}</div></Card><Card className="p-5"><p className="text-xs uppercase tracking-[.16em] text-muted-foreground">{t('queueHygiene')}</p><p className="mt-2 text-3xl font-display font-semibold">{(leaves.data || []).filter((x: any) => x.status === 'pending').length + (permissions.data || []).filter((x: any) => x.status === 'pending').length}</p><p className="text-sm text-muted-foreground">{t('pendingDecisions')}</p></Card></div><Card><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div className="flex gap-1 rounded-lg bg-muted p-1"><Button className="px-3 py-1.5 text-xs" variant={kind === 'leave' ? 'primary' : 'quiet'} onClick={() => setKind('leave')}>{t('leave')}</Button><Button className="px-3 py-1.5 text-xs" variant={kind === 'permission' ? 'primary' : 'quiet'} onClick={() => setKind('permission')}>{t('permission')}</Button></div><span className="text-xs text-muted-foreground">{rows.length} {t('records')}</span></div>{rows.length ? <div className="divide-y divide-border">{rows.map((r: any) => <div className="p-5" key={r.id}><div className="flex flex-col justify-between gap-3 sm:flex-row"><div><div className="flex items-center gap-2"><span className="font-semibold">{r.employee.name}</span><Status value={r.status} /></div><p className="mt-1 text-sm text-muted-foreground">{requestTypeLabel(r.type, t)} · {kind === 'leave' ? `${date(r.from)} – ${date(r.to)} · ${r.days} ${t('daysRemaining')}` : `${date(r.date)} · ${r.startTime} – ${r.endTime}`}</p><p className="mt-3 text-sm">{r.reason}</p>{r.decisionReason && <p className="mt-2 text-xs text-muted-foreground">{t('decisionReason')}: {r.decisionReason}</p>}</div>{r.status === 'pending' && r.employee.id !== currentEmployeeId && ((kind === 'leave' && canApproveLeave) || (kind === 'permission' && canApprovePermissions)) && <div className="flex shrink-0 gap-2"><Button variant="outline" className="text-primary" onClick={() => openDecision(r.id, true, kind)}><Check size={15} />{t('approve')}</Button><Button variant="danger" onClick={() => openDecision(r.id, false, kind)}><X size={15} />{t('reject')}</Button></div>}</div></div>)}</div> : <Empty title={t('queueClear')} detail={t('requestsAppear')} action={canCreateCurrent ? <Button onClick={openRequest}><Plus size={15} />{t('createRequest')}</Button> : undefined} />}</Card></div>
    {show && <Modal title={tr('newKindRequest', { kind: t(kind) })} onClose={() => setShow(false)}><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-semibold">{t('type')}{kind === 'leave' && leaveTypes.length ? <select required value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal">{leaveTypes.map((type) => <option key={type} value={type}>{requestTypeLabel(type, t)}</option>)}</select> : <input required value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal" />}</label>{kind === 'leave' ? <div className="grid grid-cols-2 gap-3"><Field label={t('from')} type="date" value={form.from} onChange={(value) => setForm({ ...form, from: value })} required /><Field label={t('to')} type="date" value={form.to} onChange={(value) => setForm({ ...form, to: value })} required /></div> : <div className="grid gap-3 sm:grid-cols-3"><Field label={t('date')} type="date" value={form.date} onChange={(value) => setForm({ ...form, date: value })} required /><Field label={t('start')} type="time" value={form.startTime} onChange={(value) => setForm({ ...form, startTime: value })} required /><Field label={t('end')} type="time" value={form.endTime} onChange={(value) => setForm({ ...form, endTime: value })} required /></div>}<label className="block text-sm font-semibold">{t('reason')}<textarea required value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} className="mt-1 min-h-24 w-full rounded-lg border border-input bg-background p-3 text-sm font-normal" /></label><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setShow(false)}>{t('cancel')}</Button><Button type="submit" disabled={kind === 'leave' ? createLeave.isPending : createPermission.isPending}>{t('submitRequest')}</Button></div></form></Modal>}
    {decision && <Modal title={t('confirmDecision')} onClose={() => setDecision(null)}><form onSubmit={confirmDecision} className="space-y-4"><p className="text-sm text-muted-foreground">{decision.approved ? t('requestApproved') : t('requestRejected')}</p><label className="block text-sm font-semibold">{t('decisionReason')}<textarea required={!decision.approved} value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)} placeholder={t('decisionReasonPlaceholder')} className="mt-1 min-h-24 w-full rounded-lg border border-input bg-background p-3 text-sm font-normal" /></label><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setDecision(null)}>{t('cancel')}</Button><Button type="submit" variant={decision.approved ? 'primary' : 'danger'} disabled={decideLeave.isPending || decidePermission.isPending}>{t('confirmDecision')}</Button></div></form></Modal>}
  </div>;
}

function Rules() {
  const { t } = useI18n();
  const qc = useQueryClient(); const q = useGetAttendanceRules(); const update = useUpdateAttendanceRules(); const [form, setForm] = useState<any>(null); useEffect(()=>{ if(q.data && !form) setForm({...q.data}); },[q.data,form]);
  if(q.isLoading || !form) return <Skeleton className="h-64" />; if(q.isError) return <ErrorState retry={()=>q.refetch()} />;
  function save(e:FormEvent){e.preventDefault(); update.mutate({data:{...form,graceMinutes:Number(form.graceMinutes),overtimeAfterMinutes:Number(form.overtimeAfterMinutes),locationRadiusMeters:Number(form.locationRadiusMeters)} as any},{onSuccess:()=>{toast.success(t('attendancePolicyUpdated'));qc.invalidateQueries({queryKey:getGetAttendanceRulesQueryKey()})}})}
  const rules = q.data as any;
   const weekdays: Array<{ value: string; key: AppCopyKey }> = [
     { value: 'Mon', key: 'monday' }, { value: 'Tue', key: 'tuesday' }, { value: 'Wed', key: 'wednesday' },
     { value: 'Thu', key: 'thursday' }, { value: 'Fri', key: 'friday' }, { value: 'Sat', key: 'saturday' },
     { value: 'Sun', key: 'sunday' },
   ];
   return <div className="animate-in"><SectionTitle eyebrow={t('policyControl')} title={t('attendanceRulesTitle')} detail={t('attendanceRulesDetail')} action={<Badge tone="accent">{t('version')} {rules.version || 1}</Badge>} /><form onSubmit={save} className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]"><Card className="p-6"><h2 className="font-display text-lg font-semibold">{t('workingHours')}</h2><p className="mt-1 text-sm text-muted-foreground">{t('rulesEffectiveNote')}</p><div className="mt-6 grid gap-5 sm:grid-cols-2"><Field label={t('workStarts')} type="time" value={form.workStart} onChange={v=>setForm({...form,workStart:v})} /><Field label={t('workEnds')} type="time" value={form.workEnd} onChange={v=>setForm({...form,workEnd:v})} /><Field label={t('gracePeriod')} type="number" value={form.graceMinutes} onChange={v=>setForm({...form,graceMinutes:v})} /><Field label={t('overtimeAfter')} type="number" value={form.overtimeAfterMinutes} onChange={v=>setForm({...form,overtimeAfterMinutes:v})} /></div><div className="mt-7 flex flex-wrap gap-2">{weekdays.map(({ value, key })=><button type="button" key={value} onClick={()=>{const days=form.workingDays || [];setForm({...form,workingDays:days.includes(value)?days.filter((x:string)=>x!==value):[...days,value]})}} className={cn('rounded-lg border px-3 py-2 text-xs font-bold', (form.workingDays || []).includes(value) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground')}>{t(key)}</button>)}</div></Card><div className="space-y-6"><Card className="p-6"><h2 className="font-display text-lg font-semibold">{t('locationVerification')}</h2><div className="mt-5 space-y-4"><label className="block text-sm font-semibold">{t('gpsPolicy')}<select value={form.gpsPolicy} onChange={e=>setForm({...form,gpsPolicy:e.target.value})} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="disabled">{t('disabled')}</option><option value="optional">{t('optional')}</option><option value="required">{t('required')}</option></select></label><Field label={t('locationRadius')} type="number" value={form.locationRadiusMeters} onChange={v=>setForm({...form,locationRadiusMeters:v})} /></div></Card><Card className="bg-muted/50 p-5"><div className="flex gap-3"><CircleHelp size={17} className="mt-0.5 text-primary" /><div><h3 className="text-sm font-semibold">{t('explainability')}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('attendanceExceptionsNote')}</p></div></div></Card><Button type="submit" disabled={update.isPending} className="w-full">{update.isPending ? t('savingPolicy') : t('saveAttendancePolicy')}</Button></div></form></div>;
}

function Reports() { const { t } = useI18n(); const [from,setFrom]=useState('');const [to,setTo]=useState(''); const params=useMemo(()=>({from:from||undefined,to:to||undefined}),[from,to]); const q=useGetAttendanceReport(params); return <div className="animate-in"><SectionTitle eyebrow={t('evidenceAnalysis')} title={t('attendanceReportsTitle')} detail={t('reportsDetail')} action={<Button variant="outline" onClick={()=>q.refetch()}><RefreshCw size={15}/>{t('refreshPreview')}</Button>} /><Card className="mb-6 p-4"><div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><Field label={t('from')} type="date" value={from} onChange={setFrom}/><Field label={t('to')} type="date" value={to} onChange={setTo}/><Button onClick={()=>q.refetch()}><BarChart3 size={15}/>{t('previewReport')}</Button></div></Card>{q.isLoading?<Skeleton className="h-60"/>:q.isError?<ErrorState retry={()=>q.refetch()}/>:q.data?<><div className="grid gap-4 sm:grid-cols-4">{[[t('present'),q.data.totals.present],[t('late'),q.data.totals.late],[t('absent'),q.data.totals.absent],[t('overtimeHours'),q.data.totals.overtimeHours]].map(([l,v])=><Card key={String(l)} className="p-4"><div className="text-xs uppercase tracking-wider text-muted-foreground">{l}</div><div className="mt-2 font-display text-2xl font-semibold">{v}</div></Card>)}</div><Card className="mt-6 overflow-hidden"><div className="border-b border-border p-5"><h2 className="font-display text-lg font-semibold">{t('employeeDetail')}</h2><p className="text-sm text-muted-foreground">{date(q.data.from)} – {date(q.data.to)}</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground"><tr><th className="px-5 py-3">{t('employee')}</th><th className="px-4 py-3">{t('present')}</th><th className="px-4 py-3">{t('late')}</th><th className="px-4 py-3">{t('absent')}</th><th className="px-4 py-3">{t('hours')}</th><th className="px-5 py-3">{t('overtimeHours')}</th></tr></thead><tbody className="divide-y divide-border">{q.data.rows.map((r:any)=><tr key={r.employee.id}><td className="px-5 py-4 font-semibold">{r.employee.name}</td><td className="px-4 py-4">{r.presentDays}</td><td className="px-4 py-4">{r.lateDays}</td><td className="px-4 py-4">{r.absentDays}</td><td className="px-4 py-4 font-mono">{r.workedHours}h</td><td className="px-5 py-4 font-mono">{r.overtimeHours}h</td></tr>)}</tbody></table></div></Card></>:<Empty title={t('chooseReportingWindow')} detail={t('setDatesAbove')} />}</div>; }

function Payroll() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const q = useListPayrollPeriods();
  const employees = useListEmployees({ status: 'active' });
  const createPeriod = useCreatePayrollPeriod();
  const calc = useCalculatePayroll();
  const finalize = useFinalizePayroll();
  const createAdjustment = useCreatePayrollAdjustment();
  const deleteAdjustment = useDeletePayrollAdjustment();
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [showPeriod, setShowPeriod] = useState(false);
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [periodForm, setPeriodForm] = useState({ label: '', from: '', to: '' });
  const [adjustmentForm, setAdjustmentForm] = useState({ employeeId: '', type: 'addition', category: 'fixed', amount: '', reason: '' });
  const selectedPeriod = q.data?.find((period: any) => period.id === selectedPeriodId);
  const calculation = useGetPayrollCalculation(selectedPeriodId || '', {
    query: { enabled: Boolean(selectedPeriodId), queryKey: getGetPayrollCalculationQueryKey(selectedPeriodId || '') },
  });
  const adjustments = useListPayrollAdjustments(selectedPeriodId ? { periodId: selectedPeriodId } : undefined, {
    query: { enabled: Boolean(selectedPeriodId), queryKey: getListPayrollAdjustmentsQueryKey(selectedPeriodId ? { periodId: selectedPeriodId } : undefined) },
  });
  function calculate(id: string) {
    calc.mutate({ periodId: id }, {
      onSuccess: () => {
        toast.success(t('payrollReady'));
        setSelectedPeriodId(id);
        setSelectedEmployeeId(null);
        qc.invalidateQueries({ queryKey: getListPayrollPeriodsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetPayrollCalculationQueryKey(id) });
        qc.invalidateQueries({ queryKey: getListPayrollAdjustmentsQueryKey({ periodId: id }) });
      },
      onError: () => toast.error(t('calculationFailed')),
    });
  }
  function selectPeriod(id: string) {
    setSelectedPeriodId(id);
    setSelectedEmployeeId(null);
  }
  function submitPeriod(event: FormEvent) {
    event.preventDefault();
    if (!periodForm.label.trim() || !periodForm.from || !periodForm.to || periodForm.from > periodForm.to) {
      toast.error(t('periodDateRangeInvalid'));
      return;
    }
    createPeriod.mutate({ data: { label: periodForm.label.trim(), from: periodForm.from, to: periodForm.to } }, {
      onSuccess: (period: any) => {
        toast.success(t('periodCreated'));
        setShowPeriod(false);
        setPeriodForm({ label: '', from: '', to: '' });
        selectPeriod(period.id);
        qc.invalidateQueries({ queryKey: getListPayrollPeriodsQueryKey() });
      },
      onError: () => toast.error(t('periodCreateFailed')),
    });
  }
  function finalizePeriod() {
    if (!selectedPeriodId) return;
    finalize.mutate({ periodId: selectedPeriodId }, {
      onSuccess: () => {
        toast.success(t('payrollFinalized'));
        qc.invalidateQueries({ queryKey: getListPayrollPeriodsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetPayrollCalculationQueryKey(selectedPeriodId) });
      },
      onError: () => toast.error(t('finalizeFailed')),
    });
  }
  function submitAdjustment(event: FormEvent) {
    event.preventDefault();
    if (!selectedPeriodId || !adjustmentForm.employeeId || !adjustmentForm.amount || Number(adjustmentForm.amount) < 0 || !adjustmentForm.reason.trim()) return;
    createAdjustment.mutate({
      data: {
        periodId: selectedPeriodId,
        employeeId: adjustmentForm.employeeId,
        type: adjustmentForm.type as 'addition' | 'deduction',
        category: adjustmentForm.category as 'fixed' | 'variable',
        amount: Number(adjustmentForm.amount),
        reason: adjustmentForm.reason.trim(),
      },
    }, {
      onSuccess: () => {
        toast.success(t('adjustmentCreated'));
        setShowAdjustment(false);
        setAdjustmentForm({ employeeId: '', type: 'addition', category: 'fixed', amount: '', reason: '' });
        qc.invalidateQueries({ queryKey: getListPayrollAdjustmentsQueryKey({ periodId: selectedPeriodId }) });
      },
      onError: () => toast.error(t('adjustmentCreateFailed')),
    });
  }
  function removeAdjustment(id: string) {
    deleteAdjustment.mutate({ adjustmentId: id }, {
      onSuccess: () => {
        toast.success(t('adjustmentDeleted'));
        qc.invalidateQueries({ queryKey: getListPayrollAdjustmentsQueryKey({ periodId: selectedPeriodId || undefined }) });
      },
      onError: () => toast.error(t('adjustmentDeleteFailed')),
    });
  }
  const selectedEmployee = calculation.data?.items.find((item: any) => item.employee.id === selectedEmployeeId);
  return <div className="animate-in">
    <SectionTitle eyebrow={t('generalPayroll')} title={t('payrollTitle')} detail={t('payrollDetail')} action={<Button onClick={() => setShowPeriod(true)}><Plus size={16} />{t('createPeriod')}</Button>} />
    <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
      <Card>
        <div className="border-b border-border p-5"><h2 className="font-display text-lg font-semibold">{t('periods')}</h2><p className="text-sm text-muted-foreground">{t('selectPeriod')}</p></div>
         {q.isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : q.isError ? <ErrorState retry={() => q.refetch()} /> : q.data?.length ? <div className="divide-y divide-border">{q.data.map((p: any) => <div key={p.id} className={cn('p-5 transition-colors hover:bg-muted/40', selectedPeriodId === p.id && 'bg-primary/5')}><button aria-label={`${t('selectPeriod')}: ${periodLabel(p.label)}`} className="block w-full text-left" onClick={() => selectPeriod(p.id)}><div className="flex items-center justify-between gap-3"><div><div className="font-semibold">{periodLabel(p.label)}</div><div className="mt-1 text-xs text-muted-foreground">{date(p.from)} – {date(p.to)} · {p.employeeCount} {t('employeeCount')}</div></div><Status value={p.status} /></div><div className="mt-3 text-sm font-mono">{money(p.totalNet)}</div></button><div className="mt-3 flex flex-wrap gap-2"><Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => selectPeriod(p.id)}>{t('viewPeriod')}</Button>{p.status !== 'finalized' && p.status !== 'locked' && <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => calculate(p.id)} disabled={calc.isPending}>{calc.isPending ? t('calculating') : t('calculate')}</Button>}</div></div>)}</div> : <Empty title={t('noPayrollPeriods')} detail={t('periodsFromApi')} />}
      </Card>
      <Card>
          {!selectedPeriodId ? <Empty title={t('selectPeriod')} detail={t('selectPeriodToCalculate')} /> : calculation.isLoading ? <div className="space-y-4 p-5"><Skeleton className="h-16" /><Skeleton className="h-32" /><Skeleton className="h-48" /></div> : calculation.isError || !calculation.data ? <Empty title={t('selectPeriod')} detail={selectedPeriod?.status === 'draft' ? t('selectPeriodToCalculate') : t('periodsFromApi')} action={selectedPeriod?.status === 'draft' ? <Button onClick={() => calculate(selectedPeriodId)} disabled={calc.isPending}>{calc.isPending ? t('calculating') : t('calculate')}</Button> : undefined} /> : <div><div className="flex flex-col justify-between gap-3 border-b border-border p-5 sm:flex-row sm:items-start"><div><p className="text-xs uppercase tracking-wider text-primary">{t('calculationHistory')}</p><h2 className="mt-1 font-display text-lg font-semibold">{periodLabel(calculation.data.period.label)}</h2><p className="mt-1 text-sm text-muted-foreground">{t('calculatedOn')} {date(calculation.data.calculatedAt)}</p></div><div className="flex items-center gap-2"><Status value={calculation.data.period.status} />{calculation.data.period.status === 'calculated' && <Button className="px-2 py-1 text-xs" onClick={finalizePeriod} disabled={finalize.isPending}>{t('finalize')}</Button>}</div></div><div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">{[[t('basic'), calculation.data.totals.basicSalary], [t('additions'), calculation.data.totals.additions], [t('overtime'), calculation.data.totals.overtime], [t('netSalary'), calculation.data.totals.netSalary]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-muted/60 p-3"><div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div><div className="mt-1 font-mono text-sm font-semibold">{money(Number(value))}</div></div>)}</div><div className="border-t border-border p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold">{t('calculationExplanation')}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{calculation.data.explanation || t('payrollFoundationExplanation')}</p></div><Button variant="outline" onClick={() => setShowAdjustment(true)} disabled={calculation.data.period.status === 'finalized' || calculation.data.period.status === 'locked'}><Plus size={15} />{t('addAdjustment')}</Button></div></div><div className="border-t border-border p-5"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{t('employeeDetails')}</h3><span className="text-xs text-muted-foreground">{calculation.data.items.length} {t('employeeCount')}</span></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-sm"><thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground"><tr><th className="px-3 py-3">{t('employee')}</th><th className="px-3 py-3">{t('basic')}</th><th className="px-3 py-3">{t('attendanceDeductions')}</th><th className="px-3 py-3">{t('otherDeductions')}</th><th className="px-3 py-3">{t('netSalary')}</th><th className="px-3 py-3">{t('details')}</th></tr></thead><tbody className="divide-y divide-border">{calculation.data.items.map((item: any) => <tr key={item.employee.id}><td className="px-3 py-3 font-semibold">{item.employee.name}<span className="block text-xs font-normal text-muted-foreground">{item.employee.department}</span></td><td className="px-3 py-3 font-mono">{money(item.basicSalary)}</td><td className="px-3 py-3 font-mono">{money(item.attendanceDeductions)}</td><td className="px-3 py-3 font-mono">{money(item.otherDeductions)}</td><td className="px-3 py-3 font-mono font-semibold">{money(item.netSalary)}</td><td className="px-3 py-3"><Button variant="quiet" className="px-2 py-1 text-xs" onClick={() => setSelectedEmployeeId(item.employee.id)}>{t('details')}</Button></td></tr>)}</tbody></table></div></div>{selectedEmployee && <div className="border-t border-border bg-muted/20 p-5"><div className="flex items-center justify-between gap-3"><h3 className="font-display font-semibold">{selectedEmployee.employee.name}</h3><Button variant="quiet" className="px-2 py-1 text-xs" onClick={() => setSelectedEmployeeId(null)}>{t('closeDetails')}</Button></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">{[[t('regularHours'), selectedEmployee.regularHours], [t('overtimeHours'), selectedEmployee.overtimeHours], [t('lateMinutes'), selectedEmployee.lateMinutes], [t('earlyCheckoutMinutes'), selectedEmployee.earlyCheckoutMinutes], [t('absentDays'), selectedEmployee.absentDays]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-card p-3"><div className="text-[11px] text-muted-foreground">{label}</div><div className="mt-1 font-mono text-sm font-semibold">{String(value)}</div></div>)}</div><h4 className="mt-5 text-sm font-semibold">{t('lineItems')}</h4><div className="mt-2 divide-y divide-border rounded-lg border border-border bg-card">{selectedEmployee.lineItems?.length ? selectedEmployee.lineItems.map((line: any, index: number) => <div className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between" key={`${line.label}-${index}`}><span className="font-medium">{line.label}<span className="block text-xs font-normal text-muted-foreground">{line.explanation}</span></span><span className={cn('font-mono text-sm', line.amount < 0 ? 'text-destructive' : 'text-primary')}>{money(line.amount)}</span></div>) : <p className="p-3 text-sm text-muted-foreground">{t('noLineItems')}</p>}</div></div>}<div className="border-t border-border p-5"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{t('adjustments')}</h3><span className="text-xs text-muted-foreground">{t('recalculateAfterAdjustment')}</span></div>{adjustments.isLoading ? <Skeleton className="mt-4 h-16" /> : adjustments.data?.length ? <div className="mt-4 divide-y divide-border rounded-lg border border-border">{adjustments.data.map((item: any) => <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between" key={item.id}><div><span className="font-semibold">{item.employee.name}</span><span className="ml-2 text-xs text-muted-foreground">{item.reason}</span><div className="mt-1 text-xs text-muted-foreground">{item.category === 'fixed' ? t('fixed') : t('variable')} · {item.type === 'addition' ? t('addition') : t('deduction')}</div></div><div className="flex items-center gap-3"><span className="font-mono">{money(item.type === 'deduction' ? -item.amount : item.amount)}</span>{calculation.data.period.status !== 'finalized' && calculation.data.period.status !== 'locked' && <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => removeAdjustment(item.id)} disabled={deleteAdjustment.isPending}>{t('remove')}</Button>}</div></div>)}</div> : <p className="mt-4 text-sm text-muted-foreground">{t('noAdjustments')}</p>}</div></div>}
      </Card>
    </div>
    {showPeriod && <Modal title={t('createPayrollPeriod')} onClose={() => setShowPeriod(false)}><form onSubmit={submitPeriod} className="space-y-4"><Field label={t('periodLabel')} value={periodForm.label} onChange={value => setPeriodForm({ ...periodForm, label: value })} required /><div className="grid gap-3 sm:grid-cols-2"><Field label={t('startDate')} type="date" value={periodForm.from} onChange={value => setPeriodForm({ ...periodForm, from: value })} required /><Field label={t('endDate')} type="date" value={periodForm.to} onChange={value => setPeriodForm({ ...periodForm, to: value })} required /></div><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setShowPeriod(false)}>{t('cancel')}</Button><Button type="submit" disabled={createPeriod.isPending}>{createPeriod.isPending ? t('saving') : t('createPeriod')}</Button></div></form></Modal>}
    {showAdjustment && <Modal title={t('addAdjustment')} onClose={() => setShowAdjustment(false)}><form onSubmit={submitAdjustment} className="space-y-4"><label className="block text-sm font-semibold">{t('employeeTarget')}<select required value={adjustmentForm.employeeId} onChange={event => setAdjustmentForm({ ...adjustmentForm, employeeId: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="">{t('selectEmployeeForAdjustment')}</option>{employees.data?.map((employee: any) => <option value={employee.id} key={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select></label><div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold">{t('adjustmentType')}<select value={adjustmentForm.type} onChange={event => setAdjustmentForm({ ...adjustmentForm, type: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="addition">{t('addition')}</option><option value="deduction">{t('deduction')}</option></select></label><label className="block text-sm font-semibold">{t('category')}<select value={adjustmentForm.category} onChange={event => setAdjustmentForm({ ...adjustmentForm, category: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="fixed">{t('fixed')}</option><option value="variable">{t('variable')}</option></select></label></div><Field label={t('amount')} type="number" value={adjustmentForm.amount} onChange={value => setAdjustmentForm({ ...adjustmentForm, amount: value })} required /><label className="block text-sm font-semibold">{t('reason')}<textarea required value={adjustmentForm.reason} onChange={event => setAdjustmentForm({ ...adjustmentForm, reason: event.target.value })} className="mt-1 min-h-24 w-full rounded-lg border border-input bg-background p-3 text-sm font-normal" /></label><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setShowAdjustment(false)}>{t('cancel')}</Button><Button type="submit" disabled={createAdjustment.isPending}>{createAdjustment.isPending ? t('saving') : t('addAdjustment')}</Button></div></form></Modal>}
  </div>;
}

function Devices() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const q = useListDevices();
  const branches = useListBranches();
  const employees = useListEmployees({ status: 'active' });
  const locations = useListAttendanceLocations();
  const create = useCreateDevice();
  const sync = useSyncDevice();
  const testConnection = useTestDeviceConnection();
  const createMapping = useCreateDeviceMapping();
  const deleteMapping = useDeleteDeviceMapping();
  const createLocation = useCreateAttendanceLocation();
  const updateLocation = useUpdateAttendanceLocation();
  const [show, setShow] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [form, setForm] = useState({ name: '', manufacturer: '', model: '', branchId: '', adapterKey: '', connectionType: 'unknown', host: '', port: '', deviceIdentifier: '' });
  const [mappingForm, setMappingForm] = useState({ employeeId: '', deviceEmployeeId: '' });
  const [locationForm, setLocationForm] = useState({ id: '', name: '', latitude: '', longitude: '', radiusMeters: '100', active: true });
  const [showLocation, setShowLocation] = useState(false);
  const activeDevice = q.data?.find((device: any) => device.id === selectedDeviceId);
  const selectedMappings = useListDeviceMappings(selectedDeviceId, { query: { enabled: Boolean(selectedDeviceId), queryKey: getListDeviceMappingsQueryKey(selectedDeviceId) } });
  function submit(e: FormEvent) {
    e.preventDefault();
    const data = { ...form, connectionType: form.connectionType as any, port: form.port ? Number(form.port) : undefined, host: form.host || undefined, adapterKey: form.adapterKey || undefined, deviceIdentifier: form.deviceIdentifier || undefined };
    create.mutate({ data: data as any }, {
      onSuccess: () => { toast.success(t('deviceAdded')); setShow(false); setForm({ name: '', manufacturer: '', model: '', branchId: '', adapterKey: '', connectionType: 'unknown', host: '', port: '', deviceIdentifier: '' }); qc.invalidateQueries({ queryKey: getListDevicesQueryKey() }); },
      onError: () => toast.error(t('deviceAddFailed')),
    });
  }
  function submitMapping(e: FormEvent) {
    e.preventDefault();
    if (!selectedDeviceId) return;
    createMapping.mutate({ deviceId: selectedDeviceId, data: mappingForm }, {
      onSuccess: () => { toast.success(t('employeeMapped')); setMappingForm({ employeeId: '', deviceEmployeeId: '' }); qc.invalidateQueries({ queryKey: getListDeviceMappingsQueryKey(selectedDeviceId) }); qc.invalidateQueries({ queryKey: getListDevicesQueryKey() }); },
      onError: () => toast.error(t('mappingFailed')),
    });
  }
  function openLocation(location?: any) {
    setLocationForm(location ? { id: location.id, name: location.name, latitude: String(location.latitude), longitude: String(location.longitude), radiusMeters: String(location.radiusMeters), active: location.active } : { id: '', name: '', latitude: '', longitude: '', radiusMeters: '100', active: true });
    setShowLocation(true);
  }
  function submitLocation(e: FormEvent) {
    e.preventDefault();
    const data = { name: locationForm.name.trim(), latitude: Number(locationForm.latitude), longitude: Number(locationForm.longitude), radiusMeters: Number(locationForm.radiusMeters), active: locationForm.active };
    const options = { onSuccess: () => { toast.success(t(locationForm.id ? 'locationUpdated' : 'locationCreated')); setShowLocation(false); qc.invalidateQueries({ queryKey: getListAttendanceLocationsQueryKey() }); }, onError: () => toast.error(t('locationSaveFailed')) };
    if (locationForm.id) updateLocation.mutate({ locationId: locationForm.id, data }, options);
    else createLocation.mutate({ data }, options);
  }
  return <div className="animate-in">
    <SectionTitle eyebrow={t('connectedOperations')} title={t('biometricDevices')} detail={t('devicesDetail')} action={<Button onClick={() => setShow(true)}><Plus size={16} />{t('addDevice')}</Button>} />
    <div className="space-y-6">
      <Card>{q.isLoading ? <Skeleton className="m-5 h-48" /> : q.isError ? <ErrorState retry={() => q.refetch()} /> : q.data?.length ? <div className="divide-y divide-border">{q.data.map((d: any) => <div className="p-5" key={d.id}><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="flex items-center gap-4"><div className="grid h-11 w-11 place-items-center rounded-lg bg-secondary text-primary"><Fingerprint size={21} /></div><div><div className="flex items-center gap-2 font-semibold">{deviceNameLabel(d.name, t)}<Status value={d.status} /></div><p className="mt-1 text-sm text-muted-foreground">{manufacturerLabel(d.manufacturer, t)} {modelLabel(d.model, t)} · {branchLabel(d.branch, t)}</p><p className="mt-1 text-xs text-muted-foreground">{d.integrationState === 'adapter_pending' ? t('adapterPendingNote') : deviceNoteLabel(d.note, t) || `${t('lastSync')}: ${d.lastSync ? date(d.lastSync) : t('never')}`}</p></div></div><div className="flex flex-wrap items-center gap-2"><Status value={d.integrationState} /><Button variant="outline" onClick={() => testConnection.mutate({ deviceId: d.id }, { onSuccess: () => { toast.success(t('connectionTested')); qc.invalidateQueries({ queryKey: getListDevicesQueryKey() }); }, onError: () => toast.error(t('connectionTestFailed')) })}>{t('testConnection')}</Button><Button variant="outline" aria-label={`${t('sync')} ${deviceNameLabel(d.name, t)}`} disabled={d.integrationState === 'adapter_pending' || sync.isPending} onClick={() => sync.mutate({ deviceId: d.id }, { onSuccess: () => { toast.success(t('syncRequested')); qc.invalidateQueries({ queryKey: getListDevicesQueryKey() }); }, onError: () => toast.error(t('syncUnavailable')) })}><RefreshCw size={15} />{t('sync')}</Button></div></div><div className="mt-4 grid gap-3 sm:grid-cols-3"><Info label={t('deviceMetadata')} value={`${d.manufacturer} ${d.model}`} /><Info label={t('connection')} value={`${d.connectionType || t('deviceConnectionUnknown')} · ${d.connectionState || t('connectionStateUnknown')}`} /><Info label={t('identifier')} value={d.deviceIdentifier || t('notRecorded')} /><Info label={t('networkAddress')} value={d.host ? `${d.host}${d.port ? `:${d.port}` : ''}` : t('notRecorded')} /><Info label={t('adapter')} value={d.adapterKey || t('notRecorded')} /><Info label={t('lastHealthCheck')} value={d.lastHealthCheck ? date(d.lastHealthCheck) : t('notRecorded')} /></div><div className="mt-4 flex items-center justify-between border-t border-border pt-4"><span className="text-xs text-muted-foreground">{d.mappedEmployeeCount || 0} {t('deviceMappings')}</span><Button variant="quiet" onClick={() => setSelectedDeviceId(selectedDeviceId === d.id ? '' : d.id)}>{t('deviceMappings')}</Button></div></div>)}</div> : <Empty title={t('noDevices')} detail={t('addDeviceNote')} action={<Button onClick={() => setShow(true)}><Plus size={15} />{t('addDevice')}</Button>} />}</Card>
      {selectedDeviceId && activeDevice && <Card><div className="border-b border-border p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg font-semibold">{t('deviceMappings')}</h2><p className="text-sm text-muted-foreground">{t('mappingDetail')}</p></div><Badge>{deviceNameLabel(activeDevice.name, t)}</Badge></div></div><form onSubmit={submitMapping} className="grid gap-3 border-b border-border p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><label className="block text-sm font-semibold">{t('selectEmployee')}<select required value={mappingForm.employeeId} onChange={e => setMappingForm({ ...mappingForm, employeeId: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2 text-sm font-normal"><option value="">{t('selectEmployee')}</option>{employees.data?.map((employee: any) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select></label><Field label={t('deviceEmployeeId')} required value={mappingForm.deviceEmployeeId} onChange={value => setMappingForm({ ...mappingForm, deviceEmployeeId: value })} /><Button type="submit" disabled={createMapping.isPending}>{createMapping.isPending ? t('saving') : t('mapEmployee')}</Button></form>{selectedMappings.isLoading ? <Skeleton className="m-5 h-16" /> : selectedMappings.isError ? <ErrorState retry={() => selectedMappings.refetch()} /> : selectedMappings.data?.length ? <div className="divide-y divide-border">{selectedMappings.data.map((mapping: any) => <div className="flex items-center justify-between gap-3 p-4" key={mapping.id}><div><div className="font-semibold">{mapping.employee.name}</div><div className="text-xs text-muted-foreground">{mapping.deviceEmployeeId}</div></div><div className="flex items-center gap-3"><Badge tone={mapping.active ? 'good' : 'neutral'}>{mapping.active ? t('activeMapping') : t('inactiveLocation')}</Badge><Button variant="quiet" onClick={() => deleteMapping.mutate({ deviceId: selectedDeviceId, mappingId: mapping.id }, { onSuccess: () => { toast.success(t('employeeMapped')); qc.invalidateQueries({ queryKey: getListDeviceMappingsQueryKey(selectedDeviceId) }); qc.invalidateQueries({ queryKey: getListDevicesQueryKey() }); } })}>{t('cancel')}</Button></div></div>)}</div> : <Empty title={t('noDeviceMappings')} detail={t('noDeviceMappingsDetail')} />}</Card>}
      <Card><div className="flex items-start justify-between border-b border-border p-5"><div><h2 className="font-display text-lg font-semibold">{t('attendanceLocations')}</h2><p className="text-sm text-muted-foreground">{t('attendanceLocationsDetail')}</p></div><Button onClick={() => openLocation()}><Plus size={15} />{t('addLocation')}</Button></div>{locations.isLoading ? <Skeleton className="m-5 h-20" /> : locations.isError ? <ErrorState retry={() => locations.refetch()} /> : locations.data?.length ? <div className="divide-y divide-border">{locations.data.map((location: any) => <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center" key={location.id}><div><div className="font-semibold">{location.name}</div><div className="mt-1 text-xs text-muted-foreground">{location.latitude}, {location.longitude} · {location.radiusMeters}m</div></div><div className="flex items-center gap-2"><Badge tone={location.active ? 'good' : 'neutral'}>{location.active ? t('activeLocation') : t('inactiveLocation')}</Badge><Button variant="outline" onClick={() => openLocation(location)}>{t('editLocation')}</Button></div></div>)}</div> : <Empty title={t('noAttendanceLocations')} detail={t('noAttendanceLocationsDetail')} action={<Button onClick={() => openLocation()}><Plus size={15} />{t('addLocation')}</Button>} />}</Card>
    </div>
    {show && <Modal title={t('addBiometricDevice')} onClose={() => setShow(false)}><form onSubmit={submit} className="space-y-4">{[['name', 'deviceName'], ['manufacturer', 'manufacturer'], ['model', 'model'], ['adapterKey', 'adapter']].map(([key, label]) => <label key={key} className="block text-sm font-semibold">{t(label as AppCopyKey)}<input required={key !== 'adapterKey'} value={(form as any)[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal" /></label>)}<div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">{t('connectionType')}<select value={form.connectionType} onChange={e => setForm({ ...form, connectionType: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2 text-sm font-normal"><option value="unknown">{t('deviceConnectionUnknown')}</option><option value="lan">{t('deviceConnectionLan')}</option><option value="http">{t('deviceConnectionHttp')}</option><option value="cloud">{t('deviceConnectionCloud')}</option></select></label><Field label={t('networkAddress')} value={form.host} onChange={value => setForm({ ...form, host: value })} /></div><div className="grid gap-4 sm:grid-cols-2"><Field label={t('connection')} value={form.port} onChange={value => setForm({ ...form, port: value })} /><Field label={t('identifier')} value={form.deviceIdentifier} onChange={value => setForm({ ...form, deviceIdentifier: value })} /></div><label className="block text-sm font-semibold">{t('branch')}<select required value={form.branchId} onChange={e => setForm({ ...form, branchId: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2 text-sm font-normal"><option value="">{t('selectBranch')}</option>{branches.data?.map((b: any) => <option key={b.id} value={b.id}>{branchLabel(b.name, t)}</option>)}</select></label><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setShow(false)}>{t('cancel')}</Button><Button disabled={create.isPending} type="submit">{create.isPending ? t('saving') : t('addConfiguration')}</Button></div></form></Modal>}
    {showLocation && <Modal title={t(locationForm.id ? 'editLocation' : 'addLocation')} onClose={() => setShowLocation(false)}><form onSubmit={submitLocation} className="space-y-4"><Field label={t('locationName')} required value={locationForm.name} onChange={value => setLocationForm({ ...locationForm, name: value })} /><div className="grid gap-4 sm:grid-cols-2"><Field label={t('latitude')} required type="number" value={locationForm.latitude} onChange={value => setLocationForm({ ...locationForm, latitude: value })} /><Field label={t('longitude')} required type="number" value={locationForm.longitude} onChange={value => setLocationForm({ ...locationForm, longitude: value })} /></div><Field label={t('radiusMeters')} required type="number" value={locationForm.radiusMeters} onChange={value => setLocationForm({ ...locationForm, radiusMeters: value })} /><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={locationForm.active} onChange={e => setLocationForm({ ...locationForm, active: e.target.checked })} />{locationForm.active ? t('activeLocation') : t('inactiveLocation')}</label><div className="flex justify-end gap-2"><Button type="button" variant="quiet" onClick={() => setShowLocation(false)}>{t('cancel')}</Button><Button disabled={createLocation.isPending || updateLocation.isPending} type="submit">{createLocation.isPending || updateLocation.isPending ? t('saving') : t('saveLocation')}</Button></div></form></Modal>}
  </div>;
}

function Subscription() {
  const { t } = useI18n();
  const q = useGetSubscription();
  if (q.isLoading) return <Skeleton className="h-64" />;
  if (q.isError) return <ErrorState retry={() => q.refetch()} />;
  const d = q.data!;
  const pct = Math.min(100, d.employeeLimit ? (d.activeEmployees / d.employeeLimit) * 100 : 0);
  return <div className="animate-in">
    <SectionTitle eyebrow={t('planCapacity')} title={t('subscriptionTitle')} detail={t('subscriptionDetail')} />
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <Card className="bg-secondary p-6 text-sidebar-foreground"><div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-[.16em] text-sidebar-foreground/55">{t('currentPlan')}</p><h2 className="mt-3 font-display text-3xl font-semibold">{planLabel(d.planName, t)}</h2></div><Status value={d.status} /></div><div className="mt-10 flex items-end justify-between"><span className="text-sm text-sidebar-foreground/60">{t('activeEmployees')}</span><span className="font-mono text-sm">{d.activeEmployees} / {d.employeeLimit}</span></div><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div><p className="mt-3 text-xs text-sidebar-foreground/55">{Math.max(0, d.employeeLimit - d.activeEmployees)} {t('seatsRemaining')}</p></Card>
       <Card className="p-6"><h2 className="font-display text-lg font-semibold">{t('includedCapabilities')}</h2><div className="mt-4 grid gap-2 sm:grid-cols-2">{d.features.map((x: string) => <div className="flex items-center gap-2 rounded-lg bg-muted/60 p-3 text-sm" key={x}><Check size={15} className="text-primary" />{featureLabel(x)}</div>)}</div><div className="mt-6 rounded-lg border border-accent/25 bg-accent/10 p-4 text-sm text-primary-dark">{t('planChanges')}</div></Card>
    </div>
  </div>;
}

function Platform() {
  const { t } = useI18n();
  const q = useListPlatformCompanies();
  return <div className="animate-in">
    <SectionTitle eyebrow={t('separateAdmin')} title={t('platformTitle')} detail={t('platformDetail')} action={<Badge tone="accent">{t('platformScope')}</Badge>} />
    <Card>{q.isLoading ? <Skeleton className="m-5 h-48" /> : q.isError ? <ErrorState retry={() => q.refetch()} /> : q.data?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground"><tr><th className="px-5 py-3">{t('company')}</th><th className="px-4 py-3">{t('status')}</th><th className="px-4 py-3">{t('plan')}</th><th className="px-4 py-3">{t('seats')}</th><th className="px-5 py-3">{t('lastActivity')}</th></tr></thead><tbody className="divide-y divide-border">{q.data.map((c: any) => <tr key={c.id}><td className="px-5 py-4 font-semibold">{c.name}</td><td className="px-4 py-4"><Status value={c.status} /></td><td className="px-4 py-4">{planLabel(c.planName, t)}</td><td className="px-4 py-4 font-mono text-xs">{c.activeEmployees} / {c.employeeLimit}</td><td className="px-5 py-4 text-muted-foreground">{date(c.lastActivity)}</td></tr>)}</tbody></table></div> : <Empty title={t('noCompanies')} detail={t('noTenants')} />}</Card>
  </div>;
}

function Modal({ title, onClose, children }: { title:string;onClose:()=>void;children:ReactNode }) { const { t } = useI18n(); return <div className="fixed inset-0 z-[60] grid place-items-center bg-secondary/45 p-4"><div role="dialog" aria-modal="true" className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-md)] animate-in"><div className="mb-5 flex items-center justify-between"><h2 className="font-display text-xl font-semibold">{title}</h2><Button variant="quiet" className="p-2" onClick={onClose} aria-label={t('closeDialog')}><X size={18}/></Button></div>{children}</div></div>; }
function Field({ label, value, onChange, type='text', required=false }: {label:string;value:any;onChange:(value:string)=>void;type?:string;required?:boolean}) { return <label className="block text-sm font-semibold">{label}<input required={required} type={type} value={value ?? ''} onChange={e=>onChange(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary"/></label>; }
function Info({ label, value }: {label:string;value:any}) { return <div className="rounded-lg bg-muted/60 p-3"><div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div><div className="mt-1 font-medium">{value || '—'}</div></div>; }

function LocalizedErrorFallback({ resetError }: ErrorFallbackProps) {
  const { t } = useI18n();
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-6" dir="inherit">
      <div className="max-w-lg w-full text-center">
        <h1 className="text-xl font-semibold text-gray-900">{t('errorTitle')}</h1>
        <p className="mt-2 text-sm text-gray-600">{t('errorDetail')}</p>
        <button type="button" onClick={resetError} className="mt-4 rounded bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700">
          {t('tryAgain')}
        </button>
      </div>
    </div>
  );
}

function NotFoundRoute() {
  const { t } = useI18n();
  return <NotFound title={t('notFoundTitle')} detail={t('notFoundDetail')} />;
}

function I18nProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem('var-hr-locale');
    return saved === 'ar' || saved === 'fr' || saved === 'de' ? saved : 'en';
  });
  useEffect(() => {
    localStorage.setItem('var-hr-locale', locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    queryClient.invalidateQueries();
  }, [locale, queryClient]);
  const value = useMemo(() => ({ locale, setLocale, t: (key: AppCopyKey) => dictionaries[locale][key] ?? dictionaries.en[key] ?? key }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
function Router() { return <Shell><Switch><Route path="/" component={Overview}/><Route path="/employees" component={Employees}/><Route path="/attendance" component={Attendance}/><Route path="/requests" component={Requests}/><Route path="/rules" component={Rules}/><Route path="/reports" component={Reports}/><Route path="/payroll" component={Payroll}/><Route path="/devices" component={Devices}/><Route path="/subscription" component={Subscription}/><Route path="/platform" component={Platform}/><Route component={NotFoundRoute}/></Switch></Shell>; }
function App() { return <QueryClientProvider client={queryClient}><I18nProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><ErrorBoundary FallbackComponent={LocalizedErrorFallback}><Router/></ErrorBoundary></WouterRouter></I18nProvider><Toaster position="bottom-right" richColors/></QueryClientProvider>; }
export default App;