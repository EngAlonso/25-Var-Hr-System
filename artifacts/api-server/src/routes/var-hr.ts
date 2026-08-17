import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, desc, eq, gt, gte, ilike, lt, lte, or, sql } from "drizzle-orm";
import {
  ApiError,
  AttendanceReport,
  CalculatePayrollParams,
  CheckInBody,
  CheckInResponse,
  CheckOutBody,
  CheckOutResponse,
  CorrectAttendanceBody,
  CorrectAttendanceParams,
  CorrectAttendanceResponse,
  CreateBranchBody,
  CreateBranchResponse,
  CreateDepartmentBody,
  CreateDepartmentResponse,
  CreateDeviceBody,
  CreateDeviceResponse,
  CreateDeviceMappingBody,
  CreateDeviceMappingParams,
  CreateDeviceMappingResponse,
  CreateAttendanceLocationBody,
  CreateAttendanceLocationResponse,
  CreateEmployeeBody,
  CreateEmployeeResponse,
  CreateLeaveRequestBody,
  CreateLeaveRequestResponse,
  CreatePermissionRequestBody,
  CreatePermissionRequestResponse,
  DashboardSummary,
  DecideLeaveRequestBody,
  DecideLeaveRequestParams,
  DecideLeaveRequestResponse,
  DecidePermissionRequestBody,
  DecidePermissionRequestParams,
  DecidePermissionRequestResponse,
  Department,
  GetAttendanceReportQueryParams,
  GetAttendanceReportResponse,
  GetAttendanceRulesResponse,
  GetAttendanceTodayResponse,
  GetMyPayrollQueryParams,
  GetMyPayrollResponse,
  GetPayrollCalculationParams,
  GetPayrollCalculationResponse,
  GetDashboardSummaryResponse,
  GetEmployeeParams,
  GetEmployeeResponse,
  GetReportQueryParams,
  GetReportResponse,
  EmployeeImportInput as EmployeeImportInputSchema,
  EmployeeImportResult as EmployeeImportResultSchema,
  GetSubscriptionResponse,
  GetWorkspaceResponse,
  IngestBiometricEventBody,
  IngestBiometricEventParams,
  IngestBiometricEventResponse,
  ListAttendanceHistoryQueryParams,
  ListAttendanceHistoryResponse,
  ListAttendanceLocationsResponse,
  ListDeviceMappingsParams,
  ListDeviceMappingsResponse,
  ListBranchesResponse,
  ListDepartmentsResponse,
  ListDevicesResponse,
  ListEmployeesQueryParams,
  ListEmployeesResponse,
  ListLeaveBalancesResponse,
  ListLeaveRequestsResponse,
  ListPayrollPeriodsResponse,
  ListPayrollAdjustmentsQueryParams,
  ListPayrollAdjustmentsResponse,
  CreatePayrollPeriodBody,
  CreatePayrollPeriodResponse,
  CreatePayrollAdjustmentBody,
  CreatePayrollAdjustmentResponse,
  DeletePayrollAdjustmentParams,
  DeletePayrollAdjustmentResponse,
  FinalizePayrollParams,
  FinalizePayrollResponse,
  ListPermissionRequestsResponse,
  ListPlatformCompaniesResponse,
  RequestDecisionInput,
  DeleteDeviceMappingParams,
  DeleteDeviceMappingResponse,
  SyncDeviceParams,
  SyncDeviceResponse,
  TestDeviceConnectionParams,
  TestDeviceConnectionResponse,
  UpdateAttendanceLocationBody,
  UpdateAttendanceLocationParams,
  UpdateAttendanceLocationResponse,
  UpdateAttendanceRulesBody,
  UpdateAttendanceRulesResponse,
  UpdateEmployeeBody,
  UpdateEmployeeParams,
  UpdateEmployeeResponse,
  EmployeeImportInput,
  EmployeeImportResult,
} from "@workspace/api-zod";
import {
  attendanceRulesTable,
  attendanceLocationsTable,
  attendanceTable,
  auditLogsTable,
  biometricEventsTable,
  branchesTable,
  companiesTable,
  departmentsTable,
  deviceEmployeeMappingsTable,
  devicesTable,
  employeesTable,
  leaveBalancesTable,
  leaveRequestsTable,
  payrollCalculationsTable,
  payrollAdjustmentsTable,
  payrollPeriodsTable,
  plansTable,
  permissionRequestsTable,
  subscriptionsTable,
} from "@workspace/db";
import { db } from "@workspace/db";
import {
  canApprove,
  canManageCompany,
  canViewPayroll,
  employeeScopeCondition,
  getTenantContext,
  workspaceCapabilities,
  requestedLocale,
  type TenantContext,
} from "../lib/tenant-context";
import { translateApiMessage } from "../lib/i18n";
import type { SQL } from "drizzle-orm";

const router: IRouter = Router();
const TODAY = "2026-08-16";

function message(
  req: Request,
  key: Parameters<typeof translateApiMessage>[1],
  variables: Record<string, string | number> = {},
): string {
  return translateApiMessage(requestedLocale(req), key, variables);
}

function calendarDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function initials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

function asDate(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function clockMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function localClockMinutes(value: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function localCalendarDate(value: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function haversineMeters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (n: number) => (n * Math.PI) / 180;
  const r = 6_371_000;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)));
}

