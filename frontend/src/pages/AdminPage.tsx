import { useEffect, useState } from "react";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { useAuth } from "../hooks/useAuth";
import * as adminApi from "../services/adminService";
import {
  AdminDuplicateFlag,
  AdminSkill,
  AdminUser,
  AdminWithdrawal,
  CatalogEntry,
  MarketplaceStats,
} from "../types";

type Tab = "stats" | "users" | "skills" | "duplicates" | "withdrawals" | "catalog";

const TABS: { key: Tab; label: string }[] = [
  { key: "stats", label: "Stats" },
  { key: "users", label: "Users" },
  { key: "skills", label: "Skills" },
  { key: "duplicates", label: "Duplicate Queue" },
  { key: "withdrawals", label: "Withdrawals" },
  { key: "catalog", label: "Categories & Platforms" },
];

function formatMoney(amount: number, currency: string): string {
  return currency === "USD" ? `$${amount.toFixed(2)}` : `${amount.toLocaleString()} IRT`;
}

export function AdminPage() {
  const { user, token } = useAuth();
  const [tab, setTab] = useState<Tab>("stats");

  if (!user?.isAdmin || !token) {
    return <Alert variant="error">Administrator access required.</Alert>;
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <h1 className="text-xl font-semibold text-gray-900">Admin Panel</h1>

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              tab === t.key ? "bg-brand-600 text-white" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "stats" && <StatsTab token={token} />}
      {tab === "users" && <UsersTab token={token} />}
      {tab === "skills" && <SkillsTab token={token} />}
      {tab === "duplicates" && <DuplicatesTab token={token} />}
      {tab === "withdrawals" && <WithdrawalsTab token={token} />}
      {tab === "catalog" && <CatalogTab token={token} />}
    </div>
  );
}

function StatsTab({ token }: { token: string }) {
  const [stats, setStats] = useState<MarketplaceStats | null>(null);

  useEffect(() => {
    adminApi.fetchStats(token).then(setStats);
  }, [token]);

  if (!stats) return <p className="text-sm text-gray-500">Loading…</p>;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <Card>
        <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
        <p className="text-sm text-gray-500">Users</p>
      </Card>
      <Card>
        <p className="text-2xl font-bold text-gray-900">{stats.publishedSkills}</p>
        <p className="text-sm text-gray-500">Published Skills ({stats.totalSkills} total)</p>
      </Card>
      <Card>
        <p className="text-2xl font-bold text-gray-900">{stats.totalPurchases}</p>
        <p className="text-sm text-gray-500">Purchases</p>
      </Card>
      <Card>
        <p className="text-2xl font-bold text-gray-900">{stats.pendingWithdrawals}</p>
        <p className="text-sm text-gray-500">Pending Withdrawals</p>
      </Card>
      <Card className="col-span-2">
        <p className="text-sm font-semibold text-gray-900">Revenue</p>
        <p className="text-sm text-gray-600">
          {formatMoney(stats.totalRevenue.usd, "USD")} · {formatMoney(stats.totalRevenue.irt, "IRT")}
        </p>
      </Card>
      <Card className="col-span-2">
        <p className="text-sm font-semibold text-gray-900">Commission Collected</p>
        <p className="text-sm text-gray-600">
          {formatMoney(stats.totalCommission.usd, "USD")} · {formatMoney(stats.totalCommission.irt, "IRT")}
        </p>
      </Card>
    </div>
  );
}

