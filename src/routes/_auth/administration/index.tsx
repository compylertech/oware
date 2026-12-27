import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Settings, Shield, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FONTS, tokens } from "@/lib/tokens";
import { Modal, MField, MInput, MSelect } from "@/components/common/Modal";
import { Pill, Table, TableCard, Td, Th, THead, Tr, Tabs, Button } from "@/components/patterns";
import { StatusPill } from "@/components/common/StatusPill";
import {
  adminUsersApi,
  rolesApi,
  permissionsApi,
  apiErrorMessage,
  type AdminUserDto,
  type AdminUserSummaryDto,
  type RoleDto,
  type PermissionDto,
} from "@/api/backend";
import { useBackendData, refreshBackendData } from "@/api/useBackendData";

export const Route = createFileRoute("/_auth/administration/")({
  component: AdminPage,
});

type TabKey = "users" | "roles" | "audit" | "config";

const TABS: { key: TabKey; label: string }[] = [
  { key: "users", label: "Users" },
  { key: "roles", label: "Roles & Permissions" },
  { key: "audit", label: "Audit Log" },
  { key: "config", label: "System Config" },
];

function AdminPage() {
  const [tab, setTab] = useState<TabKey>("users");

  return (
    <div
      style={{
        padding: "24px 28px",
        background: tokens.bg,
        minHeight: "100%",
        fontFamily: FONTS.body,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 100,
              letterSpacing: "0.14em",
              color: "#5B6A86",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            ADMINISTRATION
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                background: "#EAF0FB",
                color: "#002663",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Settings size={20} />
            </div>
            <div>
              <h1
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 26,
                  fontWeight: 200,
                  color: "#16233F",
                  letterSpacing: "-0.02em",
                  margin: 0,
                  lineHeight: 1.1,
                }}
              >
                Administration
              </h1>
              <div style={{ fontSize: 13, color: "#5B6A86", marginTop: 4 }}>
                Manage users, roles, permissions and system configuration.
              </div>
            </div>
          </div>
        </div>
        <Pill color="#002663" bg="#EAF0FB" style={{ fontWeight: 100, padding: "5px 10px" }}>
          Core layer
        </Pill>
      </div>

      {/* Tabs */}
      <Tabs items={TABS} value={tab} onChange={setTab} style={{ marginBottom: 18 }} />

      {tab === "users" && <UsersTab />}
      {tab === "roles" && <RolesTab />}
      {tab === "audit" && <AuditTab />}
      {tab === "config" && <ConfigTab />}
    </div>
  );
}

/* ============== Shared bits ============== */

const cardStyle: React.CSSProperties = {
  background: "#fff",
  border: `1px solid ${tokens.border}`,
  borderRadius: 12,
};

function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
      }}
    >
      <div style={{ fontSize: 16, fontWeight: 100, color: "#16233F" }}>{title}</div>
      {right}
    </div>
  );
}

function userName(u: { firstName?: string | null; lastName?: string | null; email: string }) {
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ");
  return name || u.email;
}

/* ============== Users Tab ============== */

const USERS_KEY = "admin:users";
const ROLES_KEY = "admin:roles";