function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validCoordinates(latitude: unknown, longitude: unknown): boolean {
  return (
    finiteNumber(latitude) &&
    finiteNumber(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function mapDeviceRow(row: { device: typeof devicesTable.$inferSelect; branch: typeof branchesTable.$inferSelect; mappedEmployeeCount?: number }) {
  return {
    id: row.device.id,
    name: row.device.name,
    manufacturer: row.device.manufacturer,
    model: row.device.model,
    branch: row.branch.name,
    adapterKey: row.device.adapterKey,
    connectionType: row.device.connectionType as "unknown" | "lan" | "http" | "cloud",
    host: row.device.host,
    port: row.device.port,
    deviceIdentifier: row.device.deviceIdentifier,
    status: row.device.status as "connected" | "attention" | "offline" | "not_configured",
    lastSync: row.device.lastSync ? row.device.lastSync.toISOString() : null,
    integrationState: row.device.integrationState as "adapter_pending" | "configured" | "syncing" | "unavailable",
    connectionState: row.device.connectionState as
      | "connected"
      | "unreachable"
      | "authentication_failure"
      | "unsupported"
      | "configuration_error"
      | "unknown",
    lastHealthCheck: row.device.lastHealthCheck ? row.device.lastHealthCheck.toISOString() : null,
    mappedEmployeeCount: row.mappedEmployeeCount ?? 0,
    note: row.device.note,
  };
}

async function deviceRows(context: TenantContext) {
  const rows = await db
    .select({ device: devicesTable, branch: branchesTable })
    .from(devicesTable)
    .innerJoin(branchesTable, eq(devicesTable.branchId, branchesTable.id))
    .where(eq(devicesTable.companyId, context.companyId))
    .orderBy(asc(devicesTable.name));
  if (!rows.length) return rows;
  const mappings = await db
    .select({ deviceId: deviceEmployeeMappingsTable.deviceId })
    .from(deviceEmployeeMappingsTable)
    .where(eq(deviceEmployeeMappingsTable.companyId, context.companyId));
  const counts = new Map<string, number>();
  for (const mapping of mappings) {
    counts.set(mapping.deviceId, (counts.get(mapping.deviceId) ?? 0) + 1);
  }
  return rows.map((row) => ({ ...row, mappedEmployeeCount: counts.get(row.device.id) ?? 0 }));
}

type AttendanceLocationInput = {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
};

async function resolveAttendanceLocation(
  context: TenantContext,
  input: AttendanceLocationInput | null,
  gpsPolicy: string,
  locale: Parameters<typeof translateApiMessage>[0],
): Promise<{ status: "not_required" | "verified" | "outside_geofence" | "low_accuracy" | "pending"; explanation: string }> {
  if (!input || gpsPolicy === "disabled") {
    return { status: "not_required", explanation: translateApiMessage(locale, "checkInFromWorkspace") };
  }
  const locations = await db
    .select()
    .from(attendanceLocationsTable)
    .where(and(eq(attendanceLocationsTable.companyId, context.companyId), eq(attendanceLocationsTable.active, true)));
  if (!locations.length) {
    const branch = context.employeeId
      ? (
          await db
            .select({ branch: branchesTable })
            .from(employeesTable)
            .innerJoin(branchesTable, eq(employeesTable.branchId, branchesTable.id))
            .where(and(eq(employeesTable.id, context.employeeId), eq(employeesTable.companyId, context.companyId)))
            .limit(1)
        )[0]?.branch
      : undefined;
    if (branch?.gpsEnabled && finiteNumber(branch.latitude) && finiteNumber(branch.longitude) && finiteNumber(branch.radiusMeters)) {
      const distance = haversineMeters(input.latitude, input.longitude, branch.latitude, branch.longitude);
      if (input.accuracyMeters != null && input.accuracyMeters > branch.radiusMeters) {
        return { status: "low_accuracy", explanation: translateApiMessage(locale, "gpsLowAccuracy") };
      }
      return distance <= branch.radiusMeters
        ? { status: "verified", explanation: translateApiMessage(locale, "checkInLocationVerified") }
        : { status: "outside_geofence", explanation: translateApiMessage(locale, "gpsOutsideGeofence") };
    }
    return { status: "pending", explanation: translateApiMessage(locale, "checkInLocationPending") };
  }
  const radius = Math.min(...locations.map((location) => location.radiusMeters));
  if (input.accuracyMeters != null && input.accuracyMeters > radius) {
    return { status: "low_accuracy", explanation: translateApiMessage(locale, "gpsLowAccuracy") };
  }
  const inside = locations.some((location) =>
    haversineMeters(input.latitude, input.longitude, location.latitude, location.longitude) <= location.radiusMeters,
  );
  return inside
    ? { status: "verified", explanation: translateApiMessage(locale, "checkInLocationVerified") }
    : { status: "outside_geofence", explanation: translateApiMessage(locale, "gpsOutsideGeofence") };
}

const defaultAttendanceRules = {
  workStart: "09:00",
  workEnd: "17:00",
  scheduleName: "Standard schedule",
  requiredHours: 8,
  graceMinutes: 10,
  earlyCheckoutGraceMinutes: 0,
  overtimeAfterMinutes: 30,
  overtimeEligible: true,
  overtimeMethod: "multiplier" as const,
  overtimeMultiplier: 1.25,
  hourlyRateDivisor: 160,
  lateDeductionMethod: "hourly_rate" as const,
  lateDeductionFactor: 0.5,
  earlyCheckoutDeductionFactor: 0.5,
  absenceDeductionMethod: "daily_rate" as const,
  absenceDeductionFactor: 1,
  workingDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
  holidayDates: [] as string[],
  gpsPolicy: "optional" as const,
  locationRadiusMeters: 180,
  version: 1,
  effectiveFrom: TODAY,
};

async function attendanceRulesFor(companyId: string) {
  const [rules] = await db
    .select()
    .from(attendanceRulesTable)
    .where(eq(attendanceRulesTable.companyId, companyId))
    .limit(1);
  return rules ?? defaultAttendanceRules;
}

function payrollPeriodResponse(period: typeof payrollPeriodsTable.$inferSelect) {
  return {
    id: period.id,
    label: period.label,
    from: period.from,
    to: period.to,
     status: period.status as "draft" | "calculated" | "finalized" | "approved" | "locked",
    employeeCount: period.employeeCount,
    totalNet: period.totalNet,
    finalizedAt: period.finalizedAt ? period.finalizedAt.toISOString() : null,
    finalizedBy: period.finalizedBy,
  };
}

function dateStrings(from: string, to: string): string[] {
  const result: string[] = [];
  const current = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (current <= end) {
    result.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return result;
}

function weekdayFor(dateValue: string): string {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
    new Date(`${dateValue}T00:00:00Z`).getUTCDay()
  ];
}

function moneyValue(value: number): number {
  return Number(value.toFixed(2));
}

type PayrollLineItem = {
  label: string;
  amount: number;
  type: "basic" | "addition" | "overtime" | "attendance_deduction" | "early_checkout_deduction" | "absence_deduction" | "deduction";
  explanation: string;
};

async function employeeRows(context: TenantContext) {
  return db
    .select({
      employee: employeesTable,
      department: departmentsTable,
      branch: branchesTable,
    })
    .from(employeesTable)
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .innerJoin(branchesTable, eq(employeesTable.branchId, branchesTable.id))
    .where(
      and(
        eq(employeesTable.companyId, context.companyId),
        employeeScopeCondition(context),
      ),
    )
    .orderBy(asc(employeesTable.firstName));
}

function employeeResponse(row: Awaited<ReturnType<typeof employeeRows>>[number]) {
  return {
    id: row.employee.id,
    employeeNumber: row.employee.employeeNumber,
    firstName: row.employee.firstName,
    lastName: row.employee.lastName,
    email: row.employee.email,
    phone: row.employee.phone,
    department: {
      id: row.department.id,
      name: row.department.name,
      employeeCount: 0,
    },
    branch: {
      id: row.branch.id,
      name: row.branch.name,
      city: row.branch.city,
      employeeCount: 0,
      gpsEnabled: row.branch.gpsEnabled,
    },
    status: row.employee.status as "active" | "inactive",
    role: row.employee.role as "employee" | "manager",
    joinedOn: calendarDate(row.employee.joinedOn)!,
    salary: row.employee.salary,
    avatarInitials: initials(row.employee.firstName, row.employee.lastName),
  };
}

function employeeReference(
  employee: typeof employeesTable.$inferSelect,
  departmentName: string,
) {
  return {
    id: employee.id,
    name: `${employee.firstName} ${employee.lastName}`,
    initials: initials(employee.firstName, employee.lastName),
    department: departmentName,
  };
}

async function recordAudit(
  companyId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  after: unknown,
  before: unknown = null,
) {
  await db.insert(auditLogsTable).values({
    companyId,
    actorType: "workspace_demo",
    actorId: "demo-actor",
    action,
    entityType,
    entityId,
    before,
    after,
  });
}

async function getAttendanceRows(
  context: TenantContext,
  from?: string,
  to?: string,
  employeeId?: string,
  departmentId?: string,
) {
  return db
    .select({
      attendance: attendanceTable,
      employee: employeesTable,
      department: departmentsTable,
    })
    .from(attendanceTable)
    .innerJoin(employeesTable, eq(attendanceTable.employeeId, employeesTable.id))
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .where(
      and(
        eq(attendanceTable.companyId, context.companyId),
        employeeScopeCondition(context),
        from ? gte(attendanceTable.date, from) : undefined,
        to ? lte(attendanceTable.date, to) : undefined,
        employeeId ? eq(employeesTable.id, employeeId) : undefined,
        departmentId ? eq(employeesTable.departmentId, departmentId) : undefined,
      ),
    )
    .orderBy(desc(attendanceTable.date), asc(employeesTable.firstName));
}

function attendanceResponse(
  row: Awaited<ReturnType<typeof getAttendanceRows>>[number],
) {
  return {
    id: row.attendance.id,
    employee: employeeReference(row.employee, row.department.name),
    date: row.attendance.date,
    status: row.attendance.status as
      | "present"
      | "late"
      | "absent"
      | "on_leave"
      | "incomplete"
      | "holiday",
    scheduledStart: row.attendance.scheduledStart,
    checkIn: asDate(row.attendance.checkIn),
    checkOut: asDate(row.attendance.checkOut),
    workedHours: row.attendance.workedHours,
    overtimeHours: row.attendance.overtimeHours,
    lateMinutes: row.attendance.lateMinutes,
    locationStatus: row.attendance.locationStatus as
      | "not_required"
      | "verified"
      | "outside_geofence"
      | "low_accuracy"
      | "pending",
    source: row.attendance.source as "web" | "mobile" | "biometric" | "manual",
    explanation: row.attendance.explanation,
  };
}

function requestEmployeeReference(
  employee: typeof employeesTable.$inferSelect,
  departmentName: string,
) {
  return employeeReference(employee, departmentName);
}

async function leaveRows(context: TenantContext) {
  return db
    .select({
      request: leaveRequestsTable,
      employee: employeesTable,
      department: departmentsTable,
    })
    .from(leaveRequestsTable)
    .innerJoin(employeesTable, eq(leaveRequestsTable.employeeId, employeesTable.id))
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .where(
      and(
        eq(leaveRequestsTable.companyId, context.companyId),
        employeeScopeCondition(context),
      ),
    )
    .orderBy(desc(leaveRequestsTable.submittedAt));
}

async function permissionRows(context: TenantContext) {
  return db
    .select({
      request: permissionRequestsTable,
      employee: employeesTable,
      department: departmentsTable,
    })
    .from(permissionRequestsTable)
    .innerJoin(employeesTable, eq(permissionRequestsTable.employeeId, employeesTable.id))
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .where(
      and(
        eq(permissionRequestsTable.companyId, context.companyId),
        employeeScopeCondition(context),
      ),
    )
    .orderBy(desc(permissionRequestsTable.submittedAt));
}

type ReportFilters = {
  type: string;
  from?: string;
  to?: string;
  employeeId?: string;
  departmentId?: string;
  status?: string;
  periodId?: string;
  leaveType?: string;
  permissionType?: string;
};

function reportEmployeeMatches(
  employee: typeof employeesTable.$inferSelect,
  filters: ReportFilters,
): boolean {
  return (
    (!filters.employeeId || employee.id === filters.employeeId) &&
    (!filters.departmentId || employee.departmentId === filters.departmentId) &&
    (!filters.status ||
      filters.status === "all" ||
      employee.status === filters.status)
  );
}

function requestOverlapsRange(
  from: string,
  to: string,
  rangeFrom: string,
  rangeTo: string,
): boolean {
  return from <= rangeTo && to >= rangeFrom;
}

async function validateReportReferences(
  context: TenantContext,
  filters: ReportFilters,
): Promise<{ status: number; key: Parameters<typeof translateApiMessage>[1] } | null> {
  if (filters.periodId && filters.type !== "payroll") {
    return { status: 400, key: "reportInvalid" };
  }
  if (filters.employeeId) {
    const [employee] = await db
      .select({ companyId: employeesTable.companyId })
      .from(employeesTable)
      .where(eq(employeesTable.id, filters.employeeId))
      .limit(1);
    if (!employee || employee.companyId !== context.companyId) {
      return { status: 403, key: "reportAccess" };
    }
    const [scopedEmployee] = await db
      .select({ id: employeesTable.id })
      .from(employeesTable)
      .where(
        and(
          eq(employeesTable.id, filters.employeeId),
          eq(employeesTable.companyId, context.companyId),
          employeeScopeCondition(context),
        ),
      )
      .limit(1);
    if (!scopedEmployee) {
      return { status: 403, key: "reportAccess" };
    }
  }
  if (filters.departmentId) {
    const [department] = await db
      .select({ companyId: departmentsTable.companyId })
      .from(departmentsTable)
      .where(eq(departmentsTable.id, filters.departmentId))
      .limit(1);
    if (!department || department.companyId !== context.companyId) {
      return { status: 403, key: "reportAccess" };
    }
    if (
      (context.role === "manager" || context.role === "employee") &&
      context.departmentId !== filters.departmentId
    ) {
      return { status: 403, key: "reportAccess" };
    }
  }
  if (filters.periodId) {
    const [period] = await db
      .select({ companyId: payrollPeriodsTable.companyId })
      .from(payrollPeriodsTable)
      .where(eq(payrollPeriodsTable.id, filters.periodId))
      .limit(1);
    if (!period || period.companyId !== context.companyId) {
      return { status: period ? 403 : 404, key: period ? "reportAccess" : "reportNotFound" };
    }
  }
  return null;
}

router.get("/workspace", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const locale = requestedLocale(req);
  const response = {
    company: {
      id: context.company.id,
      name: context.company.name,
      slug: context.company.slug,
      timezone: context.company.timezone,
      currency: context.company.currency,
    },
    role: context.role,
    employeeId: context.employeeId,
    locale,
    direction: locale === "ar" ? "rtl" : "ltr",
    capabilities: workspaceCapabilities(context.role),
  };
  res.json(GetWorkspaceResponse.parse(response));
});

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const locale = requestedLocale(req);
  const employees = (await employeeRows(context)).map(employeeResponse);
  const attendance = await getAttendanceRows(context, TODAY, TODAY);
  const leaves = await leaveRows(context);
  const permissions = await permissionRows(context);
  const [payroll] = canViewPayroll(context.role)
    ? await db
        .select()
        .from(payrollPeriodsTable)
        .where(eq(payrollPeriodsTable.companyId, context.companyId))
        .orderBy(desc(payrollPeriodsTable.to))
        .limit(1)
    : [];
  const devices = canManageCompany(context.role)
    ? await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.companyId, context.companyId))
    : [];

  const response = {
    date: TODAY,
    workforce: {
      activeEmployees: employees.filter((item) => item.status === "active").length,
      activeManagers: employees.filter(
        (item) => item.status === "active" && item.role === "manager",
      ).length,
      departments: new Set(employees.map((item) => item.department.id)).size,
      branches: new Set(employees.map((item) => item.branch.id)).size,
    },
    attendance: {
      present: attendance.filter((row) => row.attendance.status === "present").length,
      late: attendance.filter((row) => row.attendance.status === "late").length,
      absent: attendance.filter((row) => row.attendance.status === "absent").length,
      onLeave: attendance.filter((row) => row.attendance.status === "on_leave").length,
      overtimeHours: attendance.reduce(
        (total, row) => total + row.attendance.overtimeHours,
        0,
      ),
    },
    requests: {
      pendingLeave: leaves.filter((row) => row.request.status === "pending").length,
      pendingPermissions: permissions.filter(
        (row) => row.request.status === "pending",
      ).length,
    },
    payroll: {
      periodLabel: payroll?.label ?? (context.role === "employee"
        ? translateApiMessage(locale, "personalPayroll")
        : translateApiMessage(locale, "noPeriodConfigured")),
      status: (payroll?.status ?? "draft") as "draft" | "calculated" | "approved" | "locked",
      totalNet: payroll?.totalNet ?? 0,
    },
    devices: {
      total: devices.length,
      connected: devices.filter((device) => device.status === "connected").length,
      attention: devices.filter((device) => device.status !== "connected").length,
    },
    alerts: context.role === "employee" ? [] : [
      {
        id: "device-adapter",
        severity: "info" as const,
        title: translateApiMessage(locale, "biometricConnectorPending"),
        detail: translateApiMessage(locale, "deviceSyncUnavailableDetail"),
      },
      ...(employees.filter((item) => item.status === "active").length >= 45
        ? [
            {
              id: "employee-limit",
              severity: "warning" as const,
              title: translateApiMessage(locale, "employeeLimitTitle"),
              detail: translateApiMessage(locale, "employeeLimitDetail"),
            },
          ]
        : []),
    ],
  };
  res.json(GetDashboardSummaryResponse.parse(response));
});

router.get("/departments", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const departments = await db
    .select()
    .from(departmentsTable)
    .where(
      and(
        eq(departmentsTable.companyId, context.companyId),
        context.role === "employee" || context.role === "manager"
          ? context.departmentId
            ? eq(departmentsTable.id, context.departmentId)
            : sql`false`
          : undefined,
      ),
    )
    .orderBy(asc(departmentsTable.name));
  const employees = await db
    .select({ departmentId: employeesTable.departmentId })
    .from(employeesTable)
    .where(
      and(
        eq(employeesTable.companyId, context.companyId),
        employeeScopeCondition(context),
      ),
    );
  const response = departments.map((department) => ({
    id: department.id,
    name: department.name,
    employeeCount: employees.filter((employee) => employee.departmentId === department.id).length,
  }));
  res.json(ListDepartmentsResponse.parse(response));
});

router.post("/departments", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "noPermissionCreateDepartments") });
    return;
  }
  const parsed = CreateDepartmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [department] = await db
    .insert(departmentsTable)
    .values({ companyId: context.companyId, name: parsed.data.name })
    .returning();
  await recordAudit(context.companyId, "created", "department", department.id, department);
  res.status(201).json(CreateDepartmentResponse.parse({ id: department.id, name: department.name, employeeCount: 0 }));
});

router.get("/branches", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const branches = await db
    .select()
    .from(branchesTable)
    .where(
      and(
        eq(branchesTable.companyId, context.companyId),
        context.role === "employee" || context.role === "manager"
          ? context.branchId
            ? eq(branchesTable.id, context.branchId)
            : sql`false`
          : undefined,
      ),
    )
    .orderBy(asc(branchesTable.name));
  const employees = await db
    .select({ branchId: employeesTable.branchId })
    .from(employeesTable)
    .where(
      and(
        eq(employeesTable.companyId, context.companyId),
        employeeScopeCondition(context),
      ),
    );
  res.json(
    ListBranchesResponse.parse(
      branches.map((branch) => ({
        id: branch.id,
        name: branch.name,
        city: branch.city,
        employeeCount: employees.filter((employee) => employee.branchId === branch.id).length,
        gpsEnabled: branch.gpsEnabled,
      })),
    ),
  );
});

router.post("/branches", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "noPermissionCreateBranches") });
    return;
  }
  const parsed = CreateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [branch] = await db
    .insert(branchesTable)
    .values({
      companyId: context.companyId,
      name: parsed.data.name,
      city: parsed.data.city,
      gpsEnabled: parsed.data.gpsEnabled,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      radiusMeters: parsed.data.radiusMeters,
    })
    .returning();
  await recordAudit(context.companyId, "created", "branch", branch.id, branch);
  res.status(201).json(
    CreateBranchResponse.parse({
      id: branch.id,
      name: branch.name,
      city: branch.city,
      employeeCount: 0,
      gpsEnabled: branch.gpsEnabled,
    }),
  );
});

