import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { useAuth } from "../hooks/useAuth";
import { ApiRequestError } from "../services/api";
import { createSkillRequest } from "../services/skillRequestService";
import { fetchCategories, fetchPlatforms } from "../services/skillService";
import { Lookup } from "../types";

export function NewSkillRequestPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [platforms, setPlatforms] = useState<Lookup[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [hasBudget, setHasBudget] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetCurrency, setBudgetCurrency] = useState<"USD" | "IRT">("USD");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchPlatforms().then((list) => {
      setPlatforms(list);
      if (list[0]) setPlatformId(list[0].id);
    });
    fetchCategories().then((list) => {
      setCategories(list);
      if (list[0]) setCategoryId(list[0].id);
    });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      navigate("/login");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const request = await createSkillRequest(
        {
          title,
          description,
          platformId,
          categoryId,
          suggestedBudgetAmount: hasBudget ? Number(budgetAmount) : undefined,
          suggestedBudgetCurrency: hasBudget ? budgetCurrency : undefined,
        },
        token
      );
      navigate(`/requests/${request.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to create request");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <h1 className="mb-4 text-xl font-semibold">Request a Skill</h1>
        {error && (
          <div className="mb-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />

          <div className="flex flex-col gap-1">
            <label htmlFor="description" className="text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              id="description"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select label="Platform" value={platformId} onChange={(e) => setPlatformId(e.target.value)}>
              {platforms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="hasBudget"
              type="checkbox"
              checked={hasBudget}
              onChange={(e) => setHasBudget(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600"
            />
            <label htmlFor="hasBudget" className="text-sm text-gray-700">
              Suggest a budget (optional — not binding)
            </label>
          </div>

          {hasBudget && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Suggested budget"
                type="number"
                min="0"
                step="0.01"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
              />
              <Select
                label="Currency"
                value={budgetCurrency}
                onChange={(e) => setBudgetCurrency(e.target.value as "USD" | "IRT")}
              >
                <option value="USD">USD ($)</option>
                <option value="IRT">Iranian Toman (IRT)</option>
              </Select>
            </div>
          )}

          <Button type="submit" isLoading={isSubmitting}>
            Post Request
          </Button>
        </form>
      </Card>
    </div>
  );
}
