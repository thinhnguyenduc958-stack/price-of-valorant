import {
  RP_COST_PER_LEVEL,
  RP_COST_PER_VARIANT,
  type CombinedOptimizationResult,
  type OptimizationResult,
  type PackageLineItem,
  type RpInputMode,
  type RpOptimizationResult,
  type RpPackage,
  type RpPackageLineItem,
  type VpPackage,
} from '../types/pricing';

/** Maximum number of scaled units allowed in a single DP table (~12 MB worst case, < 20ms). */
const MAX_DP_STATES = 1_000_000;

interface BundleInput<T> {
  raw: T;
  amount: number; // positive integer (e.g. VP or RP received)
  cost: number; // positive integer (e.g. VND or VP spent)
}

interface ScaledBundle<T> {
  raw: T;
  amount: number;
  samount: number; // amount / gcdAmount
  cost: number;
  scost: number; // cost / gcdCost
}

interface BundleSolutionItem<T> {
  raw: T;
  quantity: bigint;
  subtotalCost: bigint;
  totalAmount: bigint;
}

interface BundleSolution<T> {
  totalCost: bigint;
  totalAmountReceived: bigint;
  leftoverAmount: bigint;
  totalPackageCount: bigint;
  items: BundleSolutionItem<T>[];
  isApproximate: boolean;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function ceilDivBig(a: bigint, b: bigint): bigint {
  if (a <= 0n) return 0n;
  return (a + b - 1n) / b;
}

interface DpSolution {
  bestCostScaled: number;
  bestAmountScaled: number;
  bestCount: number;
  counts: number[];
}

/**
 * Exact unbounded knapsack DP over scaled unit amounts.
 * Minimizes lexicographically:
 *   1. Total cost
 *   2. Total amount received (equivalently, leftover amount)
 *   3. Total number of bundles purchased
 *   4. Bundle index order (largest amount first, deterministic)
 */
function solveExactDp<T>(items: ScaledBundle<T>[], targetScaled: number): DpSolution | null {
  if (targetScaled <= 0) {
    return {
      bestCostScaled: 0,
      bestAmountScaled: 0,
      bestCount: 0,
      counts: new Array<number>(items.length).fill(0),
    };
  }

  let maxSamount = 0;
  for (let i = 0; i < items.length; i++) {
    if (items[i].samount > maxSamount) maxSamount = items[i].samount;
  }

  const limit = targetScaled + maxSamount - 1;
  const dpCost = new Float64Array(limit + 1);
  const dpCount = new Int32Array(limit + 1);
  const dpChoice = new Int32Array(limit + 1);

  dpCost.fill(Infinity);
  dpChoice.fill(-1);
  dpCost[0] = 0;
  dpCount[0] = 0;

  for (let i = 0; i < items.length; i++) {
    const samount = items[i].samount;
    const scost = items[i].scost;
    for (let v = samount; v <= limit; v++) {
      const prevCost = dpCost[v - samount];
      if (prevCost === Infinity) continue;
      const candCost = prevCost + scost;
      const curCost = dpCost[v];
      if (candCost < curCost) {
        dpCost[v] = candCost;
        dpCount[v] = dpCount[v - samount] + 1;
        dpChoice[v] = i;
      } else if (candCost === curCost) {
        const candCount = dpCount[v - samount] + 1;
        if (candCount < dpCount[v]) {
          dpCount[v] = candCount;
          dpChoice[v] = i;
        }
      }
    }
  }

  let bestV = -1;
  let bestCost = Infinity;
  let bestCount = Infinity;

  // Scanning upward from targetScaled guarantees strictly smaller leftover wins on equal cost.
  for (let v = targetScaled; v <= limit; v++) {
    const c = dpCost[v];
    if (c === Infinity) continue;
    if (c < bestCost) {
      bestCost = c;
      bestV = v;
      bestCount = dpCount[v];
    }
  }

  if (bestV === -1) return null;

  const counts = new Array<number>(items.length).fill(0);
  let cur = bestV;
  while (cur > 0) {
    const idx = dpChoice[cur];
    if (idx < 0) break;
    counts[idx] += 1;
    cur -= items[idx].samount;
  }

  return {
    bestCostScaled: bestCost,
    bestAmountScaled: bestV,
    bestCount,
    counts,
  };
}

/**
 * Shared exact bundle optimizer used for both VP->VND and RP->VP.
 * Combines GCD scaling, exact BigInt efficiency-gap reduction, and unbounded knapsack DP.
 */
function solveOptimalBundles<T>(
  neededAmount: bigint,
  bundles: readonly BundleInput<T>[]
): BundleSolution<T> | null {
  if (neededAmount <= 0n) {
    return {
      totalCost: 0n,
      totalAmountReceived: 0n,
      leftoverAmount: 0n,
      totalPackageCount: 0n,
      items: [],
      isApproximate: false,
    };
  }

  // Deduplicate identical amounts; keep strictly cheaper bundle for the same amount.
  const bestByAmount = new Map<number, BundleInput<T>>();
  for (const b of bundles) {
    if (!Number.isFinite(b.amount) || b.amount <= 0 || !Number.isFinite(b.cost) || b.cost <= 0) {
      continue;
    }
    const amount = Math.floor(b.amount);
    const cost = Math.floor(b.cost);
    const existing = bestByAmount.get(amount);
    if (!existing || cost < existing.cost) {
      bestByAmount.set(amount, { raw: b.raw, amount, cost });
    }
  }

  if (bestByAmount.size === 0) return null;

  // Sort by descending amount for deterministic tie-breaking and clean display order.
  const unique = Array.from(bestByAmount.values()).sort((a, b) => b.amount - a.amount);

  let gcdAmount = 0;
  let gcdCost = 0;
  for (const b of unique) {
    gcdAmount = gcd(gcdAmount, b.amount);
    gcdCost = gcd(gcdCost, b.cost);
  }

  const scaled: ScaledBundle<T>[] = unique.map((b) => ({
    raw: b.raw,
    amount: b.amount,
    samount: b.amount / gcdAmount,
    cost: b.cost,
    scost: b.cost / gcdCost,
  }));

  // Single-bundle fast path
  if (scaled.length === 1) {
    const only = scaled[0];
    const qty = ceilDivBig(neededAmount, BigInt(only.amount));
    const totalAmountReceived = qty * BigInt(only.amount);
    const totalCost = qty * BigInt(only.cost);
    return {
      totalCost,
      totalAmountReceived,
      leftoverAmount: totalAmountReceived - neededAmount,
      totalPackageCount: qty,
      items: [{ raw: only.raw, quantity: qty, subtotalCost: totalCost, totalAmount: totalAmountReceived }],
      isApproximate: false,
    };
  }

  const targetScaledBig = ceilDivBig(neededAmount, BigInt(gcdAmount));
  const maxSamount = scaled[0].samount;
  const maxSamountBig = BigInt(maxSamount);

  // Best-efficiency bundle b: minimizes cost/amount, breaking ties by largest amount.
  let bestIdx = 0;
  for (let i = 1; i < scaled.length; i++) {
    const lhs = BigInt(scaled[i].scost) * BigInt(scaled[bestIdx].samount);
    const rhs = BigInt(scaled[bestIdx].scost) * BigInt(scaled[i].samount);
    if (lhs < rhs || (lhs === rhs && scaled[i].samount > scaled[bestIdx].samount)) {
      bestIdx = i;
    }
  }
  const bestBundle = scaled[bestIdx];
  const vb = BigInt(bestBundle.samount);
  const cb = BigInt(bestBundle.scost);

  let preCount = 0n;
  let remTargetScaledBig = targetScaledBig;
  let isApproximate = false;

  const maxDpBig = BigInt(MAX_DP_STATES);
  const directThresholdBig = BigInt(Math.min(MAX_DP_STATES, Math.max(80_000, bestBundle.samount * 4)));

  if (targetScaledBig + maxSamountBig > directThresholdBig && bestBundle.samount + maxSamount <= MAX_DP_STATES) {
    const rem = Number(targetScaledBig % vb);
    const remSol = solveExactDp(scaled, rem);
    const minRemCost = remSol ? remSol.bestCostScaled : Infinity;

    if (Number.isFinite(minRemCost)) {
      const budget = vb * BigInt(minRemCost) - cb * BigInt(rem);
      let maxWorseAmount = 0n;
      let hasEqualRatio = false;
      let maxEqualSamount = 0n;

      for (let i = 0; i < scaled.length; i++) {
        if (i === bestIdx) continue;
        const vi = BigInt(scaled[i].samount);
        const ci = BigInt(scaled[i].scost);
        const diff = ci * vb - cb * vi;
        if (diff === 0n) {
          hasEqualRatio = true;
          if (vi > maxEqualSamount) maxEqualSamount = vi;
        } else if (diff > 0n) {
          const boundForI = (budget * vi) / diff;
          if (boundForI > maxWorseAmount) maxWorseAmount = boundForI;
        }
      }

      const maxEqualAmount = hasEqualRatio ? (vb - 1n) * maxEqualSamount : 0n;
      const safeBoundBig = maxWorseAmount + maxEqualAmount;
      const maxAllowedRem = maxDpBig - maxSamountBig;
      const effectiveBound = safeBoundBig <= maxAllowedRem ? safeBoundBig : maxAllowedRem;

      if (safeBoundBig > maxAllowedRem && targetScaledBig > maxAllowedRem) {
        isApproximate = true;
      }

      if (targetScaledBig > effectiveBound) {
        preCount = ceilDivBig(targetScaledBig - effectiveBound, vb);
        remTargetScaledBig = targetScaledBig - preCount * vb;
        if (remTargetScaledBig < 0n) remTargetScaledBig = 0n;
      }
    }
  } else if (targetScaledBig + maxSamountBig > maxDpBig) {
    const maxAllowedRem = maxDpBig > maxSamountBig ? maxDpBig - maxSamountBig : 0n;
    if (targetScaledBig > maxAllowedRem) {
      preCount = ceilDivBig(targetScaledBig - maxAllowedRem, vb);
      remTargetScaledBig = targetScaledBig - preCount * vb;
      if (remTargetScaledBig < 0n) remTargetScaledBig = 0n;
      isApproximate = true;
    }
  }

  // Fallback only if a single custom bundle itself exceeds MAX_DP_STATES
  if (remTargetScaledBig + maxSamountBig > maxDpBig) {
    const extra = remTargetScaledBig > 0n ? ceilDivBig(remTargetScaledBig, vb) : 0n;
    const totalQty = preCount + extra;
    const totalAmountReceived = totalQty * BigInt(bestBundle.amount);
    const totalCost = totalQty * BigInt(bestBundle.cost);
    return {
      totalCost,
      totalAmountReceived,
      leftoverAmount: totalAmountReceived - neededAmount,
      totalPackageCount: totalQty,
      items: [
        {
          raw: bestBundle.raw,
          quantity: totalQty,
          subtotalCost: totalCost,
          totalAmount: totalAmountReceived,
        },
      ],
      isApproximate: true,
    };
  }

  const dpSol = solveExactDp(scaled, Number(remTargetScaledBig));
  if (!dpSol) return null;

  const totalCounts = dpSol.counts.map((c) => BigInt(c));
  totalCounts[bestIdx] += preCount;

  const items: BundleSolutionItem<T>[] = [];
  let totalCost = 0n;
  let totalAmountReceived = 0n;
  let totalPackageCount = 0n;

  for (let i = 0; i < scaled.length; i++) {
    const qty = totalCounts[i];
    if (qty <= 0n) continue;
    const entry = scaled[i];
    const subtotalCost = qty * BigInt(entry.cost);
    const totalAmount = qty * BigInt(entry.amount);
    totalCost += subtotalCost;
    totalAmountReceived += totalAmount;
    totalPackageCount += qty;
    items.push({ raw: entry.raw, quantity: qty, subtotalCost, totalAmount });
  }

  return {
    totalCost,
    totalAmountReceived,
    leftoverAmount: totalAmountReceived - neededAmount,
    totalPackageCount,
    items,
    isApproximate,
  };
}

function toVpLineItems(items: readonly BundleSolutionItem<VpPackage>[]): PackageLineItem[] {
  return items.map((item) => ({
    pkg: item.raw,
    quantity: item.quantity,
    subtotalVnd: item.subtotalCost,
    totalVp: item.totalAmount,
  }));
}

function toRpLineItems(items: readonly BundleSolutionItem<RpPackage>[]): RpPackageLineItem[] {
  return items.map((item) => ({
    pkg: item.raw,
    quantity: item.quantity,
    subtotalVp: item.subtotalCost,
    totalRp: item.totalAmount,
  }));
}

/**
 * Computes the globally optimal VP top-up plan (VNĐ) for a skin price and current VP.
 */
export function optimizeTopUp(
  skinPrice: number,
  currentVp: number,
  packages: readonly VpPackage[],
  skinName = ''
): OptimizationResult {
  const cleanSkinName = skinName.trim();
  const safeSkinPrice = Math.max(0, Math.floor(skinPrice));
  const safeCurrentVp = Math.max(0, Math.floor(currentVp));
  const neededVp = Math.max(0, safeSkinPrice - safeCurrentVp);

  if (neededVp === 0) {
    return {
      skinName: cleanSkinName,
      skinPrice: safeSkinPrice,
      currentVp: safeCurrentVp,
      neededVp: 0,
      totalCostVnd: 0n,
      totalVpReceived: 0n,
      leftoverVp: BigInt(safeCurrentVp - safeSkinPrice),
      totalPackageCount: 0n,
      items: [],
      status: 'already-enough',
      isApproximate: false,
    };
  }

  const sol = solveOptimalBundles(
    BigInt(neededVp),
    packages.map((pkg) => ({ raw: pkg, amount: pkg.vp, cost: pkg.priceVnd }))
  );

  if (!sol) {
    return {
      skinName: cleanSkinName,
      skinPrice: safeSkinPrice,
      currentVp: safeCurrentVp,
      neededVp,
      totalCostVnd: 0n,
      totalVpReceived: 0n,
      leftoverVp: 0n,
      totalPackageCount: 0n,
      items: [],
      status: 'no-packages',
      isApproximate: false,
    };
  }

  return {
    skinName: cleanSkinName,
    skinPrice: safeSkinPrice,
    currentVp: safeCurrentVp,
    neededVp,
    totalCostVnd: sol.totalCost,
    totalVpReceived: sol.totalAmountReceived,
    leftoverVp: sol.leftoverAmount,
    totalPackageCount: sol.totalPackageCount,
    items: toVpLineItems(sol.items),
    status: 'ok',
    isApproximate: sol.isApproximate,
  };
}

export interface RpOptimizationInput {
  mode: RpInputMode;
  currentRp: number;
  upgradeLevels: number;
  variants: number;
  directRp: number;
}

/**
 * Computes the globally optimal Radianite (RP) bundle purchase plan (minimizing VP spent,
 * then leftover RP, then bundle count).
 */
export function optimizeRpPurchase(
  input: RpOptimizationInput,
  rpPackages: readonly RpPackage[]
): RpOptimizationResult {
  const safeCurrentRp = Math.max(0, Math.floor(input.currentRp));
  const safeLevels = input.mode === 'breakdown' ? Math.max(0, Math.floor(input.upgradeLevels)) : 0;
  const safeVariants = input.mode === 'breakdown' ? Math.max(0, Math.floor(input.variants)) : 0;
  const levelsRp = safeLevels * RP_COST_PER_LEVEL;
  const variantsRp = safeVariants * RP_COST_PER_VARIANT;
  const totalRpNeeded =
    input.mode === 'breakdown' ? levelsRp + variantsRp : Math.max(0, Math.floor(input.directRp));
  const rpToBuy = Math.max(0, totalRpNeeded - safeCurrentRp);

  if (rpToBuy === 0) {
    return {
      mode: input.mode,
      upgradeLevels: safeLevels,
      variants: safeVariants,
      levelsRp,
      variantsRp,
      totalRpNeeded,
      currentRp: safeCurrentRp,
      rpToBuy: 0,
      totalVpCost: 0n,
      totalRpReceived: 0n,
      leftoverRp: BigInt(safeCurrentRp - totalRpNeeded),
      totalPackageCount: 0n,
      items: [],
      status: 'already-enough',
      isApproximate: false,
    };
  }

  const sol = solveOptimalBundles(
    BigInt(rpToBuy),
    rpPackages.map((pkg) => ({ raw: pkg, amount: pkg.rp, cost: pkg.priceVp }))
  );

  if (!sol) {
    return {
      mode: input.mode,
      upgradeLevels: safeLevels,
      variants: safeVariants,
      levelsRp,
      variantsRp,
      totalRpNeeded,
      currentRp: safeCurrentRp,
      rpToBuy,
      totalVpCost: 0n,
      totalRpReceived: 0n,
      leftoverRp: 0n,
      totalPackageCount: 0n,
      items: [],
      status: 'no-packages',
      isApproximate: false,
    };
  }

  return {
    mode: input.mode,
    upgradeLevels: safeLevels,
    variants: safeVariants,
    levelsRp,
    variantsRp,
    totalRpNeeded,
    currentRp: safeCurrentRp,
    rpToBuy,
    totalVpCost: sol.totalCost,
    totalRpReceived: sol.totalAmountReceived,
    leftoverRp: sol.leftoverAmount,
    totalPackageCount: sol.totalPackageCount,
    items: toRpLineItems(sol.items),
    status: 'ok',
    isApproximate: sol.isApproximate,
  };
}

/**
 * Computes the combined optimal cost from purchasing a skin through fully upgrading it.
 *
 * VP required for RP bundles is added to the skin price first (minus current VP) before
 * optimizing VNĐ top-up bundles once — preventing any double-counting of VP top-ups.
 */
export function optimizeCombinedSkinUpgrade(params: {
  skinName?: string;
  skinPrice: number;
  currentVp: number;
  rpInput: RpOptimizationInput;
  vpPackages: readonly VpPackage[];
  rpPackages: readonly RpPackage[];
}): CombinedOptimizationResult {
  const cleanSkinName = (params.skinName ?? '').trim();
  const safeSkinPrice = Math.max(0, Math.floor(params.skinPrice));
  const safeCurrentVp = Math.max(0, Math.floor(params.currentVp));

  const rpResult = optimizeRpPurchase(params.rpInput, params.rpPackages);

  if (rpResult.status === 'no-packages') {
    const baseTotalVp = BigInt(safeSkinPrice);
    const baseVpToBuy = baseTotalVp > BigInt(safeCurrentVp) ? baseTotalVp - BigInt(safeCurrentVp) : 0n;
    return {
      skinName: cleanSkinName,
      skinPrice: safeSkinPrice,
      currentVp: safeCurrentVp,
      rpResult,
      rpVpCost: 0n,
      totalVpRequired: baseTotalVp,
      vpToBuy: baseVpToBuy,
      totalCostVnd: 0n,
      totalVpReceived: 0n,
      leftoverVp: 0n,
      leftoverRp: 0n,
      totalVpPackageCount: 0n,
      vpItems: [],
      status: 'no-rp-packages',
      isApproximate: false,
    };
  }

  const rpVpCost = rpResult.totalVpCost;
  const totalVpRequired = BigInt(safeSkinPrice) + rpVpCost;
  const currentVpBig = BigInt(safeCurrentVp);
  const vpToBuy = totalVpRequired > currentVpBig ? totalVpRequired - currentVpBig : 0n;

  if (vpToBuy === 0n) {
    return {
      skinName: cleanSkinName,
      skinPrice: safeSkinPrice,
      currentVp: safeCurrentVp,
      rpResult,
      rpVpCost,
      totalVpRequired,
      vpToBuy: 0n,
      totalCostVnd: 0n,
      totalVpReceived: 0n,
      leftoverVp: currentVpBig - totalVpRequired,
      leftoverRp: rpResult.leftoverRp,
      totalVpPackageCount: 0n,
      vpItems: [],
      status: 'already-enough',
      isApproximate: rpResult.isApproximate,
    };
  }

  const vpSol = solveOptimalBundles(
    vpToBuy,
    params.vpPackages.map((pkg) => ({ raw: pkg, amount: pkg.vp, cost: pkg.priceVnd }))
  );

  if (!vpSol) {
    return {
      skinName: cleanSkinName,
      skinPrice: safeSkinPrice,
      currentVp: safeCurrentVp,
      rpResult,
      rpVpCost,
      totalVpRequired,
      vpToBuy,
      totalCostVnd: 0n,
      totalVpReceived: 0n,
      leftoverVp: 0n,
      leftoverRp: rpResult.leftoverRp,
      totalVpPackageCount: 0n,
      vpItems: [],
      status: 'no-vp-packages',
      isApproximate: rpResult.isApproximate,
    };
  }

  return {
    skinName: cleanSkinName,
    skinPrice: safeSkinPrice,
    currentVp: safeCurrentVp,
    rpResult,
    rpVpCost,
    totalVpRequired,
    vpToBuy,
    totalCostVnd: vpSol.totalCost,
    totalVpReceived: vpSol.totalAmountReceived,
    leftoverVp: vpSol.leftoverAmount,
    leftoverRp: rpResult.leftoverRp,
    totalVpPackageCount: vpSol.totalPackageCount,
    vpItems: toVpLineItems(vpSol.items),
    status: 'ok',
    isApproximate: rpResult.isApproximate || vpSol.isApproximate,
  };
}