router.get("/employees", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const query = ListEmployeesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const rows = await employeeRows(context);
  const filtered = rows.filter((row) => {
    const status = query.data.status ?? "all";
    const matchesStatus = status === "all" || row.employee.status === status;
    const matchesDepartment =
      !query.data.departmentId || row.employee.departmentId === query.data.departmentId;
    const haystack = `${row.employee.firstName} ${row.employee.lastName} ${row.employee.email} ${row.employee.employeeNumber}`.toLowerCase();
    const matchesSearch =
      !query.data.search || haystack.includes(query.data.search.toLowerCase());
    return matchesStatus && matchesDepartment && matchesSearch;
  });
  const response = filtered.map((row) => employeeResponse(row));
  res.json(ListEmployeesResponse.parse(response));
});

router.post("/employees", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "noPermissionManageEmployees") });
    return;
  }
  const parsed = CreateEmployeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [plan] = await db
    .select({ limit: plansTable.employeeLimit })
    .from(subscriptionsTable)
    .innerJoin(plansTable, eq(subscriptionsTable.planId, plansTable.id))
    .where(eq(subscriptionsTable.companyId, context.companyId))
    .limit(1);
  const activeCount = await db
    .select({ id: employeesTable.id })
    .from(employeesTable)
    .where(and(eq(employeesTable.companyId, context.companyId), eq(employeesTable.status, "active")));
  if (plan && activeCount.length >= plan.limit) {
    res.status(409).json({
      error: message(req, "activeEmployeeLimit", { limit: plan.limit }),
      code: "ACTIVE_EMPLOYEE_LIMIT",
    });
    return;
  }
  const [employee] = await db
    .insert(employeesTable)
    .values({
      companyId: context.companyId,
      employeeNumber: `NS-${String(1100 + activeCount.length).padStart(4, "0")}`,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      departmentId: parsed.data.departmentId,
      branchId: parsed.data.branchId,
      status: "active",
      role: parsed.data.role ?? "employee",
      joinedOn: calendarDate(parsed.data.joinedOn)!,
      salary: parsed.data.salary,
    })
    .returning();
  const [row] = await employeeRows(context).then((rows) =>
    rows.filter((item) => item.employee.id === employee.id),
  );
  await recordAudit(context.companyId, "created", "employee", employee.id, employee);
  res.status(201).json(CreateEmployeeResponse.parse(employeeResponse(row)));
});

router.get("/employees/:employeeId", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const params = GetEmployeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (context.role === "employee" && params.data.employeeId !== context.employeeId) {
    res.status(403).json({ error: message(req, "employeeOwnProfile") });
    return;
  }
  const [row] = (await employeeRows(context)).filter(
    (item) => item.employee.id === params.data.employeeId,
  );
  if (!row) {
    res.status(404).json({ error: message(req, "employeeNotFound") });
    return;
  }
  res.json(GetEmployeeResponse.parse(employeeResponse(row)));
});

router.patch("/employees/:employeeId", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "noPermissionManageEmployees") });
    return;
  }
  const params = UpdateEmployeeParams.safeParse(req.params);
  const parsed = UpdateEmployeeBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [employee] = await db
    .update(employeesTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(employeesTable.id, params.data.employeeId), eq(employeesTable.companyId, context.companyId)))
    .returning();
  if (!employee) {
    res.status(404).json({ error: message(req, "employeeNotFound") });
    return;
  }
  const [row] = (await employeeRows(context)).filter(
    (item) => item.employee.id === employee.id,
  );
  await recordAudit(context.companyId, "updated", "employee", employee.id, parsed.data);
  res.json(UpdateEmployeeResponse.parse(employeeResponse(row)));
});

router.get("/attendance/today", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const rows = await getAttendanceRows(context, TODAY, TODAY);
  const summary = {
    present: rows.filter((row) => row.attendance.status === "present").length,
    late: rows.filter((row) => row.attendance.status === "late").length,
    absent: rows.filter((row) => row.attendance.status === "absent").length,
    onLeave: rows.filter((row) => row.attendance.status === "on_leave").length,
    overtimeHours: rows.reduce((total, row) => total + row.attendance.overtimeHours, 0),
  };
  res.json(GetAttendanceTodayResponse.parse({ date: TODAY, records: rows.map(attendanceResponse), summary }));
});

router.get("/attendance/history", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const query = ListAttendanceHistoryQueryParams.safeParse({
    ...req.query,
    from: req.query.from ? String(req.query.from) : undefined,
    to: req.query.to ? String(req.query.to) : undefined,
  });
  if (!query.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (query.data.from && query.data.to && query.data.from > query.data.to) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const rows = (await getAttendanceRows(
    context,
    calendarDate(query.data.from),
    calendarDate(query.data.to),
  )).filter((row) => {
    const requestedEmployeeId = context.role === "employee"
      ? context.employeeId
      : query.data.employeeId;
    return !requestedEmployeeId || row.employee.id === requestedEmployeeId;
  });
  res.json(
    ListAttendanceHistoryResponse.parse(
      rows
        .filter((row) => !query.data.employeeId || row.employee.id === query.data.employeeId)
        .map(attendanceResponse),
    ),
  );
});

async function recordCurrentAttendance(req: Request, res: Response, direction: "in" | "out"): Promise<void> {
  const context = await getTenantContext(req);
  const locale = requestedLocale(req);
  if (!context.employeeId) {
    res.status(400).json({ error: message(req, "noActiveEmployee") });
    return;
  }
  const bodySchema = direction === "in" ? CheckInBody : CheckOutBody;
  const parsed = bodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const hasLatitude = parsed.data.latitude != null;
  const hasLongitude = parsed.data.longitude != null;
  if (hasLatitude !== hasLongitude || (hasLatitude && !validCoordinates(parsed.data.latitude, parsed.data.longitude))) {
    res.status(400).json({ error: message(req, "gpsValidationRequired") });
    return;
  }
  if (parsed.data.accuracyMeters != null && (!finiteNumber(parsed.data.accuracyMeters) || parsed.data.accuracyMeters < 0)) {
    res.status(400).json({ error: message(req, "gpsAccuracyInvalid") });
    return;
  }
  const now = new Date();
  const eventAt = parsed.data.capturedAt ? new Date(parsed.data.capturedAt) : now;
  if (Number.isNaN(eventAt.getTime()) || (parsed.data.capturedAt && localCalendarDate(eventAt, context.company.timezone) !== TODAY)) {
    res.status(400).json({ error: message(req, "gpsTimestampInvalid") });
    return;
  }
  const [existing] = await db
    .select()
    .from(attendanceTable)
    .where(and(eq(attendanceTable.companyId, context.companyId), eq(attendanceTable.employeeId, context.employeeId), eq(attendanceTable.date, TODAY)))
    .limit(1);
  const rules = await attendanceRulesFor(context.companyId);
  const nowMinutes = localClockMinutes(eventAt, context.company.timezone);
  const workStartMinutes = clockMinutes(rules.workStart);
  const workEndMinutes = clockMinutes(rules.workEnd);
  const location: AttendanceLocationInput | null =
    hasLatitude && hasLongitude
      ? { latitude: parsed.data.latitude!, longitude: parsed.data.longitude!, accuracyMeters: parsed.data.accuracyMeters }
      : null;
  if (rules.gpsPolicy === "required" && !location) {
    res.status(400).json({ error: message(req, "gpsValidationRequired") });
    return;
  }
  if (direction === "in") {
    if (existing) {
      res.status(409).json({ error: message(req, existing.checkIn ? "checkInAlready" : "attendanceRecordExists") });
      return;
    }
    const rawLateMinutes = Math.max(0, nowMinutes - workStartMinutes);
    const lateMinutes = Math.max(0, rawLateMinutes - rules.graceMinutes);
    const locationValidation = await resolveAttendanceLocation(context, location, rules.gpsPolicy, locale);
    const [created] = await db
      .insert(attendanceTable)
      .values({
        companyId: context.companyId,
        employeeId: context.employeeId,
        date: TODAY,
         status: rawLateMinutes > rules.graceMinutes ? "late" : "present",
        scheduledStart: rules.workStart,
         scheduledEnd: rules.workEnd,
         requiredHours: rules.requiredHours,
        checkIn: eventAt,
        workedHours: 0,
        overtimeHours: 0,
         lateMinutes,
        source: parsed.data.source,
        locationStatus: locationValidation.status,
        location: location ? { ...location, capturedAt: eventAt.toISOString() } : null,
        explanation: locationValidation.explanation,
      })
      .returning();
    await recordAudit(context.companyId, "checked_in", "attendance", created.id, created);
    const rows = await getAttendanceRows(context, TODAY, TODAY);
    res.status(201).json(CheckInResponse.parse(attendanceResponse(rows.find((row) => row.attendance.id === created.id)!)));
    return;
  }

  if (!existing) {
    res.status(400).json({ error: message(req, "checkInRequired") });
    return;
  }
  if (existing.checkOut) {
    res.status(409).json({ error: message(req, "checkOutAlready") });
    return;
  }
  const checkIn = existing.checkIn ?? now;
  const workedMinutes = Math.max(0, Math.round((eventAt.getTime() - checkIn.getTime()) / 60_000));
  const scheduledMinutes = Math.max(0, workEndMinutes - workStartMinutes);
   const overtimeMinutes = rules.overtimeEligible
     ? Math.max(0, workedMinutes - scheduledMinutes - rules.overtimeAfterMinutes)
     : 0;
  const workedHours = workedMinutes / 60;
  const overtimeHours = overtimeMinutes / 60;
   const earlyCheckoutMinutes = Math.max(
     0,
     workEndMinutes - nowMinutes - rules.earlyCheckoutGraceMinutes,
   );
   const missingMinutes = Math.max(0, Math.round(rules.requiredHours * 60) - workedMinutes);
   const earlyDeparture = earlyCheckoutMinutes > 0;
  const locationValidation = location
    ? await resolveAttendanceLocation(context, location, rules.gpsPolicy, locale)
    : {
        status: existing.locationStatus as "not_required" | "verified" | "outside_geofence" | "low_accuracy" | "pending",
        explanation: existing.explanation,
      };
  const [updated] = await db
    .update(attendanceTable)
    .set({
      checkOut: eventAt,
      workedHours: Number(workedHours.toFixed(2)),
      overtimeHours: Number(overtimeHours.toFixed(2)),
       earlyCheckoutMinutes,
       missingMinutes,
       status: earlyDeparture || missingMinutes > 0 ? "incomplete" : existing.status,
      source: parsed.data.source,
      locationStatus: locationValidation.status,
      location: location ? { ...location, capturedAt: eventAt.toISOString() } : existing.location,
      explanation: `${earlyDeparture ? message(req, "earlyDeparture") : ""}${location ? `${locationValidation.explanation} ` : ""}${message(req, "workedHours", { worked: workedHours.toFixed(2), overtime: overtimeHours.toFixed(2) })}`,
      updatedAt: now,
    })
    .where(eq(attendanceTable.id, existing.id))
    .returning();
  await recordAudit(context.companyId, "checked_out", "attendance", updated.id, updated);
  const rows = await getAttendanceRows(context, TODAY, TODAY);
  res.status(201).json(CheckOutResponse.parse(attendanceResponse(rows.find((row) => row.attendance.id === updated.id)!)));
}

router.post("/attendance/check-in", async (req, res): Promise<void> => {
  await recordCurrentAttendance(req, res, "in");
});

router.post("/attendance/check-out", async (req, res): Promise<void> => {
  await recordCurrentAttendance(req, res, "out");
});

