// Administration service - Users/Roles/Permissions, under the "system/auth"
// module of corebanking-starter (distinct from src/api/auth, which is the
// signed-in user's own login/session, not admin user-management).
//
// Search endpoints return empty/zeroed pages when the backend is unreachable
// (never fixture rows); single-record writes resolve to undefined so callers
// can show "backend unavailable" rather than a silently-succeeded fake save.

import type {
  AdminUserDto,
  AdminUserSummaryDto,
  CreateAdminUserDto,
  CreatePermissionDto,
  CreateRoleDto,
  Page,
  PermissionDto,
  RoleDto,
  UpdateAdminUserDto,
  UpdatePermissionDto,
  UpdateRoleDto,
} from "./dto";
import { request, withMock } from "./http";

export type SearchParams = { query?: string; page?: number; size?: number };

function content<T>(res: Page<T> | T[]): T[] {
  return Array.isArray(res) ? res : (res.content ?? res.items ?? []);
}

function emptyPage<T>(params: SearchParams): Page<T> {
  return {
    content: [],
    page: params.page ?? 0,
    size: params.size ?? 20,
    totalElements: 0,
    totalPages: 0,
  };
}

export const adminUsersApi = {
  search(params: SearchParams = {}): Promise<Page<AdminUserSummaryDto>> {
    return withMock(
      () => request<Page<AdminUserSummaryDto>>("/users", { query: params }),
      () => emptyPage<AdminUserSummaryDto>(params),
    );
  },
  get(userId: string): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>(`/users/${userId}`),
      () => undefined,
    );
  },
  create(body: CreateAdminUserDto): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>("/users", { method: "POST", body }),
      () => undefined,
    );
  },
  update(userId: string, body: UpdateAdminUserDto): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>(`/users/${userId}`, { method: "PUT", body }),
      () => undefined,
    );
  },
  activate(userId: string): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>(`/users/${userId}/activate`, { method: "POST" }),
      () => undefined,
    );
  },
  deactivate(userId: string): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>(`/users/${userId}/activate`, { method: "DELETE" }),
      () => undefined,
    );
  },
  assignRole(userId: string, roleId: string): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>(`/users/${userId}/roles/${roleId}`, { method: "POST" }),
      () => undefined,
    );
  },
  removeRole(userId: string, roleId: string): Promise<AdminUserDto | undefined> {
    return withMock(
      () => request<AdminUserDto>(`/users/${userId}/roles/${roleId}`, { method: "DELETE" }),
      () => undefined,
    );
  },
};

export const rolesApi = {
  list(params: SearchParams = {}): Promise<RoleDto[]> {
    return withMock(
      async () => content(await request<Page<RoleDto>>("/roles", { query: params })),
      () => [],
    );
  },
  create(body: CreateRoleDto): Promise<RoleDto | undefined> {
    return withMock(
      () => request<RoleDto>("/roles", { method: "POST", body }),
      () => undefined,
    );
  },
  update(roleId: string, body: UpdateRoleDto): Promise<RoleDto | undefined> {
    return withMock(
      () => request<RoleDto>(`/roles/${roleId}`, { method: "PUT", body }),
      () => undefined,
    );
  },
  remove(roleId: string): Promise<void> {
    return withMock(
      () => request<void>(`/roles/${roleId}`, { method: "DELETE" }),
      () => undefined,
    );
  },
  assignPermission(roleId: string, permissionId: string): Promise<RoleDto | undefined> {
    return withMock(
      () => request<RoleDto>(`/roles/${roleId}/permissions/${permissionId}`, { method: "POST" }),
      () => undefined,
    );
  },
  removePermission(roleId: string, permissionId: string): Promise<RoleDto | undefined> {
    return withMock(
      () => request<RoleDto>(`/roles/${roleId}/permissions/${permissionId}`, { method: "DELETE" }),
      () => undefined,
    );
  },
};

export const permissionsApi = {
  list(params: SearchParams = {}): Promise<PermissionDto[]> {
    return withMock(
      async () => content(await request<Page<PermissionDto>>("/permissions", { query: params })),
      () => [],
    );
  },
  create(body: CreatePermissionDto): Promise<PermissionDto | undefined> {
    return withMock(
      () => request<PermissionDto>("/permissions", { method: "POST", body }),
      () => undefined,
    );
  },
  update(permissionId: string, body: UpdatePermissionDto): Promise<PermissionDto | undefined> {
    return withMock(
      () => request<PermissionDto>(`/permissions/${permissionId}`, { method: "PUT", body }),
      () => undefined,
    );
  },
  remove(permissionId: string): Promise<void> {
    return withMock(
      () => request<void>(`/permissions/${permissionId}`, { method: "DELETE" }),
      () => undefined,
    );
  },
};
