import { and, eq, sql, type SQL } from "drizzle-orm";
import { db, companiesTable, employeesTable } from "@workspace/db";
import type { Request } from "express";
import { translateApiMessage } from "./i18n";

export type WorkspaceRole = "platform_owner" | "company_owner" | "manager" | "employee";

export interface TenantContext {
  companyId: string;
  company: typeof companiesTable.$inferSelect;
  role: WorkspaceRole;
  employeeId: string | null;
  departmentId: string | null;
  branchId: string | null;
}

export class WorkspaceAuthError extends Error {
  readonly statusCode = 401;
  readonly code = "WORKSPACE_AUTH_REQUIRED";

  constructor(message = "A verified workspace session is required.") {
    super(message);
    this.name = "WorkspaceAuthError";
  }
}

export class WorkspaceAccessError extends Error {
  readonly statusCode = 403;
  readonly code = "WORKSPACE_ACCESS_DENIED";

  constructor(message = "The requested workspace is not available to this session.") {
    super(message);
    this.name = "WorkspaceAccessError";
  }
}

const DEFAULT_TENANT = "northstar";
const LOCALES = ["en", "ar", "fr", "de"] as const;
export type WorkspaceLocale = (typeof LOCALES)[number];

export async function getTenantContext(req: Request): Promise<TenantContext> {
  // The current product intentionally keeps the identity provider replaceable.
  // Until a provider middleware attaches a verified principal, header context
  // is only a local development adapter and is never accepted in production.
  if (process.env.NODE_ENV === "production") {
    throw new WorkspaceAuthError(
      translateApiMessage(requestedLocale(req), "workspaceAuthRequired"),
    );
  }

  const tenantSlug =
    typeof req.header("x-var-tenant") === "string" &&
    req.header("x-var-tenant")!.trim().length > 0
      ? req.header("x-var-tenant")!.trim()
      : DEFAULT_TENANT;
  const roleHeader = req.header("x-var-role");
  if (
    roleHeader &&
    roleHeader !== "platform_owner" &&
    roleHeader !== "company_owner" &&
    roleHeader !== "manager" &&
    roleHeader !== "employee"
  ) {
    throw new WorkspaceAccessError(
      translateApiMessage(requestedLocale(req), "workspaceAccessDenied"),
    );
  }
  const role: WorkspaceRole =
    roleHeader === "platform_owner" ||
    roleHeader === "company_owner" ||
    roleHeader === "manager" ||
    roleHeader === "employee"
      ? roleHeader
      : "company_owner";
  const identityIsScoped = role === "employee" || role === "manager";
  const employeeHeader = req.header("x-var-employee");

  if (identityIsScoped && !employeeHeader) {
    throw new WorkspaceAuthError(
      translateApiMessage(requestedLocale(req), "scopedIdentity"),
    );
  }

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.slug, tenantSlug))
    .limit(1);

  if (!company) {
    throw new WorkspaceAccessError(
      translateApiMessage(requestedLocale(req), "workspaceAccessDenied"),
    );
  }

  const employee = employeeHeader
    ? (
        await db
          .select({
            id: employeesTable.id,
            departmentId: employeesTable.departmentId,
            branchId: employeesTable.branchId,
            role: employeesTable.role,
          })
          .from(employeesTable)
          .where(
            and(
              eq(employeesTable.companyId, company.id),
              eq(employeesTable.id, employeeHeader),
              role === "manager"
                ? eq(employeesTable.role, "manager")
                : role === "employee"
                  ? eq(employeesTable.role, "employee")
                  : undefined,
            ),
          )
          .limit(1)
      )[0]
    : (
        await db
          .select({
            id: employeesTable.id,
            departmentId: employeesTable.departmentId,
            branchId: employeesTable.branchId,
            role: employeesTable.role,
          })
          .from(employeesTable)
          .where(
            and(
              eq(employeesTable.companyId, company.id),
              role === "manager"
                ? eq(employeesTable.role, "manager")
                : role === "employee"
                  ? eq(employeesTable.role, "employee")
                  : undefined,
            ),
          )
          .orderBy(employeesTable.createdAt)
          .limit(1)
      )[0];
  if (identityIsScoped && !employee) {
    throw new WorkspaceAccessError(
      translateApiMessage(requestedLocale(req), "workspaceAccessDenied"),
    );
  }

  return {
    companyId: company.id,
    company,
    role,
    employeeId: identityIsScoped ? employee?.id ?? null : null,
    departmentId: identityIsScoped ? employee?.departmentId ?? null : null,
    branchId: identityIsScoped ? employee?.branchId ?? null : null,
  };
}

export function employeeScopeCondition(context: TenantContext): SQL | undefined {
  if (context.role === "company_owner" || context.role === "platform_owner") {
    return undefined;
  }
  if (context.role === "employee") {
    return context.employeeId
      ? eq(employeesTable.id, context.employeeId)
      : sql`false`;
  }
  return context.departmentId
    ? eq(employeesTable.departmentId, context.departmentId)
    : sql`false`;
}

export function hasCapability(context: TenantContext, capability: string): boolean {
  return workspaceCapabilities(context.role).includes(capability);
}

export function workspaceCapabilities(role: WorkspaceRole): string[] {
  if (role === "platform_owner") {
    return [
      "employees.view",
      "employees.manage",
      "attendance.view",
      "attendance.correct",
      "leave.approve",
      "permissions.approve",
      "payroll.view",
      "reports.view",
      "reports.export",
      "platform.view",
    ];
  }
  if (role === "company_owner") {
    return [
      "employees.view",
      "employees.manage",
      "attendance.view",
      "attendance.correct",
      "leave.approve",
      "permissions.approve",
      "payroll.view",
      "reports.view",
      "reports.export",
    ];
  }
  if (role === "manager") {
    return [
      "employees.view",
      "attendance.view",
      "leave.create",
      "leave.approve",
      "permissions.create",
      "permissions.approve",
      "reports.view",
    ];
  }
  return ["attendance.view", "leave.create", "permissions.create", "reports.view"];
}

export function canManageCompany(role: WorkspaceRole): boolean {
  return role === "company_owner" || role === "platform_owner";
}

export function canViewPayroll(role: WorkspaceRole): boolean {
  return role === "company_owner" || role === "platform_owner";
}

export function canApprove(role: WorkspaceRole): boolean {
  return role === "company_owner" || role === "manager" || role === "platform_owner";
}

export function requestedLocale(req: Request): WorkspaceLocale {
  const value = req.header("x-var-locale");
  return LOCALES.includes(value as WorkspaceLocale) ? (value as WorkspaceLocale) : "en";
}