router.patch("/attendance/:attendanceId/correction", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!workspaceCapabilities(context.role).includes("attendance.correct")) {
    res.status(403).json({ error: message(req, "attendanceCorrectionAccess") });
    return;
  }
  const params = CorrectAttendanceParams.safeParse(req.params);
  const parsed = CorrectAttendanceBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: message(req, "attendanceCorrectionInvalid") });
    return;
  }
  const scopedRecord = (await getAttendanceRows(context)).find(
    (row) => row.attendance.id === params.data.attendanceId,
  );
  if (!scopedRecord) {
    res.status(404).json({ error: message(req, "attendanceNotFound") });
    return;
  }
  const checkIn = parsed.data.checkIn === undefined
    ? scopedRecord.attendance.checkIn
    : parsed.data.checkIn
      ? new Date(parsed.data.checkIn)
      : null;
  const checkOut = parsed.data.checkOut === undefined
    ? scopedRecord.attendance.checkOut
    : parsed.data.checkOut
      ? new Date(parsed.data.checkOut)
      : null;
  if ((checkIn && Number.isNaN(checkIn.getTime())) || (checkOut && Number.isNaN(checkOut.getTime()))) {
    res.status(400).json({ error: message(req, "attendanceCorrectionInvalid") });
    return;
  }
  if (checkIn && checkOut && checkIn > checkOut) {
    res.status(400).json({ error: message(req, "attendanceCorrectionInvalid") });
    return;
  }
  const rules = await attendanceRulesFor(context.companyId);
  const workStartMinutes = clockMinutes(scopedRecord.attendance.scheduledStart);
  const workEndMinutes = clockMinutes(rules.workEnd);
  const workedMinutes = checkIn && checkOut
    ? Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) / 60_000))
    : 0;
  const scheduledMinutes = Math.max(0, workEndMinutes - workStartMinutes);
   const overtimeMinutes = rules.overtimeEligible
     ? Math.max(0, workedMinutes - scheduledMinutes - rules.overtimeAfterMinutes)
     : 0;
  const workedHours = Number((workedMinutes / 60).toFixed(2));
  const overtimeHours = Number((overtimeMinutes / 60).toFixed(2));
   const lateMinutes = checkIn
     ? Math.max(0, localClockMinutes(checkIn, context.company.timezone) - workStartMinutes - rules.graceMinutes)
    : 0;
   const earlyCheckoutMinutes = checkOut
     ? Math.max(0, workEndMinutes - localClockMinutes(checkOut, context.company.timezone) - rules.earlyCheckoutGraceMinutes)
     : 0;
   const missingMinutes = Math.max(0, Math.round(rules.requiredHours * 60) - workedMinutes);
  const [updated] = await db
    .update(attendanceTable)
    .set({
      checkIn,
      checkOut,
       scheduledEnd: rules.workEnd,
       requiredHours: rules.requiredHours,
      status: parsed.data.status ?? scopedRecord.attendance.status,
      workedHours,
      overtimeHours,
      lateMinutes,
       earlyCheckoutMinutes,
       missingMinutes,
      source: "manual",
      explanation: parsed.data.reason,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(attendanceTable.id, params.data.attendanceId),
        eq(attendanceTable.companyId, context.companyId),
      ),
    )
    .returning();
  if (!updated) {
    res.status(404).json({ error: message(req, "attendanceNotFound") });
    return;
  }
  await recordAudit(
    context.companyId,
    "corrected",
    "attendance",
    updated.id,
    updated,
    scopedRecord.attendance,
  );
  const rows = await getAttendanceRows(context);
  res.json(CorrectAttendanceResponse.parse(attendanceResponse(rows.find((row) => row.attendance.id === updated.id)!)));
});

router.get("/leave/balances", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const balances = await db
    .select({
      balance: leaveBalancesTable,
      employee: employeesTable,
      department: departmentsTable,
    })
    .from(leaveBalancesTable)
    .innerJoin(employeesTable, eq(leaveBalancesTable.employeeId, employeesTable.id))
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .where(
      and(
        eq(leaveBalancesTable.companyId, context.companyId),
        employeeScopeCondition(context),
      ),
    );
  res.json(ListLeaveBalancesResponse.parse(balances.map(({ balance, employee, department }) => ({
    id: balance.id,
    employee: employeeReference(employee, department.name),
    type: balance.type,
    allocated: balance.allocated,
    used: balance.used,
    pending: balance.pending,
    remaining: Math.max(0, balance.allocated - balance.used - balance.pending),
  }))));
});

router.get("/leave/requests", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const rows = await leaveRows(context);
  res.json(ListLeaveRequestsResponse.parse(rows.map((row) => ({
    id: row.request.id,
    employee: requestEmployeeReference(row.employee, row.department.name),
    type: row.request.type,
    from: row.request.from,
    to: row.request.to,
    days: row.request.days,
    reason: row.request.reason,
    status: row.request.status as "pending" | "approved" | "rejected" | "cancelled",
    submittedAt: row.request.submittedAt.toISOString(),
    decidedBy: row.request.decidedBy,
    decisionReason: row.request.decisionReason,
  }))));
});

router.post("/leave/requests", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!context.employeeId) {
    res.status(400).json({ error: message(req, "noActiveEmployee") });
    return;
  }
  const parsed = CreateLeaveRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const from = new Date(`${calendarDate(parsed.data.from)}T00:00:00Z`);
  const to = new Date(`${calendarDate(parsed.data.to)}T00:00:00Z`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    res.status(400).json({ error: message(req, "leaveDatesInvalid") });
    return;
  }
  const days = Math.max(1, Math.floor((to.getTime() - from.getTime()) / 86_400_000) + 1);
  const [balance] = await db
    .select()
    .from(leaveBalancesTable)
    .where(
      and(
        eq(leaveBalancesTable.companyId, context.companyId),
        eq(leaveBalancesTable.employeeId, context.employeeId),
        eq(leaveBalancesTable.type, parsed.data.type),
      ),
    )
    .limit(1);
  if (!balance) {
    res.status(409).json({ error: message(req, "leaveBalanceMissing", { type: parsed.data.type }) });
    return;
  }
  if (balance.allocated - balance.used - balance.pending < days) {
    res.status(409).json({ error: message(req, "leaveExceedsBalance", { type: parsed.data.type }) });
    return;
  }
  const [overlap] = await db
    .select({ id: leaveRequestsTable.id })
    .from(leaveRequestsTable)
    .where(
      and(
        eq(leaveRequestsTable.companyId, context.companyId),
        eq(leaveRequestsTable.employeeId, context.employeeId),
        eq(leaveRequestsTable.type, parsed.data.type),
        or(
          and(lte(leaveRequestsTable.from, calendarDate(parsed.data.to)!), gte(leaveRequestsTable.to, calendarDate(parsed.data.from)!)),
        ),
        or(eq(leaveRequestsTable.status, "pending"), eq(leaveRequestsTable.status, "approved")),
      ),
    )
    .limit(1);
  if (overlap) {
    res.status(409).json({ error: message(req, "leaveOverlap") });
    return;
  }
  const [request] = await db.insert(leaveRequestsTable).values({
    companyId: context.companyId,
    employeeId: context.employeeId,
    type: parsed.data.type,
    from: calendarDate(parsed.data.from)!,
    to: calendarDate(parsed.data.to)!,
    days,
    reason: parsed.data.reason,
  }).returning();
  await db
    .update(leaveBalancesTable)
    .set({ pending: sql`${leaveBalancesTable.pending} + ${days}` })
    .where(eq(leaveBalancesTable.id, balance.id));
  await recordAudit(context.companyId, "created", "leave_request", request.id, request);
  const rows = await leaveRows(context);
  const row = rows.find((item) => item.request.id === request.id)!;
  res.status(201).json(CreateLeaveRequestResponse.parse({
    id: request.id,
    employee: requestEmployeeReference(row.employee, row.department.name),
    type: request.type,
    from: request.from,
    to: request.to,
    days: request.days,
    reason: request.reason,
    status: "pending",
    submittedAt: request.submittedAt.toISOString(),
    decidedBy: null,
    decisionReason: null,
  }));
});

router.post("/leave/requests/:requestId/decision", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canApprove(context.role)) {
    res.status(403).json({ error: message(req, "noPermissionDecideLeave") });
    return;
  }
  const params = DecideLeaveRequestParams.safeParse(req.params);
  const parsed = DecideLeaveRequestBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (parsed.data.decision === "rejected" && !parsed.data.reason?.trim()) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const scopedRequest = (await leaveRows(context)).find(
    (row) => row.request.id === params.data.requestId,
  );
  if (!scopedRequest) {
    res.status(404).json({ error: message(req, "leaveNotFound") });
    return;
  }
  if (scopedRequest.request.status !== "pending") {
    res.status(409).json({ error: message(req, "pendingLeaveOnly") });
    return;
  }
  if (context.employeeId && scopedRequest.request.employeeId === context.employeeId) {
    res.status(403).json({ error: message(req, "cannotDecideOwnRequest") });
    return;
  }
  const [request] = await db.update(leaveRequestsTable).set({
    status: parsed.data.decision,
    decidedBy: context.role === "manager" ? "Team manager" : "Company owner",
    decisionReason: parsed.data.reason || null,
    decidedAt: new Date(),
  }).where(and(eq(leaveRequestsTable.id, params.data.requestId), eq(leaveRequestsTable.companyId, context.companyId))).returning();
  if (!request) {
    res.status(404).json({ error: message(req, "leaveNotFound") });
    return;
  }
  const balanceUpdate = parsed.data.decision === "approved"
    ? {
        pending: sql`${leaveBalancesTable.pending} - ${request.days}`,
        used: sql`${leaveBalancesTable.used} + ${request.days}`,
      }
    : { pending: sql`${leaveBalancesTable.pending} - ${request.days}` };
  await db
    .update(leaveBalancesTable)
    .set(balanceUpdate)
    .where(
      and(
        eq(leaveBalancesTable.companyId, context.companyId),
        eq(leaveBalancesTable.employeeId, request.employeeId),
        eq(leaveBalancesTable.type, request.type),
      ),
    );
  await recordAudit(context.companyId, parsed.data.decision, "leave_request", request.id, parsed.data);
  const rows = await leaveRows(context);
  const row = rows.find((item) => item.request.id === request.id)!;
  res.json(DecideLeaveRequestResponse.parse({
    id: request.id,
    employee: requestEmployeeReference(row.employee, row.department.name),
    type: request.type,
    from: request.from,
    to: request.to,
    days: request.days,
    reason: request.reason,
    status: request.status,
    submittedAt: request.submittedAt.toISOString(),
    decidedBy: request.decidedBy,
    decisionReason: request.decisionReason,
  }));
});

router.get("/permissions/requests", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const rows = await permissionRows(context);
  res.json(ListPermissionRequestsResponse.parse(rows.map((row) => ({
    id: row.request.id,
    employee: requestEmployeeReference(row.employee, row.department.name),
    type: row.request.type,
    date: row.request.date,
    startTime: row.request.startTime,
    endTime: row.request.endTime,
    reason: row.request.reason,
    status: row.request.status as "pending" | "approved" | "rejected" | "cancelled",
    submittedAt: row.request.submittedAt.toISOString(),
    decisionReason: row.request.decisionReason,
  }))));
});

router.post("/permissions/requests", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!context.employeeId) {
    res.status(400).json({ error: message(req, "noActiveEmployee") });
    return;
  }
  const parsed = CreatePermissionRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (parsed.data.startTime >= parsed.data.endTime) {
    res.status(400).json({ error: message(req, "permissionTimeInvalid") });
    return;
  }
  const [request] = await db.insert(permissionRequestsTable).values({
    companyId: context.companyId,
    employeeId: context.employeeId,
    type: parsed.data.type,
    date: calendarDate(parsed.data.date)!,
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime,
    reason: parsed.data.reason,
  }).returning();
  await recordAudit(context.companyId, "created", "permission_request", request.id, request);
  const rows = await permissionRows(context);
  const row = rows.find((item) => item.request.id === request.id)!;
  res.status(201).json(CreatePermissionRequestResponse.parse({
    id: request.id,
    employee: requestEmployeeReference(row.employee, row.department.name),
    type: request.type,
    date: request.date,
    startTime: request.startTime,
    endTime: request.endTime,
    reason: request.reason,
    status: "pending",
    submittedAt: request.submittedAt.toISOString(),
    decisionReason: null,
  }));
});

router.post("/permissions/requests/:requestId/decision", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canApprove(context.role)) {
    res.status(403).json({ error: message(req, "noPermissionDecidePermission") });
    return;
  }
  const params = DecidePermissionRequestParams.safeParse(req.params);
  const parsed = DecidePermissionRequestBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (parsed.data.decision === "rejected" && !parsed.data.reason?.trim()) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const scopedRequest = (await permissionRows(context)).find(
    (row) => row.request.id === params.data.requestId,
  );
  if (!scopedRequest) {
    res.status(404).json({ error: message(req, "permissionNotFound") });
    return;
  }
  if (scopedRequest.request.status !== "pending") {
    res.status(409).json({ error: message(req, "pendingPermissionOnly") });
    return;
  }
  if (context.employeeId && scopedRequest.request.employeeId === context.employeeId) {
    res.status(403).json({ error: message(req, "cannotDecideOwnRequest") });
    return;
  }
  const [request] = await db.update(permissionRequestsTable).set({
    status: parsed.data.decision,
    decisionReason: parsed.data.reason || null,
    decidedAt: new Date(),
  }).where(and(eq(permissionRequestsTable.id, params.data.requestId), eq(permissionRequestsTable.companyId, context.companyId))).returning();
  if (!request) {
    res.status(404).json({ error: message(req, "permissionNotFound") });
    return;
  }
  await recordAudit(context.companyId, parsed.data.decision, "permission_request", request.id, parsed.data);
  const rows = await permissionRows(context);
  const row = rows.find((item) => item.request.id === request.id)!;
  res.json(DecidePermissionRequestResponse.parse({
    id: request.id,
    employee: requestEmployeeReference(row.employee, row.department.name),
    type: request.type,
    date: request.date,
    startTime: request.startTime,
    endTime: request.endTime,
    reason: request.reason,
    status: request.status,
    submittedAt: request.submittedAt.toISOString(),
    decisionReason: request.decisionReason,
  }));
});

