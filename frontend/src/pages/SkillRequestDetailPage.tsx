import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { useAuth } from "../hooks/useAuth";
import { closeSkillRequest, fetchSkillRequest } from "../services/skillRequestService";
import { SkillRequest } from "../types";

const statusBadgeClasses: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  fulfilled: "bg-blue-100 text-blue-700",
  closed: "bg-gray-100 text-gray-600",
};

export function SkillRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();

  const [request, setRequest] = useState<SkillRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  function load() {
    if (!id) return;
    fetchSkillRequest(id)
      .then(setRequest)
      .catch(() => setError("Skill Request not found."))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [id]);

  async function handleClose() {
    if (!request || !token) return;
    setIsClosing(true);
    try {
      const updated = await closeSkillRequest(request.id, token);
      setRequest(updated);
    } finally {
      setIsClosing(false);
    }
  }

  if (isLoading) {
    return <p className="text-center text-sm text-gray-500">Loading…</p>;
  }
  if (error || !request) {
    return <Alert variant="error">{error ?? "Skill Request not found."}</Alert>;
  }

  const isRequester = user?.username === request.requester.username;

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{request.title}</h1>
            <p className="text-sm text-gray-500">
              {request.platform.name} · {request.category.name} · requested by{" "}
              <Link to={`/creators/${request.requester.username}`} className="text-brand-600 hover:underline">
                @{request.requester.username}
              </Link>
            </p>
          </div>
          <span
            className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusBadgeClasses[request.status]}`}
          >
            {request.status}
          </span>
        </div>

        <p className="whitespace-pre-wrap text-gray-700">{request.description}</p>

        {request.suggestedBudgetAmount !== null && (
          <p className="text-sm text-gray-600">
            Suggested budget (not binding):{" "}
            <span className="font-medium">
              {request.suggestedBudgetCurrency === "USD"
                ? `$${request.suggestedBudgetAmount.toFixed(2)}`
                : `${request.suggestedBudgetAmount.toLocaleString()} IRT`}
            </span>
          </p>
        )}

        <div>
          <h2 className="mb-2 text-sm font-semibold text-gray-900">Fulfilling Skills</h2>
          {request.fulfillingSkills.length === 0 ? (
            <p className="text-sm text-gray-500">No Skill has fulfilled this request yet.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {request.fulfillingSkills.map((s) => (
                <li key={s.id}>
                  <Link to={`/skills/${s.id}`} className="text-brand-600 hover:underline">
                    {s.title}
                  </Link>{" "}
                  <span className="text-gray-400">by @{s.creatorUsername}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex gap-3">
          <Link to={`/skills/new?fulfills=${request.id}`}>
            <Button variant="secondary">Publish a Skill for this request</Button>
          </Link>
          {isRequester && request.status === "open" && (
            <Button variant="ghost" onClick={handleClose} isLoading={isClosing}>
              Close request
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