function UsersTab() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const searchKey = `${USERS_KEY}:${query}:${page}`;
  const fetchUsers = () =>
    adminUsersApi.search({ query: query || undefined, page, size: pageSize });
  const { data } = useBackendData(searchKey, fetchUsers);
  const rows = data?.content ?? [];
  const totalPages = data?.totalPages ?? 1;

  const { data: roles } = useBackendData(ROLES_KEY, () => rolesApi.list({ size: 200 }));
  const roleOptions = roles ?? [];

  const [inviteOpen, setInviteOpen] = useState(false);
  const [manageUser, setManageUser] = useState<AdminUserSummaryDto | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleActive(u: AdminUserSummaryDto) {
    setBusyId(u.id);
    try {
      if (u.active) await adminUsersApi.deactivate(u.id);
      else await adminUsersApi.activate(u.id);
      toast.success(`${userName(u)} ${u.active ? "deactivated" : "activated"}.`);
      await refreshBackendData(searchKey, fetchUsers);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div style={{ marginBottom: 12 }}>
        <MInput
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          placeholder="Search by name or email…"
          style={{ maxWidth: 320 }}
        />
      </div>

      <TableCard
        title="System Users"
        actions={
          <Button variant="success" onClick={() => setInviteOpen(true)} icon={<Plus size={14} />}>
            Invite user
          </Button>
        }
      >
        <Table>
          <THead>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Default Role</Th>
            <Th>Status</Th>
            <Th>Actions</Th>
          </THead>
          <tbody>
            {!data ? (
              <Tr>
                <Td colSpan={5} muted>
                  Loading…
                </Td>
              </Tr>
            ) : rows.length === 0 ? (
              <Tr>
                <Td colSpan={5} muted>
                  No users found.
                </Td>
              </Tr>
            ) : (
              rows.map((u) => (
                <Tr key={u.id} hover>
                  <Td style={{ fontWeight: 300 }}>{userName(u)}</Td>
                  <Td style={{ fontFamily: FONTS.mono, fontSize: 12, color: "#4A5878" }}>
                    {u.email}
                  </Td>
                  <Td>{u.defaultRole || "-"}</Td>
                  <Td>
                    <StatusPill status={u.active ? "Active" : "Inactive"} />
                  </Td>
                  <Td>
                    <button onClick={() => setManageUser(u)} style={linkBtnStyle("#002663")}>
                      Manage roles
                    </button>
                    <span style={{ color: tokens.border, margin: "0 8px" }}>·</span>
                    <button
                      onClick={() => void toggleActive(u)}
                      disabled={busyId === u.id}
                      style={linkBtnStyle(u.active ? "#D92D20" : "#067647")}
                    >
                      {u.active ? "Deactivate" : "Activate"}
                    </button>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
        {totalPages > 1 && (
          <div
            className="flex items-center justify-end gap-2"
            style={{ padding: "10px 16px", borderTop: `1px solid ${tokens.border}` }}
          >
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span style={{ fontSize: 12, color: tokens.textMuted }}>
              Page {page + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </TableCard>

      <InviteUserDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        roleOptions={roleOptions}
        onCreated={() => void refreshBackendData(searchKey, fetchUsers)}
      />

      {manageUser && (
        <ManageUserRolesDialog
          user={manageUser}
          roleOptions={roleOptions}
          onClose={() => setManageUser(null)}
          onChanged={() => void refreshBackendData(searchKey, fetchUsers)}
        />
      )}
    </>
  );
}

function linkBtnStyle(color: string): React.CSSProperties {
  return {
    background: "none",
    border: "none",
    color,
    fontSize: 13,
    fontWeight: 300,
    cursor: "pointer",
    padding: 0,
  };
}

function InviteUserDialog({
  open,
  onClose,
  roleOptions,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  roleOptions: RoleDto[];
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    temporaryPassword: "",
    defaultRole: "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function close() {
    setErr(null);
    setForm({ firstName: "", lastName: "", email: "", temporaryPassword: "", defaultRole: "" });
    onClose();
  }

  async function submit() {
    if (!form.email.trim() || !form.temporaryPassword.trim()) {
      setErr("Email and a temporary password are required.");
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      const result = await adminUsersApi.create({
        email: form.email.trim(),
        temporaryPassword: form.temporaryPassword,
        firstName: form.firstName.trim() || undefined,
        lastName: form.lastName.trim() || undefined,
        defaultRole: form.defaultRole || undefined,
      });
      if (!result) throw new Error("Backend is not reachable right now.");
      toast.success(`Invited ${result.email}.`);
      onCreated();
      close();
    } catch (submitErr) {
      setErr(apiErrorMessage(submitErr, "Something went wrong inviting this user."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Invite User"
      maxWidth={460}
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button variant="success" onClick={() => void submit()} disabled={saving}>
            {saving ? "Sending…" : "Send Invite"}
          </Button>
        </>
      }
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <MField label="First Name">
          <MInput
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
          />
        </MField>
        <MField label="Last Name">
          <MInput
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
          />
        </MField>
      </div>
      <MField label="Email *">
        <MInput
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </MField>
      <MField label="Temporary Password *">
        <MInput
          type="text"
          value={form.temporaryPassword}
          onChange={(e) => setForm({ ...form, temporaryPassword: e.target.value })}
          placeholder="User is forced to change this on first login"
        />
      </MField>
      <MField label="Default Role">
        <MSelect
          value={form.defaultRole}
          onChange={(e) => setForm({ ...form, defaultRole: e.target.value })}
          options={[
            { value: "", label: "None" },
            ...roleOptions.map((r) => ({ value: r.name, label: r.alias || r.name })),
          ]}
        />
      </MField>
      {err && <ErrorBanner message={err} />}
    </Modal>
  );
}

function ManageUserRolesDialog({
  user,
  roleOptions,
  onClose,
  onChanged,
}: {
  user: AdminUserSummaryDto;
  roleOptions: RoleDto[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const detailKey = `admin:user-detail:${user.id}`;
  const { data: detail } = useBackendData<AdminUserDto | undefined>(detailKey, () =>
    adminUsersApi.get(user.id),
  );
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);

  async function toggleRole(role: RoleDto, assigned: boolean) {
    setPendingRoleId(role.id);
    try {
      if (assigned) await adminUsersApi.removeRole(user.id, role.id);
      else await adminUsersApi.assignRole(user.id, role.id);
      await refreshBackendData(detailKey, () => adminUsersApi.get(user.id));
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPendingRoleId(null);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Manage Roles — ${userName(user)}`} maxWidth={420}>
      {!detail ? (
        <div style={{ fontSize: 13, color: tokens.textMuted, padding: "8px 0" }}>Loading…</div>
      ) : roleOptions.length === 0 ? (
        <div style={{ fontSize: 13, color: tokens.textMuted, padding: "8px 0" }}>
          No roles exist yet — create one in Roles &amp; Permissions first.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {roleOptions.map((role) => {
            const assigned = detail.roleIds.includes(role.id);
            return (
              <label
                key={role.id}
                className="flex items-center justify-between"
                style={{
                  padding: "10px 4px",
                  borderBottom: `1px solid ${tokens.border}`,
                  cursor: pendingRoleId ? "default" : "pointer",
                  fontSize: 13,
                  color: "#16233F",
                }}
              >
                <span>
                  {role.alias || role.name}
                  {role.description && (
                    <span style={{ color: tokens.textMuted, fontSize: 12 }}>
                      {" "}
                      — {role.description}
                    </span>
                  )}
                </span>
                <input
                  type="checkbox"
                  checked={assigned}
                  disabled={pendingRoleId === role.id}
                  onChange={() => void toggleRole(role, assigned)}
                />
              </label>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      style={{
        background: "#FEF3F2",
        border: "1px solid #FECDCA",
        color: "#B42318",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 12,
      }}
    >
      {message}
    </div>
  );
}

/* ============== Roles & Permissions Tab ============== */

const ROLE_CARD_COLORS = ["#002663", "#3551A4", "#0F6E56", "#B45309", "#7C3AED", "#DC2626"];
const PERMISSIONS_KEY = "admin:permissions";

function RolesTab() {
  const { data: roles } = useBackendData(ROLES_KEY, () => rolesApi.list({ size: 200 }));
  const { data: permissions } = useBackendData(PERMISSIONS_KEY, () =>
    permissionsApi.list({ size: 200 }),
  );

  const [roleDialog, setRoleDialog] = useState<"new" | RoleDto | null>(null);
  const [permDialogOpen, setPermDialogOpen] = useState(false);
  const [busyCell, setBusyCell] = useState<string | null>(null);

  async function togglePermission(role: RoleDto, perm: PermissionDto, assigned: boolean) {
    const cellKey = `${role.id}:${perm.id}`;
    setBusyCell(cellKey);
    try {
      if (assigned) await rolesApi.removePermission(role.id, perm.id);
      else await rolesApi.assignPermission(role.id, perm.id);
      await refreshBackendData(ROLES_KEY, () => rolesApi.list({ size: 200 }));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusyCell(null);
    }
  }

  async function deletePermission(perm: PermissionDto) {
    try {
      await permissionsApi.remove(perm.id);
      toast.success(`Deleted permission "${perm.name}".`);
      await Promise.all([
        refreshBackendData(PERMISSIONS_KEY, () => permissionsApi.list({ size: 200 })),
        refreshBackendData(ROLES_KEY, () => rolesApi.list({ size: 200 })),
      ]);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  }

  const roleRows = roles ?? [];
  const permRows = permissions ?? [];

  return (
    <>
      <SectionHeader
        title="Roles"
        right={
          <Button variant="success" onClick={() => setRoleDialog("new")} icon={<Plus size={14} />}>
            New role
          </Button>
        }
      />
      {!roles ? (
        <div style={{ fontSize: 13, color: tokens.textMuted, marginBottom: 20 }}>Loading…</div>
      ) : roleRows.length === 0 ? (
        <div style={{ ...cardStyle, padding: 24, textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: tokens.textMuted }}>No roles yet.</div>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 16,
            marginBottom: 20,
          }}
        >
          {roleRows.map((r, i) => (
            <div key={r.id} style={{ ...cardStyle, padding: 20 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: `${ROLE_CARD_COLORS[i % ROLE_CARD_COLORS.length]}1A`,
                      color: ROLE_CARD_COLORS[i % ROLE_CARD_COLORS.length],
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Shield size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 100, color: "#16233F" }}>
                      {r.alias || r.name}
                    </div>
                    <div style={{ fontSize: 12, color: "#5B6A86", marginTop: 2 }}>
                      {r.description || "No description"}
                    </div>
                  </div>
                </div>
                <button onClick={() => setRoleDialog(r)} style={linkBtnStyle("#002663")}>
                  Edit
                </button>
              </div>
              <div style={{ fontSize: 12, color: "#5B6A86", marginTop: 8 }}>
                {r.permissionIds.length} permission{r.permissionIds.length === 1 ? "" : "s"}
                {!r.active && " · Inactive"}
              </div>
            </div>
          ))}
        </div>
      )}

      <SectionHeader
        title="Permission Matrix"
        right={
          <Button
            variant="outline"
            onClick={() => setPermDialogOpen(true)}
            icon={<Plus size={14} />}
          >
            New permission
          </Button>
        }
      />
      {!permissions || !roles ? (
        <div style={{ fontSize: 13, color: tokens.textMuted, marginBottom: 20 }}>Loading…</div>
      ) : permRows.length === 0 ? (
        <div style={{ ...cardStyle, padding: 24, textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: tokens.textMuted }}>
            No permissions defined yet — create one to start building the matrix.
          </div>
        </div>
      ) : roleRows.length === 0 ? (
        <div style={{ ...cardStyle, padding: 24, textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: tokens.textMuted }}>
            Create a role above to assign permissions to it.
          </div>
        </div>
      ) : (
        <TableCard title="Permissions Matrix">
          <Table>
            <THead>
              <Th>Permission</Th>
              {roleRows.map((r) => (
                <Th key={r.id} align="center">
                  {r.alias || r.name}
                </Th>
              ))}
              <Th align="right">Remove</Th>
            </THead>
            <tbody>
              {permRows.map((perm) => (
                <Tr key={perm.id} hover>
                  <Td style={{ fontWeight: 300 }}>
                    {perm.name}
                    {perm.description && (
                      <div style={{ fontSize: 11, color: tokens.textMuted }}>
                        {perm.description}
                      </div>
                    )}
                  </Td>
                  {roleRows.map((role) => {
                    const assigned = role.permissionIds.includes(perm.id);
                    const cellKey = `${role.id}:${perm.id}`;
                    return (
                      <Td key={role.id} align="center">
                        <input
                          type="checkbox"
                          checked={assigned}
                          disabled={busyCell === cellKey}
                          onChange={() => void togglePermission(role, perm, assigned)}
                        />
                      </Td>
                    );
                  })}
                  <Td align="right">
                    <button
                      onClick={() => void deletePermission(perm)}
                      aria-label={`Delete ${perm.name}`}
                      style={{ ...linkBtnStyle("#D92D20"), display: "inline-flex" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableCard>
      )}

      {roleDialog && (
        <RoleDialog
          role={roleDialog === "new" ? null : roleDialog}
          onClose={() => setRoleDialog(null)}
          onSaved={() => void refreshBackendData(ROLES_KEY, () => rolesApi.list({ size: 200 }))}
        />
      )}
      <PermissionDialog
        open={permDialogOpen}
        onClose={() => setPermDialogOpen(false)}
        onSaved={() =>
          void refreshBackendData(PERMISSIONS_KEY, () => permissionsApi.list({ size: 200 }))
        }
      />
    </>
  );
}

function RoleDialog({
  role,
  onClose,
  onSaved,
}: {
  role: RoleDto | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: role?.name ?? "",
    alias: role?.alias ?? "",
    description: role?.description ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!form.name.trim()) {
      setErr("Role name is required.");
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        alias: form.alias.trim() || undefined,
        description: form.description.trim() || undefined,
      };
      const result = role ? await rolesApi.update(role.id, body) : await rolesApi.create(body);
      if (!result) throw new Error("Backend is not reachable right now.");
      toast.success(`Role "${result.alias || result.name}" saved.`);
      onSaved();
      onClose();
    } catch (submitErr) {
      setErr(apiErrorMessage(submitErr, "Something went wrong saving this role."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={role ? "Edit Role" : "New Role"}
      maxWidth={420}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="success" onClick={() => void submit()} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <MField label="Name *">
        <MInput
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value.toUpperCase() })}
          placeholder="e.g. LOAN_OFFICER"
        />
      </MField>
      <MField label="Display Name">
        <MInput
          value={form.alias}
          onChange={(e) => setForm({ ...form, alias: e.target.value })}
          placeholder="e.g. Loan Officer"
        />
      </MField>
      <MField label="Description">
        <MInput
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </MField>
      {err && <ErrorBanner message={err} />}
    </Modal>
  );
}

function PermissionDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function close() {
    setErr(null);
    setForm({ name: "", description: "" });
    onClose();
  }

  async function submit() {
    if (!form.name.trim()) {
      setErr("Permission name is required.");
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      const result = await permissionsApi.create({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
      });
      if (!result) throw new Error("Backend is not reachable right now.");
      toast.success(`Permission "${result.name}" created.`);
      onSaved();
      close();
    } catch (submitErr) {
      setErr(apiErrorMessage(submitErr, "Something went wrong creating this permission."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="New Permission"
      maxWidth={420}
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button variant="success" onClick={() => void submit()} disabled={saving}>
            {saving ? "Saving…" : "Create"}
          </Button>
        </>
      }
    >
      <MField label="Name *">
        <MInput
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. loans.view"
        />
      </MField>
      <MField label="Description">
        <MInput
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </MField>
      {err && <ErrorBanner message={err} />}
    </Modal>
  );
}

/* ============== Audit Log Tab ============== */

function AuditTab() {
  return (
    <>
      <SectionHeader title="Audit Log" />
      <div style={{ ...cardStyle, padding: 48, textAlign: "center" }}>
        <div style={{ fontSize: 14, color: tokens.textMuted }}>
          No audit log endpoint exists on the backend yet — nothing to show here honestly until one
          does.
        </div>
      </div>
    </>
  );
}

/* ============== System Config Tab ============== */

function ConfigTab() {
  const [notif, setNotif] = useState({ email: true, sms: true, daily: false, compliance: true });
  const [sec, setSec] = useState({ twofa: true, timeout: true, ip: false });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "60fr 40fr", gap: 20 }}>
      {/* General */}
      <div style={{ ...cardStyle, padding: 24 }}>
        <div style={{ fontSize: 15, fontWeight: 100, color: "#16233F", marginBottom: 16 }}>
          General Settings
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <CfgField label="Institution Name">
            <MInput defaultValue="Asante Multipurpose Cooperative" />
          </CfgField>
          <CfgField label="Regulatory Body">
            <MInput defaultValue="Bank of Ghana (BoG)" />
          </CfgField>
          <CfgField label="Base Currency">
            <MSelect options={["GHS", "USD", "EUR"]} />
          </CfgField>
          <CfgField label="Financial Year Start">
            <MSelect options={["January", "April", "October"]} />
          </CfgField>
          <CfgField label="Default Branch">
            <MSelect options={["Head Office", "Kumasi", "Takoradi"]} />
          </CfgField>
        </div>
        <div style={{ marginTop: 20 }}>
          <Button variant="success" onClick={() => toast.success("Settings saved")}>
            Save changes
          </Button>
        </div>
      </div>

      <div>
        {/* Notifications */}
        <div style={{ ...cardStyle, padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 100, color: "#16233F", marginBottom: 8 }}>
            Notifications
          </div>
          <ToggleRow
            label="Email alerts for approvals"
            on={notif.email}
            onToggle={() => setNotif({ ...notif, email: !notif.email })}
          />
          <ToggleRow
            label="SMS on loan disbursement"
            on={notif.sms}
            onToggle={() => setNotif({ ...notif, sms: !notif.sms })}
          />
          <ToggleRow
            label="Daily summary email"
            on={notif.daily}
            onToggle={() => setNotif({ ...notif, daily: !notif.daily })}
          />
          <ToggleRow
            label="Compliance reminders"
            on={notif.compliance}
            onToggle={() => setNotif({ ...notif, compliance: !notif.compliance })}
            last
          />
        </div>

        {/* Security */}
        <div style={{ ...cardStyle, padding: 20, marginTop: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 100, color: "#16233F", marginBottom: 8 }}>
            Security
          </div>
          <ToggleRow
            label="Two-factor authentication"
            on={sec.twofa}
            onToggle={() => setSec({ ...sec, twofa: !sec.twofa })}
          />
          <ToggleRow
            label="Session timeout (30 min)"
            on={sec.timeout}
            onToggle={() => setSec({ ...sec, timeout: !sec.timeout })}
          />
          <ToggleRow
            label="IP allowlisting"
            on={sec.ip}
            onToggle={() => setSec({ ...sec, ip: !sec.ip })}
            last
          />
          <button
            onClick={() => toast.info("Change system password")}
            style={{
              marginTop: 14,
              background: "none",
              border: "none",
              color: "#002663",
              fontSize: 13,
              fontWeight: 300,
              textDecoration: "underline",
              cursor: "pointer",
              padding: 0,
            }}
          >
            Change system password
          </button>
        </div>
      </div>
    </div>
  );
}

function CfgField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 300, color: "#16233F" }}>{label}</span>
      {children}
    </label>
  );
}

function ToggleRow({
  label,
  on,
  onToggle,
  last,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
  last?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 0",
        borderBottom: last ? "none" : `1px solid ${tokens.border}`,
      }}
    >
      <span style={{ fontSize: 13, color: "#16233F" }}>{label}</span>
      <button
        onClick={onToggle}
        style={{
          width: 36,
          height: 20,
          borderRadius: 999,
          border: "none",
          background: on ? "#002663" : "#DDE4EF",
          position: "relative",
          cursor: "pointer",
          padding: 0,
          transition: "background 0.15s",
        }}
        aria-pressed={on}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: on ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#fff",
            transition: "left 0.15s",
          }}
        />
      </button>
    </div>
  );
}