router.get("/rules", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "attendanceRulesAccess") });
    return;
  }
  const [rules] = await db.select().from(attendanceRulesTable).where(eq(attendanceRulesTable.companyId, context.companyId)).limit(1);
  const response = rules ?? defaultAttendanceRules;
  res.json(GetAttendanceRulesResponse.parse(response));
});

router.put("/rules", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "attendanceRulesUpdate") });
    return;
  }
  const parsed = UpdateAttendanceRulesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [existing] = await db.select().from(attendanceRulesTable).where(eq(attendanceRulesTable.companyId, context.companyId)).limit(1);
  const [rules] = existing
    ? await db.update(attendanceRulesTable).set({
        ...parsed.data,
        version: existing.version + 1,
        updatedAt: new Date(),
      }).where(eq(attendanceRulesTable.id, existing.id)).returning()
    : await db.insert(attendanceRulesTable).values({
        companyId: context.companyId,
        ...parsed.data,
        version: 1,
        effectiveFrom: TODAY,
      }).returning();
  await recordAudit(context.companyId, "updated", "attendance_rules", rules.id, parsed.data);
  res.json(UpdateAttendanceRulesResponse.parse(rules));
});

router.get("/reports/attendance", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const query = GetAttendanceReportQueryParams.safeParse({
    ...req.query,
    from: req.query.from ? String(req.query.from) : undefined,
    to: req.query.to ? String(req.query.to) : undefined,
  });
  if (!query.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  if (query.data.from && query.data.to && query.data.from > query.data.to) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const from = calendarDate(query.data.from) ?? "2026-08-01";
  const to = calendarDate(query.data.to) ?? TODAY;
  const rows = await getAttendanceRows(context, from, to);
  const grouped = new Map<string, {
    employee: ReturnType<typeof employeeReference>;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    overtimeHours: number;
    workedHours: number;
  }>();
  for (const row of rows) {
    const current = grouped.get(row.employee.id) ?? {
      employee: employeeReference(row.employee, row.department.name),
      presentDays: 0,
      lateDays: 0,
      absentDays: 0,
      overtimeHours: 0,
      workedHours: 0,
    };
    if (row.attendance.status === "present") current.presentDays += 1;
    if (row.attendance.status === "late") current.lateDays += 1;
    if (row.attendance.status === "absent") current.absentDays += 1;
    current.overtimeHours += row.attendance.overtimeHours;
    current.workedHours += row.attendance.workedHours;
    grouped.set(row.employee.id, current);
  }
  const response = {
    from,
    to,
    totals: {
      present: rows.filter((row) => row.attendance.status === "present").length,
      late: rows.filter((row) => row.attendance.status === "late").length,
      absent: rows.filter((row) => row.attendance.status === "absent").length,
      onLeave: rows.filter((row) => row.attendance.status === "on_leave").length,
      overtimeHours: rows.reduce((total, row) => total + row.attendance.overtimeHours, 0),
    },
    rows: [...grouped.values()],
  };
  res.json(GetAttendanceReportResponse.parse(response));
});

router.get("/reports/data", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const query = GetReportQueryParams.safeParse({
    ...req.query,
    from: req.query.from ? String(req.query.from) : undefined,
    to: req.query.to ? String(req.query.to) : undefined,
    employeeId: req.query.employeeId ? String(req.query.employeeId) : undefined,
    departmentId: req.query.departmentId ? String(req.query.departmentId) : undefined,
    status: req.query.status ? String(req.query.status) : undefined,
    periodId: req.query.periodId ? String(req.query.periodId) : undefined,
    leaveType: req.query.leaveType ? String(req.query.leaveType) : undefined,
    permissionType: req.query.permissionType ? String(req.query.permissionType) : undefined,
  });
  if (!query.success) {
    res.status(400).json({ error: message(req, "reportInvalid") });
    return;
  }
  const filters: ReportFilters = query.data;
  const referenceError = await validateReportReferences(context, filters);
  if (referenceError) {
    res.status(referenceError.status).json({ error: message(req, referenceError.key) });
    return;
  }
  const from = query.data.from ?? "2026-08-01";
  const to = query.data.to ?? TODAY;
  if (from > to) {
    res.status(400).json({ error: message(req, "reportInvalid") });
    return;
  }
  const employeeCondition = and(
    eq(employeesTable.companyId, context.companyId),
    employeeScopeCondition(context),
    query.data.employeeId ? eq(employeesTable.id, query.data.employeeId) : undefined,
    query.data.departmentId ? eq(employeesTable.departmentId, query.data.departmentId) : undefined,
  );
  const employees = await db
    .select({ employee: employeesTable, department: departmentsTable, branch: branchesTable })
    .from(employeesTable)
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .innerJoin(branchesTable, eq(employeesTable.branchId, branchesTable.id))
    .where(employeeCondition);
  const response = {
    reportType: query.data.type,
    company: {
      id: context.company.id,
      name: context.company.name,
      slug: context.company.slug,
      timezone: context.company.timezone,
      currency: context.company.currency,
    },
    from,
    to,
    currency: context.company.currency,
    totals: {
      records: 0,
      workedHours: 0,
      overtimeHours: 0,
      presentDays: 0,
      lateDays: 0,
      absentDays: 0,
      leaveDays: 0,
      gross: 0,
      additions: 0,
      deductions: 0,
      net: 0,
    },
    rows: [] as Array<Record<string, unknown>>,
  };
  if (query.data.type === "employees") {
    const filtered = employees.filter((row) => reportEmployeeMatches(row.employee, filters));
    response.rows = filtered.map((row) => ({
      employee: employeeReference(row.employee, row.department.name),
      department: row.department.name,
      branch: row.branch.name,
      email: row.employee.email,
      joinedOn: row.employee.joinedOn,
      salary: row.employee.salary,
      status: row.employee.status,
      role: row.employee.role,
    }));
    response.totals.records = response.rows.length;
  } else if (query.data.type === "attendance") {
    const rows = (await getAttendanceRows(context, from, to, query.data.employeeId, query.data.departmentId))
      .filter((row) => reportEmployeeMatches(row.employee, filters));
    response.rows = rows.map((row) => ({
      employee: employeeReference(row.employee, row.department.name),
      date: row.attendance.date,
      attendanceStatus: row.attendance.status,
      workedHours: row.attendance.workedHours,
      overtimeHours: row.attendance.overtimeHours,
      lateMinutes: row.attendance.lateMinutes,
      checkIn: asDate(row.attendance.checkIn),
      checkOut: asDate(row.attendance.checkOut),
      locationStatus: row.attendance.locationStatus,
    }));
    response.totals.records = rows.length;
    response.totals.workedHours = rows.reduce((t, r) => t + r.attendance.workedHours, 0);
    response.totals.overtimeHours = rows.reduce((t, r) => t + r.attendance.overtimeHours, 0);
    response.totals.presentDays = rows.filter((r) => r.attendance.status === "present").length;
    response.totals.lateDays = rows.filter((r) => r.attendance.status === "late").length;
    response.totals.absentDays = rows.filter((r) => r.attendance.status === "absent").length;
  } else if (query.data.type === "leave" || query.data.type === "permission") {
    const rows = query.data.type === "leave" ? await leaveRows(context) : await permissionRows(context);
    response.rows = rows
      .filter((row) => reportEmployeeMatches(row.employee, filters))
      .filter((row) => query.data.type === "leave"
        ? requestOverlapsRange(row.request.from, row.request.to, from, to)
        : row.request.date >= from && row.request.date <= to)
      .filter((row) => (!query.data.leaveType || query.data.type !== "leave" || row.request.type === query.data.leaveType))
      .filter((row) => (!query.data.permissionType || query.data.type !== "permission" || row.request.type === query.data.permissionType))
      .map((row) => ({
        employee: employeeReference(row.employee, row.department.name),
        type: row.request.type,
        status: row.request.status,
        reason: row.request.reason,
        from: "from" in row.request ? row.request.from : null,
        to: "to" in row.request ? row.request.to : null,
        date: "date" in row.request ? row.request.date : null,
        days: "days" in row.request ? row.request.days : 0,
      }));
    response.totals.records = response.rows.length;
    response.totals.leaveDays = query.data.type === "leave" ? response.rows.reduce((t, r: any) => t + (r.days ?? 0), 0) : 0;
  } else if (query.data.type === "overtime") {
    const rows = (await getAttendanceRows(context, from, to, query.data.employeeId, query.data.departmentId))
      .filter((row) => reportEmployeeMatches(row.employee, filters));
    response.rows = rows.map((row) => ({
      employee: employeeReference(row.employee, row.department.name),
      overtimeHours: row.attendance.overtimeHours,
      workedHours: row.attendance.workedHours,
      date: row.attendance.date,
    }));
    response.totals.records = rows.length;
    response.totals.overtimeHours = rows.reduce((t, r) => t + r.attendance.overtimeHours, 0);
    response.totals.workedHours = rows.reduce((t, r) => t + r.attendance.workedHours, 0);
  } else if (query.data.type === "payroll") {
    if (!canViewPayroll(context.role) && context.role !== "employee") {
      res.status(403).json({ error: message(req, "payrollAccess") });
      return;
    }
    const [period] = await db
      .select()
      .from(payrollPeriodsTable)
      .where(and(
        eq(payrollPeriodsTable.companyId, context.companyId),
        query.data.periodId ? eq(payrollPeriodsTable.id, query.data.periodId) : undefined,
      ))
      .orderBy(desc(payrollPeriodsTable.to))
      .limit(1);
    if (!period) {
      res.status(404).json({ error: message(req, "reportNotFound") });
      return;
    }
    response.from = period.from;
    response.to = period.to;
    response.periodLabel = period.label;
    const rows = await db
      .select({ calculation: payrollCalculationsTable, employee: employeesTable, department: departmentsTable })
      .from(payrollCalculationsTable)
      .innerJoin(employeesTable, eq(payrollCalculationsTable.employeeId, employeesTable.id))
      .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
      .where(and(
        eq(payrollCalculationsTable.companyId, context.companyId),
        eq(payrollCalculationsTable.periodId, period.id),
        employeeScopeCondition(context),
        query.data.employeeId ? eq(employeesTable.id, query.data.employeeId) : undefined,
        query.data.departmentId ? eq(employeesTable.departmentId, query.data.departmentId) : undefined,
      ));
    const filtered = rows.filter((row) => reportEmployeeMatches(row.employee, filters));
    response.rows = filtered.map((row) => ({
      employee: employeeReference(row.employee, row.department.name),
      periodId: period.id,
      periodLabel: period.label,
      payrollStatus: period.status,
      gross: row.calculation.basicSalary + row.calculation.additions + row.calculation.overtime,
      additions: row.calculation.additions,
      deductions: row.calculation.attendanceDeductions + row.calculation.otherDeductions,
      net: row.calculation.netSalary,
    }));
    response.totals.records = filtered.length;
    response.totals.gross = filtered.reduce((t, r) => t + r.calculation.basicSalary + r.calculation.additions + r.calculation.overtime, 0);
    response.totals.additions = filtered.reduce((t, r) => t + r.calculation.additions, 0);
    response.totals.deductions = filtered.reduce((t, r) => t + r.calculation.attendanceDeductions + r.calculation.otherDeductions, 0);
    response.totals.net = filtered.reduce((t, r) => t + r.calculation.netSalary, 0);
  }
  res.json(GetReportResponse.parse(response));
});