function UsersTab({ token }: { token: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");

  function load() {
    adminApi.fetchAdminUsers(token, 1, search || undefined).then((r) => setUsers(r.users));
  }
  useEffect(load, [token, search]);

  async function toggle(u: AdminUser) {
    if (u.isDeactivated) {
      await adminApi.reactivateUser(u.id, token);
    } else {
      await adminApi.deactivateUser(u.id, token);
    }
    load();
  }

  return (
    <div className="flex flex-col gap-4">
      <Input label="Search" placeholder="username or email" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-500">
              <th className="py-2">Username</th>
              <th>Email</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-gray-50">
                <td className="py-2">
                  @{u.username} {u.isAdmin && <span className="text-xs text-brand-600">(admin)</span>}
                </td>
                <td className="text-gray-500">{u.email}</td>
                <td>{u.isDeactivated ? "Deactivated" : "Active"}</td>
                <td className="text-right">
                  <Button variant="ghost" onClick={() => toggle(u)}>
                    {u.isDeactivated ? "Reactivate" : "Deactivate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function SkillsTab({ token }: { token: string }) {
  const [skills, setSkills] = useState<AdminSkill[]>([]);
  const [search, setSearch] = useState("");

  function load() {
    adminApi.fetchAdminSkills(token, 1, search || undefined).then((r) => setSkills(r.skills));
  }
  useEffect(load, [token, search]);

  async function togglePublish(s: AdminSkill) {
    if (s.status === "published") {
      await adminApi.adminUnpublishSkill(s.id, token);
    } else {
      await adminApi.adminRepublishSkill(s.id, token);
    }
    load();
  }

  async function remove(s: AdminSkill) {
    await adminApi.adminDeleteSkill(s.id, token);
    load();
  }

  return (
    <div className="flex flex-col gap-4">
      <Input label="Search" placeholder="title" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-500">
              <th className="py-2">Title</th>
              <th>Creator</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {skills.map((s) => (
              <tr key={s.id} className="border-b border-gray-50">
                <td className="py-2">{s.title}</td>
                <td className="text-gray-500">@{s.creatorUsername}</td>
                <td>{s.isDeleted ? "Deleted" : s.status}</td>
                <td className="flex justify-end gap-2 py-1">
                  {!s.isDeleted && (
                    <>
                      <Button variant="ghost" onClick={() => togglePublish(s)}>
                        {s.status === "published" ? "Unpublish" : "Republish"}
                      </Button>
                      <Button variant="danger" onClick={() => remove(s)}>
                        Delete
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function DuplicatesTab({ token }: { token: string }) {
  const [flags, setFlags] = useState<AdminDuplicateFlag[]>([]);

  function load() {
    adminApi.fetchDuplicateFlags(token).then(setFlags);
  }
  useEffect(load, [token]);

  async function resolve(id: string, status: "reviewed_ok" | "reviewed_duplicate") {
    await adminApi.resolveDuplicateFlag(id, status, token);
    load();
  }

  if (flags.length === 0) {
    return <p className="text-sm text-gray-500">No pending duplicate flags.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {flags.map((f) => (
        <Card key={f.id}>
          <p className="text-sm text-gray-700">
            <strong>{f.skillTitle}</strong> is {(f.similarityScore * 100).toFixed(0)}% similar to{" "}
            <strong>{f.similarSkillTitle}</strong>
          </p>
          <div className="mt-2 flex gap-2">
            <Button variant="secondary" onClick={() => resolve(f.id, "reviewed_ok")}>
              Not a duplicate
            </Button>
            <Button variant="danger" onClick={() => resolve(f.id, "reviewed_duplicate")}>
              Confirm duplicate
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function WithdrawalsTab({ token }: { token: string }) {
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawal[]>([]);

  function load() {
    adminApi.fetchAdminWithdrawals(token).then(setWithdrawals);
  }
  useEffect(load, [token]);

  async function update(id: string, status: "approved" | "rejected" | "paid") {
    await adminApi.adminUpdateWithdrawal(id, status, token);
    load();
  }

  if (withdrawals.length === 0) {
    return <p className="text-sm text-gray-500">No withdrawal requests.</p>;
  }

  return (
    <Card>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-left text-gray-500">
            <th className="py-2">User</th>
            <th>Amount</th>
            <th>Destination</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {withdrawals.map((w) => (
            <tr key={w.id} className="border-b border-gray-50">
              <td className="py-2">@{w.username}</td>
              <td>{formatMoney(w.amount, w.currency)}</td>
              <td className="text-gray-500">{w.destination}</td>
              <td className="capitalize">{w.status}</td>
              <td className="flex justify-end gap-2 py-1">
                {w.status === "pending" && (
                  <>
                    <Button variant="secondary" onClick={() => update(w.id, "approved")}>
                      Approve
                    </Button>
                    <Button variant="danger" onClick={() => update(w.id, "rejected")}>
                      Reject
                    </Button>
                  </>
                )}
                {w.status === "approved" && (
                  <Button variant="secondary" onClick={() => update(w.id, "paid")}>
                    Mark Paid
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function CatalogTab({ token }: { token: string }) {
  const [categories, setCategories] = useState<CatalogEntry[]>([]);
  const [platforms, setPlatforms] = useState<CatalogEntry[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [newPlatform, setNewPlatform] = useState("");
  const [error, setError] = useState<string | null>(null);

  function load() {
    adminApi.fetchAdminCategories(token).then(setCategories);
    adminApi.fetchAdminPlatforms(token).then(setPlatforms);
  }
  useEffect(load, [token]);

  async function addCategory() {
    setError(null);
    try {
      await adminApi.createAdminCategory(newCategory, token);
      setNewCategory("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add category");
    }
  }

  async function addPlatform() {
    setError(null);
    try {
      await adminApi.createAdminPlatform(newPlatform, token);
      setNewPlatform("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add platform");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {error && (
        <div className="sm:col-span-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Categories</h2>
        <ul className="mb-3 flex flex-col divide-y divide-gray-100 text-sm">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2">
              <span>{c.name}</span>
              <Button
                variant="ghost"
                onClick={() => adminApi.setAdminCategoryActive(c.id, !c.is_active, token).then(load)}
              >
                {c.is_active ? "Deactivate" : "Activate"}
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category name"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <Button onClick={addCategory}>Add</Button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Platforms</h2>
        <ul className="mb-3 flex flex-col divide-y divide-gray-100 text-sm">
          {platforms.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2">
              <span>{p.name}</span>
              <Button
                variant="ghost"
                onClick={() => adminApi.setAdminPlatformActive(p.id, !p.is_active, token).then(load)}
              >
                {p.is_active ? "Deactivate" : "Activate"}
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input
            value={newPlatform}
            onChange={(e) => setNewPlatform(e.target.value)}
            placeholder="New platform name"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <Button onClick={addPlatform}>Add</Button>
        </div>
      </Card>
    </div>
  );
}
