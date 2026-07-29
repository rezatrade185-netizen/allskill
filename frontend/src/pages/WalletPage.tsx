import { FormEvent, useEffect, useState } from "react";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { useAuth } from "../hooks/useAuth";
import {
  fetchMyWithdrawals,
  fetchWallet,
  fetchWalletTransactions,
  requestWithdrawal,
} from "../services/walletService";
import { Wallet, WalletTransaction, Withdrawal } from "../types";

function formatAmount(amount: number, currency: string): string {
  return currency === "USD" ? `$${amount.toFixed(2)}` : `${amount.toLocaleString()} IRT`;
}

export function WalletPage() {
  const { token } = useAuth();

  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"USD" | "IRT">("USD");
  const [destination, setDestination] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function loadAll() {
    if (!token) return;
    Promise.all([fetchWallet(token), fetchWalletTransactions(token), fetchMyWithdrawals(token)])
      .then(([walletData, txData, withdrawalsData]) => {
        setWallet(walletData);
        setTransactions(txData.transactions);
        setWithdrawals(withdrawalsData);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(loadAll, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setFormError(null);
    setFormSuccess(null);
    setIsSubmitting(true);
    try {
      await requestWithdrawal(Number(amount), currency, destination, token);
      setFormSuccess("Withdrawal request submitted and is now pending review.");
      setAmount("");
      setDestination("");
      loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Withdrawal request failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || !wallet) {
    return <p className="text-center text-sm text-gray-500">Loading wallet…</p>;
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-xl font-semibold text-gray-900">Wallet</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(["usd", "irt"] as const).map((cur) => (
          <Card key={cur}>
            <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">{cur}</h2>
            <dl className="flex flex-col gap-1 text-sm text-gray-700">
              <div className="flex justify-between">
                <dt>Pending</dt>
                <dd>{formatAmount(wallet[cur].pending, cur.toUpperCase())}</dd>
              </div>
              <div className="flex justify-between font-medium text-brand-700">
                <dt>Available</dt>
                <dd>{formatAmount(wallet[cur].available, cur.toUpperCase())}</dd>
              </div>
              <div className="flex justify-between text-gray-500">
                <dt>Total Earnings</dt>
                <dd>{formatAmount(wallet[cur].totalEarnings, cur.toUpperCase())}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-gray-900">Request a withdrawal</h2>
        {formError && (
          <div className="mb-3">
            <Alert variant="error">{formError}</Alert>
          </div>
        )}
        {formSuccess && (
          <div className="mb-3">
            <Alert variant="success">{formSuccess}</Alert>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Amount"
              type="number"
              min="0"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <Select
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "USD" | "IRT")}
          >
            <option value="USD">USD</option>
            <option value="IRT">IRT</option>
          </Select>
          <div className="flex-[2]">
            <Input
              label="Wallet address / bank info"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
          <Button type="submit" isLoading={isSubmitting}>
            Request
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Withdrawal requests</h2>
        {withdrawals.length === 0 ? (
          <p className="text-sm text-gray-500">No withdrawal requests yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {withdrawals.map((w) => (
              <li key={w.id} className="flex items-center justify-between py-2">
                <span>{formatAmount(w.amount, w.currency)}</span>
                <span className="text-gray-400">{w.destination}</span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-700">
                  {w.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Transaction history</h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-gray-500">No transactions yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2">
                <span className="text-gray-600">{t.description ?? t.type}</span>
                <span className={t.amount < 0 ? "text-red-600" : "text-green-600"}>
                  {t.amount < 0 ? "-" : "+"}
                  {formatAmount(Math.abs(t.amount), t.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