router.post("/employees/import", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "reportImportAccess") });
    return;
  }
  const parsed = EmployeeImportInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "reportValidationFailed") });
    return;
  }
  const normalizeHeader = (value: string) =>
    value.trim().toLowerCase().replace(/[\s_-]+/g, "");
  const aliases: Record<string, string> = {
    employeenumber: "employeeNumber",
    employeeid: "employeeNumber",
    firstname: "firstName",
    lastname: "lastName",
    email: "email",
    phone: "phone",
    departmentid: "departmentId",
    branchid: "branchId",
    status: "status",
    role: "role",
    joinedon: "joinedOn",
    salary: "salary",
  };
  const canonicalHeaders = parsed.data.headers.map(normalizeHeader);
  const requiredHeaders = ["firstname", "lastname", "email", "departmentid", "branchid", "joinedon", "salary"];
  const headerError = canonicalHeaders.some((header, index) =>
    !aliases[header] || canonicalHeaders.indexOf(header) !== index
  )
    ? message(req, "reportValidationFailed")
    : requiredHeaders.some((header) => !canonicalHeaders.includes(header))
      ? message(req, "reportValidationFailed")
      : null;
  const result = {
    imported: 0,
    failed: 0,
    rows: [] as Array<{ row: number; success: boolean; employeeId: string | null; error: string | null }>,
  };
  if (headerError) {
    result.failed = parsed.data.rows.length;
    result.rows = parsed.data.rows.map((_, index) => ({
      row: index + 2,
      success: false,
      employeeId: null,
      error: headerError,
    }));
    res.status(400).json(EmployeeImportResultSchema.parse(result));
    return;
  }
  const [existingEmployees, departments, branches] = await Promise.all([
    db.select({
      id: employeesTable.id,
      email: employeesTable.email,
      employeeNumber: employeesTable.employeeNumber,
    }).from(employeesTable).where(eq(employeesTable.companyId, context.companyId)),
    db.select().from(departmentsTable).where(eq(departmentsTable.companyId, context.companyId)),
    db.select().from(branchesTable).where(eq(branchesTable.companyId, context.companyId)),
  ]);
  const existingEmails = new Set(existingEmployees.map((item) => item.email.toLowerCase()));
  const existingNumbers = new Set(existingEmployees.map((item) => item.employeeNumber.toLowerCase()));
  const seenEmails = new Set<string>();
  const seenNumbers = new Set<string>();
  const departmentIds = new Set(departments.map((item) => item.id));
  const branchIds = new Set(branches.map((item) => item.id));
  const valueFor = (row: Record<string, unknown>, canonical: string): unknown => {
    const headerIndex = canonicalHeaders.findIndex((header) => aliases[header] === canonical);
    return headerIndex === -1 ? undefined : row[parsed.data.headers[headerIndex]];
  };
  const nextEmployeeNumber = () => {
    let sequence = existingEmployees.length + result.imported + 1;
    let candidate = `NS-${String(1100 + sequence).padStart(4, "0")}`;
    while (existingNumbers.has(candidate.toLowerCase()) || seenNumbers.has(candidate.toLowerCase())) {
      sequence += 1;
      candidate = `NS-${String(1100 + sequence).padStart(4, "0")}`;
    }
    return candidate;
  };
  for (const [index, row] of parsed.data.rows.entries()) {
    const rowNumber = index + 2;
    const read = (key: string) => {
      const value = valueFor(row, key);
      return typeof value === "string" ? value.trim() : value;
    };
    const firstName = read("firstName");
    const lastName = read("lastName");
    const email = read("email");
    const phone = read("phone");
    const departmentId = read("departmentId");
    const branchId = read("branchId");
    const joinedOn = read("joinedOn");
    const salaryValue = read("salary");
    const status = read("status") || "active";
    const role = read("role") || "employee";
    const providedNumber = read("employeeNumber");
    let error: string | null = null;
    if (!firstName || !lastName || !email || !departmentId || !branchId || !joinedOn || salaryValue === undefined || salaryValue === "") {
      error = message(req, "reportValidationFailed");
    } else if (
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      error = message(req, "reportValidationFailed");
    } else if (typeof departmentId !== "string" || !departmentIds.has(departmentId) || typeof branchId !== "string" || !branchIds.has(branchId)) {
      error = message(req, "reportReferenceMissing");
    } else if (typeof joinedOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(joinedOn) || Number.isNaN(Date.parse(`${joinedOn}T00:00:00Z`))) {
      error = message(req, "reportValidationFailed");
    } else if (typeof salaryValue !== "number" && (typeof salaryValue !== "string" || salaryValue.trim() === "" || Number.isNaN(Number(salaryValue)))) {
      error = message(req, "reportValidationFailed");
    } else if (Number(salaryValue) < 0 || !["active", "inactive"].includes(String(status)) || !["employee", "manager"].includes(String(role))) {
      error = message(req, "reportValidationFailed");
    } else {
      const normalizedEmail = email.toLowerCase();
      const employeeNumber = String(providedNumber || nextEmployeeNumber()).trim();
      const normalizedNumber = employeeNumber.toLowerCase();
      if (existingEmails.has(normalizedEmail) || seenEmails.has(normalizedEmail) || existingNumbers.has(normalizedNumber) || seenNumbers.has(normalizedNumber)) {
        error = message(req, "reportDuplicate");
      } else {
        try {
          const [employee] = await db.insert(employeesTable).values({
            companyId: context.companyId,
            employeeNumber,
            firstName: String(firstName),
            lastName: String(lastName),
            email: String(email),
            phone: phone ? String(phone) : null,
            departmentId: String(departmentId),
            branchId: String(branchId),
            status: String(status),
            role: String(role),
            joinedOn: String(joinedOn),
            salary: Number(salaryValue),
          }).returning({ id: employeesTable.id });
          existingEmails.add(normalizedEmail);
          existingNumbers.add(normalizedNumber);
          seenEmails.add(normalizedEmail);
          seenNumbers.add(normalizedNumber);
          result.imported += 1;
          result.rows.push({ row: rowNumber, success: true, employeeId: employee.id, error: null });
        } catch {
          error = message(req, "reportValidationFailed");
        }
      }
    }
    if (error) {
      result.failed += 1;
      result.rows.push({ row: rowNumber, success: false, employeeId: null, error });
    }
  }
  res.status(result.failed ? 400 : 201).json(EmployeeImportResultSchema.parse(result));
});

router.get("/payroll/periods", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canViewPayroll(context.role)) {
    res.status(403).json({ error: message(req, "payrollAccess") });
    return;
  }
  const periods = await db.select().from(payrollPeriodsTable).where(eq(payrollPeriodsTable.companyId, context.companyId)).orderBy(desc(payrollPeriodsTable.to));
  res.json(ListPayrollPeriodsResponse.parse(periods.map(payrollPeriodResponse)));
});

router.post("/payroll/periods", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "payrollManage") });
    return;
  }
  const parsed = CreatePayrollPeriodBody.safeParse(req.body);
  if (!parsed.success || parsed.data.from > parsed.data.to) {
    res.status(400).json({ error: message(req, "payrollPeriodInvalid") });
    return;
  }
  const [overlap] = await db
    .select({ id: payrollPeriodsTable.id })
    .from(payrollPeriodsTable)
    .where(
      and(
        eq(payrollPeriodsTable.companyId, context.companyId),
        lte(payrollPeriodsTable.from, parsed.data.to),
        gte(payrollPeriodsTable.to, parsed.data.from),
      ),
    )
    .limit(1);
  if (overlap) {
    res.status(409).json({ error: message(req, "payrollPeriodOverlap") });
    return;
  }
  const [period] = await db.insert(payrollPeriodsTable).values({
    companyId: context.companyId,
    label: parsed.data.label,
    from: parsed.data.from,
    to: parsed.data.to,
    status: "draft",
  }).returning();
  await recordAudit(context.companyId, "created", "payroll_period", period.id, period);
  res.status(201).json(CreatePayrollPeriodResponse.parse(payrollPeriodResponse(period)));
});

async function storedPayrollCalculation(
  context: TenantContext,
  req: Request,
  period: typeof payrollPeriodsTable.$inferSelect,
) {
  const rows = await db
    .select({ calculation: payrollCalculationsTable, employee: employeesTable, department: departmentsTable })
    .from(payrollCalculationsTable)
    .innerJoin(employeesTable, eq(payrollCalculationsTable.employeeId, employeesTable.id))
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .where(
      and(
        eq(payrollCalculationsTable.companyId, context.companyId),
        eq(payrollCalculationsTable.periodId, period.id),
        employeeScopeCondition(context),
      ),
    )
    .orderBy(desc(payrollCalculationsTable.calculatedAt));
  const latest = new Map<string, typeof rows[number]>();
  for (const row of rows) {
    if (!latest.has(row.calculation.employeeId)) latest.set(row.calculation.employeeId, row);
  }
  const items = [...latest.values()].map((row) => ({
    employee: employeeReference(row.employee, row.department.name),
    basicSalary: row.calculation.basicSalary,
    additions: row.calculation.additions,
    overtime: row.calculation.overtime,
    attendanceDeductions: row.calculation.attendanceDeductions,
    otherDeductions: row.calculation.otherDeductions,
    netSalary: row.calculation.netSalary,
    regularHours: row.calculation.regularHours,
    overtimeHours: row.calculation.overtimeHours,
    lateMinutes: row.calculation.lateMinutes,
    earlyCheckoutMinutes: row.calculation.earlyCheckoutMinutes,
    missingHours: row.calculation.missingHours,
    absentDays: row.calculation.absentDays,
    lineItems: row.calculation.lineItems as PayrollLineItem[],
  }));
  if (!items.length) return null;
  const totals = items.reduce((total, item) => ({
    basicSalary: total.basicSalary + item.basicSalary,
    additions: total.additions + item.additions,
    overtime: total.overtime + item.overtime,
    attendanceDeductions: total.attendanceDeductions + item.attendanceDeductions,
    otherDeductions: total.otherDeductions + item.otherDeductions,
    netSalary: total.netSalary + item.netSalary,
  }), { basicSalary: 0, additions: 0, overtime: 0, attendanceDeductions: 0, otherDeductions: 0, netSalary: 0 });
  const calculatedAt = rows[0].calculation.calculatedAt.toISOString();
  return {
    period: payrollPeriodResponse(period),
    calculatedAt,
    items,
    totals: Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, moneyValue(value)])),
    explanation: message(req, "payrollFoundationExplanation"),
  };
}

