import { prisma } from '../../lib/prisma';
import { env } from '../../config/env';

const WINDOW_DAYS = 90;
const RISK_RATE_THRESHOLD = 0.3;    // 30% damage rate
const RISK_COUNT_THRESHOLD = 2;     // OR: 2+ damage reports regardless of rate

export interface MaintenanceSuggestion {
  variantId: string;
  sku: string;
  productName: string;
  damageRate: number;          // 0–1
  damageRatePct: string;       // "34.5%"
  damagedCount: number;
  totalReturns: number;
  riskLevel: 'HIGH' | 'MEDIUM';
  recommendation: string;
}

/**
 * Layer 1 — rule-based risk scoring.
 *
 * For each ProductVariant that has at least one Return in the trailing
 * WINDOW_DAYS days, compute:
 *   damageRate = (returns with damage or repair) / totalReturns
 *
 * Flag as HIGH risk if:
 *   - damageRate > RISK_RATE_THRESHOLD (30%), or
 *   - damagedCount >= RISK_COUNT_THRESHOLD (repeat offenders matter even at low volume)
 *
 * Returns sorted by damageRate descending.
 */
export async function getMaintenanceSuggestions(): Promise<MaintenanceSuggestion[]> {
  const windowStart = new Date();
  windowStart.setDate(windowStart.getDate() - WINDOW_DAYS);

  // Aggregate per variant: total returns + damaged returns in window
  const stats = await prisma.return.groupBy({
    by: ['orderId'],
    where: { actualReturnDate: { gte: windowStart } },
    _count: { id: true },
  });

  if (!stats.length) return [];

  // Fetch raw Return records with order → lines → variant info
  const returns = await prisma.return.findMany({
    where: { actualReturnDate: { gte: windowStart } },
    include: {
      order: {
        include: {
          lines: {
            include: {
              variant: {
                include: { product: { select: { id: true, name: true } } },
              },
            },
          },
        },
      },
    },
  });

  // Aggregate per variant
  const variantMap = new Map<string, {
    sku: string;
    productName: string;
    total: number;
    damaged: number;
  }>();

  for (const ret of returns) {
    for (const line of ret.order.lines) {
      const v = line.variant;
      const key = v.id;
      if (!variantMap.has(key)) {
        variantMap.set(key, { sku: v.sku, productName: v.product.name, total: 0, damaged: 0 });
      }
      const entry = variantMap.get(key)!;
      entry.total += 1;
      if (ret.damageReported || ret.repairStatus !== 'NOT_REQUIRED') {
        entry.damaged += 1;
      }
    }
  }

  const flagged: MaintenanceSuggestion[] = [];

  for (const [variantId, data] of variantMap.entries()) {
    if (data.total === 0) continue;
    const rate = data.damaged / data.total;
    const isHigh = rate > RISK_RATE_THRESHOLD || data.damaged >= RISK_COUNT_THRESHOLD;
    const isMedium = !isHigh && (rate > 0.1 || data.damaged >= 1);

    if (!isHigh && !isMedium) continue;

    const riskLevel: 'HIGH' | 'MEDIUM' = isHigh ? 'HIGH' : 'MEDIUM';
    const recommendation = buildRecommendation(data.damaged, data.total, rate, riskLevel);

    flagged.push({
      variantId,
      sku: data.sku,
      productName: data.productName,
      damageRate: parseFloat(rate.toFixed(4)),
      damageRatePct: `${(rate * 100).toFixed(1)}%`,
      damagedCount: data.damaged,
      totalReturns: data.total,
      riskLevel,
      recommendation,
    });
  }

  // Sort: HIGH first, then by damageRate desc
  flagged.sort((a, b) => {
    if (a.riskLevel !== b.riskLevel) return a.riskLevel === 'HIGH' ? -1 : 1;
    return b.damageRate - a.damageRate;
  });

  // Optional Layer 2: LLM narrative for top-5 high-risk items
  if (env.ANTHROPIC_API_KEY && flagged.length > 0) {
    await enrichWithLLMNarrative(flagged.slice(0, 5));
  }

  return flagged;
}

function buildRecommendation(
  damaged: number,
  total: number,
  rate: number,
  risk: 'HIGH' | 'MEDIUM',
): string {
  if (risk === 'HIGH') {
    if (damaged >= RISK_COUNT_THRESHOLD && rate > RISK_RATE_THRESHOLD) {
      return `⚠️ High risk — ${damaged} damage reports in last ${WINDOW_DAYS} days (${(rate * 100).toFixed(0)}% rate). Inspect and service before next rental.`;
    }
    if (rate > RISK_RATE_THRESHOLD) {
      return `⚠️ High damage rate (${(rate * 100).toFixed(0)}% of ${total} returns). Schedule preventive maintenance.`;
    }
    return `⚠️ Repeat damage reports (${damaged} in last ${WINDOW_DAYS} days). Pull unit for inspection before next rental.`;
  }
  return `ℹ️ Monitor — ${damaged} damage report${damaged > 1 ? 's' : ''} in last ${WINDOW_DAYS} days. Inspect at next return.`;
}

/**
 * Optional Layer 2 — LLM narrative via Anthropic Claude.
 * Mutates the passed suggestions in-place.
 * On any failure (no key, network, rate limit) — falls back silently; template strings remain.
 */
async function enrichWithLLMNarrative(suggestions: MaintenanceSuggestion[]): Promise<void> {
  try {
    // Dynamic import — only executed if ANTHROPIC_API_KEY is set
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Anthropic = require('@anthropic-ai/sdk');
    const client = new Anthropic.default({ apiKey: env.ANTHROPIC_API_KEY });

    const statsText = suggestions
      .map((s) => `${s.productName} (SKU: ${s.sku}): ${s.damagedCount} damage reports / ${s.totalReturns} returns = ${s.damageRatePct} damage rate`)
      .join('\n');

    const message = await client.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 400,
      messages: [{
        role: 'user',
        content: `You are a maintenance advisor for a rental equipment company. Given these product damage statistics from the last 90 days, write a concise one-sentence admin recommendation for each item. Be practical and specific.\n\n${statsText}\n\nRespond with one line per item in the format: "SKU: recommendation"`,
      }],
    });

    const text = (message.content[0] as { text: string }).text;
    const lines = text.split('\n').filter((l: string) => l.trim());

    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const sku = line.slice(0, colonIdx).trim();
      const rec = line.slice(colonIdx + 1).trim();
      const match = suggestions.find((s) => s.sku === sku);
      if (match && rec) match.recommendation = rec;
    }
  } catch {
    // Non-critical — template recommendations remain unchanged
  }
}
