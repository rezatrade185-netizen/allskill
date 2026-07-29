import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Select } from "../components/Select";
import { fetchSkillRequests } from "../services/skillRequestService";
import { fetchCategories, fetchPlatforms } from "../services/skillService";
import { Lookup, SkillRequest } from "../types";

const statusBadgeClasses: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  fulfilled: "bg-blue-100 text-blue-700",
  closed: "bg-gray-100 text-gray-600",
};

export function SkillRequestsPage() {
  const [requests, setRequests] = useState<SkillRequest[]>([]);
  const [platforms, setPlatforms] = useState<Lookup[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);

  const [status, setStatus] = useState<"" | "open" | "fulfilled" | "closed">("open");
  const [platform, setPlatform] = useState("");
  const [category, setCategory] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPlatforms().then(setPlatforms).catch(() => undefined);
    fetchCategories().then(setCategories).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchSkillRequests({
      status: status || undefined,
      platform: platform || undefined,
      category: category || undefined,
      pageSize: 30,
    })
      .then((result) => {
        if (!cancelled) setRequests(result.requests);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load Skill Requests");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, platform, category]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Skill Requests</h1>
          <p className="text-sm text-gray-500">Ask for a Skill that doesn't exist yet.</p>
        </div>
        <Link to="/requests/new">
          <Button>New Request</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="closed">Closed</option>
        </Select>
        <Select label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
          <option value="">All platforms</option>
          {platforms.map((p) => (
            <option key={p.id} value={p.slug}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading…</p>
      ) : requests.length === 0 ? (
        <p className="text-center text-sm text-gray-500">No Skill Requests match your filters.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {requests.map((r) => (
            <Link key={r.id} to={`/requests/${r.id}`}>
              <Card className="transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">{r.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">{r.description}</p>
                    <p className="mt-2 text-xs text-gray-400">
                      {r.platform.name} · {r.category.name} · by @{r.requester.username}
                      {r.suggestedBudgetAmount !== null && (
                        <>
                          {" "}
                          · suggested{" "}
                          {r.suggestedBudgetCurrency === "USD"
                            ? `$${r.suggestedBudgetAmount.toFixed(2)}`
                            : `${r.suggestedBudgetAmount.toLocaleString()} IRT`}
                        </>
                      )}
                    </p>
                  </div>
                  <span
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusBadgeClasses[r.status]}`}
                  >
                    {r.status}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
