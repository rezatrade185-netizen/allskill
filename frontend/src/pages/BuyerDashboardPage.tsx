import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/Card";
import { StarRating } from "../components/StarRating";
import { useAuth } from "../hooks/useAuth";
import { fetchBuyerDashboard } from "../services/dashboardService";
import { BuyerDashboard } from "../types";

function formatAmount(amount: number, currency: string): string {
  return currency === "USD" ? `$${amount.toFixed(2)}` : `${amount.toLocaleString()} IRT`;
}

export function BuyerDashboardPage() {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState<BuyerDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetchBuyerDashboard(token)
      .then(setDashboard)
      .finally(() => setIsLoading(false));
  }, [token]);

  if (isLoading || !dashboard) {
    return <p className="text-center text-sm text-gray-500">Loading dashboard…</p>;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Buyer Dashboard</h1>
        <Link to="/dashboard/creator" className="text-sm text-brand-600 hover:underline">
          View Creator Dashboard →
        </Link>
      </div>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-gray-900">Purchased Skills</h2>
        {dashboard.purchasedSkills.length === 0 ? (
          <p className="text-sm text-gray-500">You haven't purchased any Skills yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {dashboard.purchasedSkills.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <Link to={`/skills/${p.skillId}`} className="text-brand-600 hover:underline">
                  {p.skillTitle}
                </Link>
                <span className="text-gray-500">
                  {formatAmount(p.salePriceAmount, p.salePriceCurrency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-gray-900">Free Downloads</h2>
        {dashboard.freeDownloads.length === 0 ? (
          <p className="text-sm text-gray-500">No free Skills downloaded yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {dashboard.freeDownloads.map((d) => (
              <li key={d.skillId} className="py-2">
                <Link to={`/skills/${d.skillId}`} className="text-brand-600 hover:underline">
                  {d.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-gray-900">Your Reviews</h2>
        {dashboard.reviews.length === 0 ? (
          <p className="text-sm text-gray-500">You haven't written any reviews yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {dashboard.reviews.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <StarRating value={r.rating} size="sm" />
                <span className="text-gray-500">{r.comment}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-gray-900">Following</h2>
        {dashboard.followingCreators.length === 0 ? (
          <p className="text-sm text-gray-500">You're not following any creators yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-3 text-sm">
            {dashboard.followingCreators.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/creators/${c.username}`}
                  className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 hover:bg-gray-200"
                >
                  @{c.username}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