async function calculatePayrollPeriod(
  context: TenantContext,
  req: Request,
  period: typeof payrollPeriodsTable.$inferSelect,
) {
  const existing = await storedPayrollCalculation(context, req, period);
  if (period.status === "finalized" || period.status === "locked") return existing;
  const rules = await attendanceRulesFor(context.companyId);
  const rows = (await employeeRows(context)).filter((row) => row.employee.status === "active");
  const attendance = await getAttendanceRows(context, period.from, period.to);
  const approvedLeaves = await db.select().from(leaveRequestsTable).where(
    and(eq(leaveRequestsTable.companyId, context.companyId), eq(leaveRequestsTable.status, "approved")),
  );
  const approvedPermissions = await db.select().from(permissionRequestsTable).where(
    and(eq(permissionRequestsTable.companyId, context.companyId), eq(permissionRequestsTable.status, "approved")),
  );
  const dates = dateStrings(period.from, period.to);
  const scheduledDates = dates.filter((dateValue) =>
    rules.workingDays.includes(weekdayFor(dateValue)) && !rules.holidayDates.includes(dateValue),
  );
  const scheduledDayCount = Math.max(1, scheduledDates.length);
  const adjustments = await db.select().from(payrollAdjustmentsTable).where(
    and(eq(payrollAdjustmentsTable.companyId, context.companyId), eq(payrollAdjustmentsTable.periodId, period.id)),
  );
  const existingVersions = await db.select({ calculationVersion: payrollCalculationsTable.calculationVersion })
    .from(payrollCalculationsTable)
    .where(and(eq(payrollCalculationsTable.companyId, context.companyId), eq(payrollCalculationsTable.periodId, period.id)));
  const calculationVersion = Math.max(0, ...existingVersions.map((item) => item.calculationVersion)) + 1;
  let totalNet = 0;

  for (const row of rows) {
    const employeeAttendance = attendance.filter((item) => item.employee.id === row.employee.id);
    const attendanceByDate = new Map(employeeAttendance.map((item) => [item.attendance.date, item.attendance]));
    const leaveDates = new Set(
      approvedLeaves
        .filter((leave) => leave.employeeId === row.employee.id && leave.from <= period.to && leave.to >= period.from)
        .flatMap((leave) => dateStrings(
          leave.from < period.from ? period.from : leave.from,
          leave.to > period.to ? period.to : leave.to,
        )),
    );
    const permissionDates = new Set(
      approvedPermissions
        .filter((permission) => permission.employeeId === row.employee.id && permission.date >= period.from && permission.date <= period.to)
        .map((permission) => permission.date),
    );
    const absentDays = scheduledDates.filter((dateValue) =>
      !attendanceByDate.has(dateValue) && !leaveDates.has(dateValue) && !permissionDates.has(dateValue),
    ).length;
    const overtimeHours = employeeAttendance.reduce((total, item) => total + item.attendance.overtimeHours, 0);
    const regularHours = employeeAttendance.reduce(
      (total, item) => total + Math.max(0, item.attendance.workedHours - item.attendance.overtimeHours),
      0,
    );
    const lateMinutes = employeeAttendance.reduce((total, item) => total + item.attendance.lateMinutes, 0);
    const earlyCheckoutMinutes = employeeAttendance.reduce((total, item) => total + item.attendance.earlyCheckoutMinutes, 0);
    const missingHours = employeeAttendance.reduce((total, item) => total + item.attendance.missingMinutes / 60, 0);
    const hourlyRate = row.employee.salary / Math.max(1, rules.hourlyRateDivisor);
    const overtime = rules.overtimeEligible
      ? moneyValue(overtimeHours * hourlyRate * (rules.overtimeMethod === "multiplier" ? rules.overtimeMultiplier : 1))
      : 0;
    const lateDeduction = rules.lateDeductionMethod === "none"
      ? 0
      : rules.lateDeductionMethod === "fixed_per_minute"
        ? moneyValue(lateMinutes * rules.lateDeductionFactor)
        : moneyValue((lateMinutes / 60) * hourlyRate * rules.lateDeductionFactor);
    const earlyDeduction = moneyValue((earlyCheckoutMinutes / 60) * hourlyRate * rules.earlyCheckoutDeductionFactor);
    const dailyRate = row.employee.salary / scheduledDayCount;
    const absenceDeduction = rules.absenceDeductionMethod === "none"
      ? 0
      : rules.absenceDeductionMethod === "fixed_per_day"
        ? moneyValue(absentDays * rules.absenceDeductionFactor)
        : moneyValue(absentDays * dailyRate * rules.absenceDeductionFactor);
    const employeeAdjustments = adjustments.filter((adjustment) => adjustment.employeeId === row.employee.id);
    const additions = moneyValue(employeeAdjustments.filter((item) => item.type === "addition").reduce((total, item) => total + item.amount, 0));
    const adjustmentDeductions = moneyValue(employeeAdjustments.filter((item) => item.type === "deduction").reduce((total, item) => total + item.amount, 0));
    const attendanceDeductions = moneyValue(lateDeduction + earlyDeduction + absenceDeduction);
    const otherDeductions = adjustmentDeductions;
    const netSalary = moneyValue(row.employee.salary + additions + overtime - attendanceDeductions - otherDeductions);
    totalNet += netSalary;
    const lineItems: PayrollLineItem[] = [
      { label: message(req, "basicSalary"), amount: row.employee.salary, type: "basic", explanation: message(req, "compensationProfile") },
      ...(overtime > 0 ? [{
        label: message(req, "overtimeLineLabel"),
        amount: overtime,
        type: "overtime" as const,
        explanation: translateApiMessage(requestedLocale(req), "overtimeExplanation", { hours: overtimeHours.toFixed(2) }),
      }] : []),
      ...(additions > 0 ? [{
        label: message(req, "additionsLineLabel"),
        amount: additions,
        type: "addition" as const,
        explanation: message(req, "adjustmentAdditionExplanation"),
      }] : []),
      ...(lateDeduction > 0 ? [{
        label: message(req, "lateDeductionLineLabel"),
        amount: -lateDeduction,
        type: "attendance_deduction" as const,
        explanation: translateApiMessage(requestedLocale(req), "attendanceDeductionExplanation", { minutes: lateMinutes }),
      }] : []),
      ...(earlyDeduction > 0 ? [{
        label: message(req, "earlyCheckoutDeductionLineLabel"),
        amount: -earlyDeduction,
        type: "early_checkout_deduction" as const,
        explanation: message(req, "earlyCheckoutDeductionExplanation", { minutes: earlyCheckoutMinutes }),
      }] : []),
      ...(absenceDeduction > 0 ? [{
        label: message(req, "absenceDeductionLineLabel"),
        amount: -absenceDeduction,
        type: "absence_deduction" as const,
        explanation: message(req, "absenceDeductionExplanation", { days: absentDays }),
      }] : []),
      ...employeeAdjustments.map((adjustment) => ({
        label: adjustment.reason,
        amount: adjustment.type === "addition" ? adjustment.amount : -adjustment.amount,
        type: adjustment.type === "addition" ? "addition" as const : "deduction" as const,
        explanation: adjustment.category === "fixed"
          ? message(req, "fixedAdjustmentExplanation")
          : message(req, "variableAdjustmentExplanation"),
      })),
    ];
    await db.insert(payrollCalculationsTable).values({
      companyId: context.companyId,
      periodId: period.id,
      employeeId: row.employee.id,
      basicSalary: row.employee.salary,
      additions,
      overtime,
      attendanceDeductions,
      otherDeductions,
      netSalary,
      regularHours: moneyValue(regularHours),
      overtimeHours: moneyValue(overtimeHours),
      lateMinutes,
      earlyCheckoutMinutes,
      missingHours: moneyValue(missingHours),
      absentDays,
      lineItems,
      inputsSnapshot: {
        rules,
        period: { from: period.from, to: period.to },
        attendance: { regularHours, overtimeHours, lateMinutes, earlyCheckoutMinutes, missingHours, absentDays },
        adjustments: employeeAdjustments,
        calculatedValues: { overtime, additions, attendanceDeductions, otherDeductions, netSalary },
      },
      calculationVersion,
    });
  }
  const calculatedAt = new Date();
  const updated = await db.update(payrollPeriodsTable).set({
    status: "calculated",
    employeeCount: rows.length,
    totalNet: moneyValue(totalNet),
    calculatedAt,
  }).where(eq(payrollPeriodsTable.id, period.id)).returning();
  const result = await storedPayrollCalculation(context, req, { ...period, ...updated[0] });
  if (!result) return null;
  await recordAudit(context.companyId, "calculated", "payroll_period", period.id, { calculationVersion, employeeCount: rows.length });
  return {
    ...result,
    period: { ...result.period, status: "calculated" as const, totalNet },
    calculatedAt: calculatedAt.toISOString(),
  };
}

router.post("/payroll/periods/:periodId/calculate", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "payrollCalculate") });
    return;
  }
  const params = CalculatePayrollParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [period] = await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.id, params.data.periodId), eq(payrollPeriodsTable.companyId, context.companyId))).limit(1);
  if (!period) {
    res.status(404).json({ error: message(req, "payrollPeriodNotFound") });
    return;
  }
  const calculation = await calculatePayrollPeriod(context, req, period);
  if (!calculation) {
    res.status(409).json({ error: message(req, "payrollCalculationMissing") });
    return;
  }
  res.json(GetPayrollCalculationResponse.parse(calculation));
});

router.get("/payroll/periods/:periodId/calculation", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canViewPayroll(context.role) && !context.employeeId) {
    res.status(403).json({ error: message(req, "payrollAccess") });
    return;
  }
  const params = GetPayrollCalculationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [period] = await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.id, params.data.periodId), eq(payrollPeriodsTable.companyId, context.companyId))).limit(1);
  if (!period) {
    res.status(404).json({ error: message(req, "payrollPeriodNotFound") });
    return;
  }
  const calculation = await storedPayrollCalculation(context, req, period);
  if (!calculation) {
    res.status(404).json({ error: message(req, "payrollCalculationMissing") });
    return;
  }
  res.json(GetPayrollCalculationResponse.parse(calculation));
});

router.post("/payroll/periods/:periodId/finalize", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "payrollFinalize") });
    return;
  }
  const params = FinalizePayrollParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [period] = await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.id, params.data.periodId), eq(payrollPeriodsTable.companyId, context.companyId))).limit(1);
  if (!period) {
    res.status(404).json({ error: message(req, "payrollPeriodNotFound") });
    return;
  }
  if (period.status === "finalized" || period.status === "locked") {
    res.json(FinalizePayrollResponse.parse(payrollPeriodResponse(period)));
    return;
  }
  const calculation = await storedPayrollCalculation(context, req, period);
  if (!calculation) {
    res.status(409).json({ error: message(req, "payrollMustCalculateFirst") });
    return;
  }
  const [finalized] = await db.update(payrollPeriodsTable).set({
    status: "finalized",
    finalizedAt: new Date(),
    finalizedBy: context.role,
  }).where(and(eq(payrollPeriodsTable.id, period.id), eq(payrollPeriodsTable.companyId, context.companyId))).returning();
  await recordAudit(context.companyId, "finalized", "payroll_period", period.id, { status: "finalized", totalNet: calculation.totals.netSalary });
  res.json(FinalizePayrollResponse.parse(payrollPeriodResponse(finalized)));
});

router.get("/payroll/adjustments", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "payrollAdjustmentAccess") });
    return;
  }
  const query = ListPayrollAdjustmentsQueryParams.safeParse({
    periodId: req.query.periodId ? String(req.query.periodId) : undefined,
    employeeId: req.query.employeeId ? String(req.query.employeeId) : undefined,
  });
  if (!query.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const rows = await db.select({ adjustment: payrollAdjustmentsTable, employee: employeesTable, department: departmentsTable })
    .from(payrollAdjustmentsTable)
    .innerJoin(employeesTable, eq(payrollAdjustmentsTable.employeeId, employeesTable.id))
    .innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
    .where(and(
      eq(payrollAdjustmentsTable.companyId, context.companyId),
      query.data.periodId ? eq(payrollAdjustmentsTable.periodId, query.data.periodId) : undefined,
      query.data.employeeId ? eq(payrollAdjustmentsTable.employeeId, query.data.employeeId) : undefined,
    ))
    .orderBy(desc(payrollAdjustmentsTable.createdAt));
  res.json(ListPayrollAdjustmentsResponse.parse(rows.map((row) => ({
    id: row.adjustment.id,
    periodId: row.adjustment.periodId,
    employee: employeeReference(row.employee, row.department.name),
    type: row.adjustment.type,
    category: row.adjustment.category,
    amount: row.adjustment.amount,
    reason: row.adjustment.reason,
    createdAt: row.adjustment.createdAt.toISOString(),
  }))));
});

router.post("/payroll/adjustments", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "payrollAdjustmentAccess") });
    return;
  }
  const parsed = CreatePayrollAdjustmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [period] = await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.id, parsed.data.periodId), eq(payrollPeriodsTable.companyId, context.companyId))).limit(1);
  const [employee] = await db.select({ employee: employeesTable, department: departmentsTable }).from(employeesTable).innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id)).where(and(eq(employeesTable.id, parsed.data.employeeId), eq(employeesTable.companyId, context.companyId))).limit(1);
  if (!period || !employee) {
    res.status(404).json({ error: message(req, "payrollAdjustmentTargetMissing") });
    return;
  }
  if (period.status === "finalized" || period.status === "locked") {
    res.status(409).json({ error: message(req, "payrollFinalizedImmutable") });
    return;
  }
  const [adjustment] = await db.insert(payrollAdjustmentsTable).values({
    companyId: context.companyId,
    periodId: period.id,
    employeeId: employee.employee.id,
    type: parsed.data.type,
    category: parsed.data.category,
    amount: parsed.data.amount,
    reason: parsed.data.reason,
    createdBy: context.role,
  }).returning();
  await recordAudit(context.companyId, "created", "payroll_adjustment", adjustment.id, adjustment);
  res.status(201).json(CreatePayrollAdjustmentResponse.parse({
    id: adjustment.id,
    periodId: adjustment.periodId,
    employee: employeeReference(employee.employee, employee.department.name),
    type: adjustment.type,
    category: adjustment.category,
    amount: adjustment.amount,
    reason: adjustment.reason,
    createdAt: adjustment.createdAt.toISOString(),
  }));
});

router.delete("/payroll/adjustments/:adjustmentId", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "payrollAdjustmentAccess") });
    return;
  }
  const params = DeletePayrollAdjustmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [adjustment] = await db.select().from(payrollAdjustmentsTable).where(and(eq(payrollAdjustmentsTable.id, params.data.adjustmentId), eq(payrollAdjustmentsTable.companyId, context.companyId))).limit(1);
  if (!adjustment) {
    res.status(404).json({ error: message(req, "payrollAdjustmentTargetMissing") });
    return;
  }
  const [period] = await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.id, adjustment.periodId), eq(payrollPeriodsTable.companyId, context.companyId))).limit(1);
  if (period?.status === "finalized" || period?.status === "locked") {
    res.status(409).json({ error: message(req, "payrollFinalizedImmutable") });
    return;
  }
  await db.delete(payrollAdjustmentsTable).where(and(eq(payrollAdjustmentsTable.id, adjustment.id), eq(payrollAdjustmentsTable.companyId, context.companyId)));
  res.status(204).send(DeletePayrollAdjustmentResponse.parse(undefined));
});

router.get("/payroll/my", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!context.employeeId) {
    res.status(403).json({ error: message(req, "personalPayrollOnly") });
    return;
  }
  const query = GetMyPayrollQueryParams.safeParse({
    periodId: req.query.periodId ? String(req.query.periodId) : undefined,
  });
  if (!query.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const period = query.data.periodId
    ? (await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.id, query.data.periodId), eq(payrollPeriodsTable.companyId, context.companyId))).limit(1))[0]
    : (await db.select().from(payrollPeriodsTable).where(and(eq(payrollPeriodsTable.companyId, context.companyId), or(eq(payrollPeriodsTable.status, "calculated"), eq(payrollPeriodsTable.status, "finalized")))).orderBy(desc(payrollPeriodsTable.to)).limit(1))[0];
  if (!period) {
    res.status(404).json({ error: message(req, "payrollPeriodNotFound") });
    return;
  }
  const calculation = await storedPayrollCalculation(context, req, period);
  if (!calculation) {
    res.status(404).json({ error: message(req, "payrollCalculationMissing") });
    return;
  }
  res.json(GetMyPayrollResponse.parse(calculation));
});

router.get("/devices", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceAdmin") });
    return;
  }
  res.json(ListDevicesResponse.parse((await deviceRows(context)).map(mapDeviceRow)));
});

