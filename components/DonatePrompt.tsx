"use client";

import { useState } from "react";
import { cryptoAddresses } from "@/lib/donations";

export default function DonatePrompt() {
  const [symbol, setSymbol] = useState(cryptoAddresses[0].symbol);
  const wallet = cryptoAddresses.find((item) => item.symbol === symbol) ?? cryptoAddresses[0];
  const [feedback, setFeedback] = useState<{ symbol: string; message: string } | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(wallet.address);
      setFeedback({ symbol, message: `${symbol} address copied.` });
    } catch {
      setFeedback({ symbol, message: "Select the address above to copy it manually." });
    }
  }

  return (
    <section id="support" className="scroll-mt-24 border-t border-[var(--border)] pt-8">
      <div className="flex items-start gap-4">
        <svg
          viewBox="0 0 13 12"
          shapeRendering="crispEdges"
          aria-hidden
          className="mt-1 size-9 shrink-0 motion-safe:transition-transform hover:scale-110"
        >
          <path
            fill="#f35c77"
            d="M2 1h3v1h1v1h1V2h1V1h3v1h1v1h1v3h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5v-1H4V9H3V8H2V7H1V6H0V3h1V2h1z"
          />
          <path fill="#fff" d="M2 3h2v1H3v1H2z" />
        </svg>
        <div>
          <h2 className="text-xl font-bold tracking-tight">Support Bitlyst</h2>
          <p className="mt-1 text-pretty leading-relaxed text-[var(--muted)]">
            Saved you a debugging session? Send the article to a friend who’s still staring at the same bug.
          </p>
        </div>
      </div>
      <details className="mt-3 sm:ml-[3.25rem]">
        <summary className="cursor-pointer py-2 text-sm font-medium text-[var(--accent)]">Leave a crypto tip</summary>
        <div className="space-y-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
          <label className="block text-sm font-medium">
            Currency
            <select
              className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base"
              value={symbol}
              onChange={(event) => {
                setSymbol(event.target.value);
                setFeedback(null);
              }}
            >
              {cryptoAddresses.map((item) => (
                <option key={item.symbol} value={item.symbol}>
                  {item.name} ({item.symbol})
                </option>
              ))}
            </select>
          </label>
          <div>
            <p className="text-sm font-medium">{symbol} wallet address</p>
            <p className="mt-1 select-all break-all font-mono text-sm">{wallet.address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="primary-action" onClick={copy}>
              Copy {symbol} address
            </button>
            <span role="status" className="text-sm text-[var(--muted)]">
              {feedback?.symbol === symbol && feedback.message}
            </span>
          </div>
        </div>
      </details>
    </section>
  );
}
