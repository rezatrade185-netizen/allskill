import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/Card";
import { useAuth } from "../hooks/useAuth";
import { fetchCreatorDashboard } from "../services/dashboardService";
import { CreatorDashboard } from "../types";

function formatAmount(amount: number, currency: string): string {
  return currency === "USD" ? `$${amount.toFixed(2)}` : `${amount.toLocaleString()} IRT`;
}

export function CreatorDashboardPage() {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState<CreatorDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetchCreatorDashboard(token)
      .then(setDashboard)
      .finally(() => setIsLoading(false));
  }, [token]);

  if (isLoading || !dashboard) {
    return <p className="text-center text-sm text-gray-500">Loading dashboard…</p>;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Creator Dashboard</h1>
        <Link to="/dashboard/buyer" className="text-sm text-brand-600 hover:underline">
          View Buyer Dashboard →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <p className="text-2xl font-bold text-gray-900">{dashboard.skills.published}</p>
          <p className="text-sm text-gray-500">Published</p>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-gray-900">{dashboard.skills.draft}</p>
          <p className="text-sm text-gray-500">Unpublished</p>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-gray-900">{dashboard.totalDownloads}</p>
          <p className="text-sm text-gray-500">Downloads</p>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-gray-900">{dashboard.totalSales}</p>
          <p className="text-sm text-gray-500">Sales</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">USD Wallet</h2>
          <dl className="flex flex-col gap-1 text-sm text-gray-700">
            <div className="flex justify-between">
              <dt>Available</dt>
              <dd className="font-medium text-brand-700">
                {formatAmount(dashboard.wallet.usd.available, "USD")}
              </dd>
            </div>
            <div className="flex justify-between text-gray-500">
              <dt>Total Earnings</dt>
              <dd>{formatAmount(dashboard.wallet.usd.totalEarnings, "USD")}</dd>
            </div>
          </dl>
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">IRT Wallet</h2>
          <dl className="flex flex-col gap-1 text-sm text-gray-700">
            <div className="flex justify-between">
              <dt>Available</dt>
              <dd className="font-medium text-brand-700">
                {formatAmount(dashboard.wallet.irt.available, "IRT")}
              </dd>
            </div>
            <div className="flex justify-between text-gray-500">
              <dt>Total Earnings</dt>
              <dd>{formatAmount(dashboard.wallet.irt.totalEarnings, "IRT")}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Recent Orders</h2>
          <Link to="/wallet" className="text-xs text-brand-600 hover:underline">
            Manage wallet & withdrawals →
          </Link>
        </div>
        {dashboard.recentOrders.length === 0 ? (
          <p className="text-sm text-gray-500">No sales yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {dashboard.recentOrders.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-2">
                <span className="text-gray-700">{o.skillTitle}</span>
                <span className="text-green-600">
                  +{formatAmount(o.netEarningsAmount, o.salePriceCurrency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