router.post("/devices", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceManage") });
    return;
  }
  const parsed = CreateDeviceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [branch] = await db.select().from(branchesTable).where(and(eq(branchesTable.id, parsed.data.branchId), eq(branchesTable.companyId, context.companyId))).limit(1);
  if (!branch) {
    res.status(400).json({ error: message(req, "branchNotFound") });
    return;
  }
  const [device] = await db.insert(devicesTable).values({
    companyId: context.companyId,
    name: parsed.data.name,
    manufacturer: parsed.data.manufacturer,
    model: parsed.data.model,
    branchId: branch.id,
    adapterKey: parsed.data.adapterKey,
    connectionType: parsed.data.connectionType,
    host: parsed.data.host,
    port: parsed.data.port,
    deviceIdentifier: parsed.data.deviceIdentifier,
    status: "not_configured",
    integrationState: "adapter_pending",
    note: message(req, "hardwareConnectorNote"),
  }).returning();
  await recordAudit(context.companyId, "created", "device", device.id, device);
  const row = (await deviceRows(context)).find((item) => item.device.id === device.id);
  res.status(201).json(CreateDeviceResponse.parse(mapDeviceRow(row!)));
});

router.post("/devices/:deviceId/sync", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceSyncAccess") });
    return;
  }
  const params = SyncDeviceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [device] = await db.select().from(devicesTable).where(and(eq(devicesTable.id, params.data.deviceId), eq(devicesTable.companyId, context.companyId))).limit(1);
  if (!device) {
    res.status(404).json({ error: message(req, "deviceNotFound") });
    return;
  }
  res.status(202).json(SyncDeviceResponse.parse({
    deviceId: device.id,
    status: "unavailable",
    message: message(req, "noManufacturerAdapter"),
  }));
});

router.post("/devices/:deviceId/connection-test", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceSyncAccess") });
    return;
  }
  const parsed = TestDeviceConnectionParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const deviceId = parsed.data.deviceId;
  const [device] = await db
    .select()
    .from(devicesTable)
    .where(and(eq(devicesTable.id, deviceId), eq(devicesTable.companyId, context.companyId)))
    .limit(1);
  if (!device) {
    res.status(404).json({ error: message(req, "deviceNotFound") });
    return;
  }
  await db.update(devicesTable).set({ lastHealthCheck: new Date() }).where(eq(devicesTable.id, device.id));
  res.json(TestDeviceConnectionResponse.parse({
      deviceId: device.id,
      status: "unknown",
      message: message(req, "deviceConnectionTestUnavailable"),
      testedAt: new Date().toISOString(),
    }));
});

router.get("/devices/:deviceId/mappings", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceManage") });
    return;
  }
  const parsed = ListDeviceMappingsParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const deviceId = parsed.data.deviceId;
  const [device] = await db.select().from(devicesTable).where(and(eq(devicesTable.id, deviceId), eq(devicesTable.companyId, context.companyId))).limit(1);
  if (!device) {
    res.status(404).json({ error: message(req, "deviceNotFound") });
    return;
  }
  const rows = await db.select({ mapping: deviceEmployeeMappingsTable, employee: employeesTable, department: departmentsTable }).from(deviceEmployeeMappingsTable).innerJoin(employeesTable, eq(deviceEmployeeMappingsTable.employeeId, employeesTable.id)).innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id)).where(and(eq(deviceEmployeeMappingsTable.companyId, context.companyId), eq(deviceEmployeeMappingsTable.deviceId, device.id))).orderBy(desc(deviceEmployeeMappingsTable.createdAt));
  res.json(ListDeviceMappingsResponse.parse(rows.map((row) => ({
    id: row.mapping.id,
    deviceId: row.mapping.deviceId,
    deviceEmployeeId: row.mapping.deviceEmployeeId,
    employee: employeeReference(row.employee, row.department.name),
    active: row.mapping.active,
  }))));
});

router.post("/devices/:deviceId/mappings", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceManage") });
    return;
  }
  const params = CreateDeviceMappingParams.safeParse(req.params);
  const parsed = CreateDeviceMappingBody.safeParse(req.body ?? {});
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const deviceId = params.data.deviceId;
  const [device] = await db.select().from(devicesTable).where(and(eq(devicesTable.id, deviceId), eq(devicesTable.companyId, context.companyId))).limit(1);
  const [employee] = await db.select({ employee: employeesTable, department: departmentsTable }).from(employeesTable).innerJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id)).where(and(eq(employeesTable.id, parsed.data.employeeId), eq(employeesTable.companyId, context.companyId), eq(employeesTable.status, "active"))).limit(1);
  if (!device || !employee) {
    res.status(404).json({ error: message(req, "deviceNotFound") });
    return;
  }
  const [existingMapping] = await db.select({ id: deviceEmployeeMappingsTable.id }).from(deviceEmployeeMappingsTable).where(and(eq(deviceEmployeeMappingsTable.companyId, context.companyId), eq(deviceEmployeeMappingsTable.deviceId, device.id), eq(deviceEmployeeMappingsTable.deviceEmployeeId, parsed.data.deviceEmployeeId))).limit(1);
  if (existingMapping) {
    res.status(409).json({ error: message(req, "deviceMappingDuplicate") });
    return;
  }
  const [mapping] = await db.insert(deviceEmployeeMappingsTable).values({
    companyId: context.companyId,
    deviceId: device.id,
    employeeId: employee.employee.id,
    deviceEmployeeId: parsed.data.deviceEmployeeId,
    active: true,
  }).returning();
  res.status(201).json(CreateDeviceMappingResponse.parse({
    id: mapping.id,
    deviceId: mapping.deviceId,
    deviceEmployeeId: mapping.deviceEmployeeId,
    employee: employeeReference(employee.employee, employee.department.name),
    active: mapping.active,
  }));
});

router.delete("/devices/:deviceId/mappings/:mappingId", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceManage") });
    return;
  }
  const params = DeleteDeviceMappingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const { deviceId, mappingId } = params.data;
  const [mapping] = await db.select().from(deviceEmployeeMappingsTable).where(and(eq(deviceEmployeeMappingsTable.id, mappingId), eq(deviceEmployeeMappingsTable.deviceId, deviceId), eq(deviceEmployeeMappingsTable.companyId, context.companyId))).limit(1);
  if (!mapping) {
    res.status(404).json({ error: message(req, "deviceMappingNotFound") });
    return;
  }
  await db.delete(deviceEmployeeMappingsTable).where(eq(deviceEmployeeMappingsTable.id, mapping.id));
  res.status(204).send(DeleteDeviceMappingResponse.parse(undefined));
});

router.post("/devices/:deviceId/events", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "deviceManage") });
    return;
  }
  const params = IngestBiometricEventParams.safeParse(req.params);
  const parsed = IngestBiometricEventBody.safeParse(req.body ?? {});
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [device] = await db
    .select()
    .from(devicesTable)
    .where(and(eq(devicesTable.id, params.data.deviceId), eq(devicesTable.companyId, context.companyId)))
    .limit(1);
  if (!device) {
    res.status(404).json({ error: message(req, "deviceNotFound") });
    return;
  }
  const [existing] = await db
    .select()
    .from(biometricEventsTable)
    .where(and(eq(biometricEventsTable.companyId, context.companyId), eq(biometricEventsTable.idempotencyKey, parsed.data.idempotencyKey)))
    .limit(1);
  if (existing) {
    res.status(200).json(IngestBiometricEventResponse.parse({
      id: existing.id,
      deviceId: existing.deviceId,
      deviceEmployeeId: existing.deviceEmployeeId,
      employeeId: existing.employeeId,
      occurredAt: existing.occurredAt.toISOString(),
      processingStatus: existing.processingStatus,
      duplicate: true,
    }));
    return;
  }
  const [mapping] = await db
    .select({ employeeId: deviceEmployeeMappingsTable.employeeId })
    .from(deviceEmployeeMappingsTable)
    .where(and(
      eq(deviceEmployeeMappingsTable.companyId, context.companyId),
      eq(deviceEmployeeMappingsTable.deviceId, device.id),
      eq(deviceEmployeeMappingsTable.deviceEmployeeId, parsed.data.deviceEmployeeId),
      eq(deviceEmployeeMappingsTable.active, true),
    ))
    .limit(1);
  const [event] = await db.insert(biometricEventsTable).values({
    companyId: context.companyId,
    deviceId: device.id,
    deviceEmployeeId: parsed.data.deviceEmployeeId,
    employeeId: mapping?.employeeId ?? null,
    occurredAt: new Date(parsed.data.occurredAt),
    eventType: parsed.data.eventType,
    direction: parsed.data.direction,
    idempotencyKey: parsed.data.idempotencyKey,
    rawPayload: parsed.data.rawPayload ?? {},
    processingStatus: mapping ? "mapped" : "pending_adapter",
  }).returning();
  res.status(201).json(IngestBiometricEventResponse.parse({
    id: event.id,
    deviceId: event.deviceId,
    deviceEmployeeId: event.deviceEmployeeId,
    employeeId: event.employeeId,
    occurredAt: event.occurredAt.toISOString(),
    processingStatus: event.processingStatus,
    duplicate: false,
  }));
});

router.get("/attendance/locations", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  const rows = await db
    .select()
    .from(attendanceLocationsTable)
    .where(eq(attendanceLocationsTable.companyId, context.companyId))
    .orderBy(asc(attendanceLocationsTable.name));
  res.json(ListAttendanceLocationsResponse.parse(rows.map((row) => ({
    id: row.id,
    name: row.name,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusMeters: row.radiusMeters,
    active: row.active,
  }))));
});

router.post("/attendance/locations", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "attendanceLocationAdmin") });
    return;
  }
  const parsed = CreateAttendanceLocationBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [location] = await db.insert(attendanceLocationsTable).values({
    companyId: context.companyId,
    name: parsed.data.name,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    radiusMeters: parsed.data.radiusMeters,
    active: parsed.data.active ?? true,
  }).returning();
  await recordAudit(context.companyId, "created", "attendance_location", location.id, location);
  res.status(201).json(CreateAttendanceLocationResponse.parse({
    id: location.id,
    name: location.name,
    latitude: location.latitude,
    longitude: location.longitude,
    radiusMeters: location.radiusMeters,
    active: location.active,
  }));
});

router.patch("/attendance/locations/:locationId", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "attendanceLocationAdmin") });
    return;
  }
  const params = UpdateAttendanceLocationParams.safeParse(req.params);
  const parsed = UpdateAttendanceLocationBody.safeParse(req.body ?? {});
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: message(req, "invalidRequest") });
    return;
  }
  const [existing] = await db
    .select()
    .from(attendanceLocationsTable)
    .where(and(eq(attendanceLocationsTable.id, params.data.locationId), eq(attendanceLocationsTable.companyId, context.companyId)))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: message(req, "attendanceLocationNotFound") });
    return;
  }
  const [location] = await db.update(attendanceLocationsTable).set(parsed.data).where(eq(attendanceLocationsTable.id, existing.id)).returning();
  await recordAudit(context.companyId, "updated", "attendance_location", location.id, location);
  res.json(UpdateAttendanceLocationResponse.parse({
    id: location.id,
    name: location.name,
    latitude: location.latitude,
    longitude: location.longitude,
    radiusMeters: location.radiusMeters,
    active: location.active,
  }));
});

router.get("/subscription", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (!canManageCompany(context.role)) {
    res.status(403).json({ error: message(req, "subscriptionAccess") });
    return;
  }
  const [row] = await db.select({ subscription: subscriptionsTable, plan: plansTable }).from(subscriptionsTable).innerJoin(plansTable, eq(subscriptionsTable.planId, plansTable.id)).where(eq(subscriptionsTable.companyId, context.companyId)).limit(1);
  const activeEmployees = await db.select({ id: employeesTable.id }).from(employeesTable).where(and(eq(employeesTable.companyId, context.companyId), eq(employeesTable.status, "active")));
  res.json(GetSubscriptionResponse.parse({
    planName: row?.plan.name ?? message(req, "unconfigured"),
    status: (row?.subscription.status ?? "trial") as "trial" | "active" | "past_due" | "cancelled",
    activeEmployees: activeEmployees.length,
    employeeLimit: row?.plan.employeeLimit ?? 0,
    features: row?.plan.features ?? [],
  }));
});

router.get("/platform/companies", async (req, res): Promise<void> => {
  const context = await getTenantContext(req);
  if (context.role !== "platform_owner") {
    res.status(403).json({ error: message(req, "platformAdmin") });
    return;
  }
  const companies = await db.select().from(companiesTable).orderBy(asc(companiesTable.name));
  const rows = [];
  for (const company of companies) {
    const [subscription] = await db.select({ subscription: subscriptionsTable, plan: plansTable }).from(subscriptionsTable).innerJoin(plansTable, eq(subscriptionsTable.planId, plansTable.id)).where(eq(subscriptionsTable.companyId, company.id)).limit(1);
    const activeEmployees = await db.select({ id: employeesTable.id }).from(employeesTable).where(and(eq(employeesTable.companyId, company.id), eq(employeesTable.status, "active")));
    rows.push({
      id: company.id,
      name: company.name,
      status: subscription?.subscription.status === "active" ? "active" : "trial",
      planName: subscription?.plan.name ?? message(req, "unconfigured"),
      activeEmployees: activeEmployees.length,
      employeeLimit: subscription?.plan.employeeLimit ?? 0,
      lastActivity: company.createdAt.toISOString(),
    });
  }
  res.json(ListPlatformCompaniesResponse.parse(rows));
});

export default router;