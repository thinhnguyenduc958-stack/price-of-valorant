import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_RP_PACKAGES,
  DEFAULT_VP_PACKAGES,
  type RpPackage,
  type VpPackage,
} from '../types/pricing';
import {
  formatNumber,
  formatRp,
  formatVnd,
  validateCalculatorInputs,
  validatePackageInput,
  validateRpInputs,
  validateRpPackageInput,
} from './format';
import {
  optimizeCombinedSkinUpgrade,
  optimizeRpPurchase,
  optimizeTopUp,
} from './optimizer';

/**
 * Independent, unoptimized reference DP solver used strictly to cross-check
 * optimizeTopUp() for exactness on (min cost, min leftover VP, min package count).
 */
function naiveReferenceSolve(targetVp: number, packages: readonly VpPackage[]) {
  if (targetVp <= 0) {
    return { cost: 0n, vp: 0n, count: 0n };
  }
  const maxVp = Math.max(...packages.map((p) => p.vp));
  const limit = targetVp + maxVp;
  const cost = new Array<number>(limit + 1).fill(Infinity);
  const count = new Array<number>(limit + 1).fill(Infinity);
  cost[0] = 0;
  count[0] = 0;

  for (let v = 1; v <= limit; v++) {
    for (const p of packages) {
      if (v >= p.vp && cost[v - p.vp] !== Infinity) {
        const nc = cost[v - p.vp] + p.priceVnd;
        const ncnt = count[v - p.vp] + 1;
        if (nc < cost[v] || (nc === cost[v] && ncnt < count[v])) {
          cost[v] = nc;
          count[v] = ncnt;
        }
      }
    }
  }

  let bestCost = Infinity;
  let bestVp = Infinity;
  let bestCount = Infinity;
  for (let v = targetVp; v <= limit; v++) {
    if (cost[v] < bestCost) {
      bestCost = cost[v];
      bestVp = v;
      bestCount = count[v];
    }
  }

  return {
    cost: BigInt(bestCost),
    vp: BigInt(bestVp),
    count: BigInt(bestCount),
  };
}

function assertResultInternalConsistency(
  res: ReturnType<typeof optimizeTopUp>,
  expectedNeededVp: number
) {
  assert.equal(res.neededVp, expectedNeededVp);
  assert.equal(res.status, expectedNeededVp === 0 ? 'already-enough' : 'ok');

  let sumCost = 0n;
  let sumVp = 0n;
  let sumCount = 0n;
  for (const item of res.items) {
    assert.ok(item.quantity > 0n);
    assert.equal(item.subtotalVnd, item.quantity * BigInt(item.pkg.priceVnd));
    assert.equal(item.totalVp, item.quantity * BigInt(item.pkg.vp));
    sumCost += item.subtotalVnd;
    sumVp += item.totalVp;
    sumCount += item.quantity;
  }

  assert.equal(res.totalCostVnd, sumCost);
  assert.equal(res.totalVpReceived, sumVp);
  assert.equal(res.totalPackageCount, sumCount);
  assert.ok(res.totalVpReceived >= BigInt(expectedNeededVp));
  if (expectedNeededVp > 0) {
    assert.equal(res.leftoverVp, res.totalVpReceived - BigInt(expectedNeededVp));
  } else {
    assert.equal(res.leftoverVp, BigInt(res.currentVp - res.skinPrice));
  }
}

test('matches independent reference DP for all required benchmark skin prices', () => {
  const benchmarks = [875, 1275, 1775, 2175, 2475, 3550, 4350];
  for (const vp of benchmarks) {
    const res = optimizeTopUp(vp, 0, DEFAULT_VP_PACKAGES, `Skin ${vp}`);
    const ref = naiveReferenceSolve(vp, DEFAULT_VP_PACKAGES);
    assertResultInternalConsistency(res, vp);
    assert.equal(res.totalCostVnd, ref.cost, `Cost mismatch for ${vp} VP`);
    assert.equal(res.totalVpReceived, ref.vp, `VP mismatch for ${vp} VP`);
    assert.equal(res.totalPackageCount, ref.count, `Count mismatch for ${vp} VP`);
    assert.equal(res.isApproximate, false);
  }
});

test('verifies exact expected numbers for key skins and tie-breaking rules', () => {
  // 875 VP: 610 + 110 + 3*52 = 876 VP for 150.000 VND (1 VP leftover beats 610 + 275 = 885 VP)
  const r875 = optimizeTopUp(875, 0, DEFAULT_VP_PACKAGES);
  assert.equal(r875.totalCostVnd, 150000n);
  assert.equal(r875.totalVpReceived, 876n);
  assert.equal(r875.leftoverVp, 1n);

  // 1275 VP: 1220 + 2*52 = 1324 VP for 220.000 VND (49 VP leftover, 3 packs beats 2*610 + 2*52)
  const r1275 = optimizeTopUp(1275, 0, DEFAULT_VP_PACKAGES);
  assert.equal(r1275.totalCostVnd, 220000n);
  assert.equal(r1275.totalVpReceived, 1324n);
  assert.equal(r1275.leftoverVp, 49n);
  assert.equal(r1275.totalPackageCount, 3n);

  // 1775 VP: 1220 + 610 = 1830 VP for 300.000 VND (55 VP leftover)
  const r1775 = optimizeTopUp(1775, 0, DEFAULT_VP_PACKAGES, 'Vandal Reaver');
  assert.equal(r1775.totalCostVnd, 300000n);
  assert.equal(r1775.totalVpReceived, 1830n);
  assert.equal(r1775.leftoverVp, 55n);
  assert.equal(r1775.totalPackageCount, 2n);

  // 1220 VP: prefers 1 x 1220 over 2 x 610 (same cost 200k, same 0 leftover, fewer packs)
  const r1220 = optimizeTopUp(1220, 0, DEFAULT_VP_PACKAGES);
  assert.equal(r1220.totalCostVnd, 200000n);
  assert.equal(r1220.totalVpReceived, 1220n);
  assert.equal(r1220.totalPackageCount, 1n);
  assert.equal(r1220.items[0].pkg.vp, 1220);

  // 3040 VP: prefers 1 x 3040 (0 leftover) over 2 x 1220 + 610 = 3050 (10 leftover) at same 500k
  const r3040 = optimizeTopUp(3040, 0, DEFAULT_VP_PACKAGES);
  assert.equal(r3040.totalCostVnd, 500000n);
  assert.equal(r3040.totalVpReceived, 3040n);
  assert.equal(r3040.leftoverVp, 0n);
  assert.equal(r3040.totalPackageCount, 1n);
});

test('exhaustively matches reference DP from 1 to 2500 VP and tricky multiples', () => {
  for (let vp = 1; vp <= 2500; vp++) {
    const res = optimizeTopUp(vp, 0, DEFAULT_VP_PACKAGES);
    const ref = naiveReferenceSolve(vp, DEFAULT_VP_PACKAGES);
    assert.equal(res.totalCostVnd, ref.cost, `Cost mismatch at ${vp}`);
    assert.equal(res.totalVpReceived, ref.vp, `VP mismatch at ${vp}`);
    assert.equal(res.totalPackageCount, ref.count, `Count mismatch at ${vp}`);
  }

  // Test across the 13.250 boundary and direct-threshold crossover (50k-70k VP)
  const crossChecks = [6550, 12650, 13100, 13250, 13251, 26200, 26500, 53000, 53001, 60000, 80000];
  for (const vp of crossChecks) {
    const res = optimizeTopUp(vp, 0, DEFAULT_VP_PACKAGES);
    const ref = naiveReferenceSolve(vp, DEFAULT_VP_PACKAGES);
    assertResultInternalConsistency(res, vp);
    assert.equal(res.totalCostVnd, ref.cost, `Cost mismatch at ${vp}`);
    assert.equal(res.totalVpReceived, ref.vp, `VP mismatch at ${vp}`);
    assert.equal(res.totalPackageCount, ref.count, `Count mismatch at ${vp}`);
  }
});

test('handles existing VP and already-sufficient VP states', () => {
  // Partial coverage: 2475 - 645 = 1830 -> exact 1220 + 610 (0 leftover)
  const partial = optimizeTopUp(2475, 645, DEFAULT_VP_PACKAGES);
  assertResultInternalConsistency(partial, 1830);
  assert.equal(partial.totalCostVnd, 300000n);
  assert.equal(partial.leftoverVp, 0n);

  // Exact coverage
  const exact = optimizeTopUp(1775, 1775, DEFAULT_VP_PACKAGES);
  assertResultInternalConsistency(exact, 0);
  assert.equal(exact.status, 'already-enough');
  assert.equal(exact.totalCostVnd, 0n);
  assert.equal(exact.leftoverVp, 0n);
  assert.equal(exact.items.length, 0);

  // Over coverage
  const excess = optimizeTopUp(1775, 2500, DEFAULT_VP_PACKAGES);
  assertResultInternalConsistency(excess, 0);
  assert.equal(excess.status, 'already-enough');
  assert.equal(excess.totalCostVnd, 0n);
  assert.equal(excess.leftoverVp, 725n);
});

test('handles very large VP targets rapidly and accurately via efficiency-gap reduction', () => {
  const start = performance.now();
  const baseTarget = 12650;
  const rBase = optimizeTopUp(baseTarget + 13250 * 4, 0, DEFAULT_VP_PACKAGES);
  const rHuge = optimizeTopUp(baseTarget + 13250 * 4000, 0, DEFAULT_VP_PACKAGES);
  const elapsedMs = performance.now() - start;

  assert.ok(elapsedMs < 250, `Expected fast execution, took ${elapsedMs.toFixed(1)}ms`);
  assertResultInternalConsistency(rHuge, baseTarget + 13250 * 4000);
  assert.equal(rHuge.isApproximate, false);

  // Adding 3996 * 13250 VP above the stable periodic window should add exactly 3996 * 2.000.000 VND
  assert.equal(rHuge.totalCostVnd - rBase.totalCostVnd, 3996n * 2000000n);
  assert.equal(rHuge.leftoverVp, rBase.leftoverVp);

  // 100.000.000 VP max input
  const rMax = optimizeTopUp(100_000_000, 0, DEFAULT_VP_PACKAGES);
  assertResultInternalConsistency(rMax, 100_000_000);
  assert.equal(rMax.isApproximate, false);
});

test('handles empty, single, duplicate, and custom package tables', () => {
  const empty = optimizeTopUp(1775, 0, []);
  assert.equal(empty.status, 'no-packages');
  assert.equal(empty.items.length, 0);

  const emptyButEnough = optimizeTopUp(500, 600, []);
  assert.equal(emptyButEnough.status, 'already-enough');
  assert.equal(emptyButEnough.leftoverVp, 100n);

  const single = optimizeTopUp(1000, 0, [{ id: 's', name: 'Gói 300', vp: 300, priceVnd: 50000 }]);
  assertResultInternalConsistency(single, 1000);
  assert.equal(single.totalPackageCount, 4n);
  assert.equal(single.totalCostVnd, 200000n);
  assert.equal(single.leftoverVp, 200n);

  const withDuplicate: VpPackage[] = [
    { id: 'exp', name: 'Gói đắt', vp: 500, priceVnd: 120000 },
    { id: 'cheap', name: 'Gói rẻ', vp: 500, priceVnd: 90000 },
  ];
  const dupRes = optimizeTopUp(500, 0, withDuplicate);
  assert.equal(dupRes.totalCostVnd, 90000n);
  assert.equal(dupRes.items[0].pkg.id, 'cheap');

  // Equal-ratio custom packages: prefers larger pack for fewer total packages
  const equalRatio: VpPackage[] = [
    { id: 'a', name: '100 VP', vp: 100, priceVnd: 10000 },
    { id: 'b', name: '500 VP', vp: 500, priceVnd: 50000 },
  ];
  const eqRes = optimizeTopUp(1200, 0, equalRatio);
  assert.equal(eqRes.totalCostVnd, 120000n);
  assert.equal(eqRes.totalVpReceived, 1200n);
  assert.equal(eqRes.totalPackageCount, 4n); // 2x500 + 2x100
});

test('validates calculator and package inputs strictly and formats Vietnamese currency', () => {
  assert.equal(formatNumber(1000000), '1.000.000');
  assert.equal(formatVnd(300000n), '300.000 VNĐ');

  assert.equal(validateCalculatorInputs('1775', '0').valid, true);
  assert.equal(validateCalculatorInputs('1.775', '').currentVp, 0);
  assert.equal(validateCalculatorInputs('1.775', '').valid, true);

  assert.equal(validateCalculatorInputs('', '0').valid, false);
  assert.equal(validateCalculatorInputs('0', '0').valid, false);
  assert.equal(validateCalculatorInputs('-500', '0').valid, false);
  assert.equal(validateCalculatorInputs('1775', '-10').valid, false);
  assert.equal(validateCalculatorInputs('abc', '0').valid, false);
  assert.equal(validateCalculatorInputs('12.5', '0').valid, false);
  assert.equal(validateCalculatorInputs('12,5', '0').valid, false);
  assert.equal(validateCalculatorInputs('999999999', '0').valid, false);

  assert.equal(validatePackageInput('Gói 500 VP', '500', '80.000').valid, true);
  assert.equal(validatePackageInput('', '500', '80000').valid, false);
  assert.equal(validatePackageInput('Gói X', '0', '80000').valid, false);
  assert.equal(validatePackageInput('Gói X', '500', '-1').valid, false);

  assert.equal(formatRp(75), '75 RP');
  assert.equal(
    validateRpInputs({
      mode: 'breakdown',
      currentRpRaw: '10',
      upgradeLevelsRaw: '3',
      variantsRaw: '2',
      directRpRaw: '',
    }).valid,
    true
  );
  assert.equal(
    validateRpInputs({
      mode: 'direct',
      currentRpRaw: '0',
      upgradeLevelsRaw: '0',
      variantsRaw: '0',
      directRpRaw: '',
      allowZeroDirect: false,
    }).valid,
    false
  );
  assert.equal(
    validateRpInputs({
      mode: 'direct',
      currentRpRaw: '0',
      upgradeLevelsRaw: '0',
      variantsRaw: '0',
      directRpRaw: '',
      allowZeroDirect: true,
    }).valid,
    true
  );
  assert.equal(
    validateRpInputs({
      mode: 'breakdown',
      currentRpRaw: '-5',
      upgradeLevelsRaw: '1',
      variantsRaw: '0',
      directRpRaw: '',
    }).valid,
    false
  );
  assert.equal(validateRpPackageInput('Gói 10 RP', '10', '700').valid, true);
  assert.equal(validateRpPackageInput('', '10', '700').valid, false);
  assert.equal(validateRpPackageInput('Gói 10 RP', '0', '700').valid, false);
  assert.equal(validateRpPackageInput('Gói 10 RP', '10', '-100').valid, false);
});

test('optimizes RP bundles identically to independent reference DP for 1..500 RP', () => {
  const rpAsVp: VpPackage[] = DEFAULT_RP_PACKAGES.map((p) => ({
    id: p.id,
    name: p.name,
    vp: p.rp,
    priceVnd: p.priceVp,
  }));

  for (let rp = 1; rp <= 500; rp++) {
    const res = optimizeRpPurchase(
      { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: rp },
      DEFAULT_RP_PACKAGES
    );
    const ref = naiveReferenceSolve(rp, rpAsVp);
    assert.equal(res.status, 'ok');
    assert.equal(res.totalVpCost, ref.cost, `RP VP cost mismatch at ${rp}`);
    assert.equal(res.totalRpReceived, ref.vp, `RP received mismatch at ${rp}`);
    assert.equal(res.totalPackageCount, ref.count, `RP pack count mismatch at ${rp}`);
    assert.equal(res.leftoverRp, res.totalRpReceived - BigInt(rp));
  }
});

test('verifies exact RP formulas, tie-breaking, sufficient RP, and large RP targets', () => {
  // 3 levels (30) + 1 variant (15) = 45 RP -> 1x40 + 1x20 = 60 RP for 4.400 VP (leftover 15)
  const r45 = optimizeRpPurchase(
    { mode: 'breakdown', currentRp: 0, upgradeLevels: 3, variants: 1, directRp: 0 },
    DEFAULT_RP_PACKAGES
  );
  assert.equal(r45.levelsRp, 30);
  assert.equal(r45.variantsRp, 15);
  assert.equal(r45.totalRpNeeded, 45);
  assert.equal(r45.totalVpCost, 4400n);
  assert.equal(r45.totalRpReceived, 60n);
  assert.equal(r45.leftoverRp, 15n);

  // 3 levels (30) + 3 variants (45) = 75 RP -> 1x80 = 4.800 VP (leftover 5)
  const r75 = optimizeRpPurchase(
    { mode: 'breakdown', currentRp: 0, upgradeLevels: 3, variants: 3, directRp: 0 },
    DEFAULT_RP_PACKAGES
  );
  assert.equal(r75.totalVpCost, 4800n);
  assert.equal(r75.totalRpReceived, 80n);
  assert.equal(r75.leftoverRp, 5n);
  assert.equal(r75.totalPackageCount, 1n);

  // 140 RP -> 1x80 + 1x40 + 1x20 = 9.200 VP beats 2x80 = 9.600 VP
  const r140 = optimizeRpPurchase(
    { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 140 },
    DEFAULT_RP_PACKAGES
  );
  assert.equal(r140.totalVpCost, 9200n);
  assert.equal(r140.leftoverRp, 0n);

  // 145 RP -> 2x80 = 160 RP for 9.600 VP (leftover 15)
  const r145 = optimizeRpPurchase(
    { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 145 },
    DEFAULT_RP_PACKAGES
  );
  assert.equal(r145.totalVpCost, 9600n);
  assert.equal(r145.leftoverRp, 15n);

  // Sufficient RP -> 0 VP cost
  const enough = optimizeRpPurchase(
    { mode: 'breakdown', currentRp: 100, upgradeLevels: 3, variants: 3, directRp: 0 },
    DEFAULT_RP_PACKAGES
  );
  assert.equal(enough.status, 'already-enough');
  assert.equal(enough.rpToBuy, 0);
  assert.equal(enough.totalVpCost, 0n);
  assert.equal(enough.leftoverRp, 25n);

  // Tie-break: same VP cost -> fewer leftover RP
  const tiePkgs: RpPackage[] = [
    { id: 'a', name: '20 RP', rp: 20, priceVp: 1600 },
    { id: 'b', name: '30 RP', rp: 30, priceVp: 1600 },
  ];
  const rTie = optimizeRpPurchase(
    { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 15 },
    tiePkgs
  );
  assert.equal(rTie.totalVpCost, 1600n);
  assert.equal(rTie.totalRpReceived, 20n);
  assert.equal(rTie.leftoverRp, 5n);

  // Large RP: 100.000 RP = 1.250 x 80 RP = 6.000.000 VP
  const rBig = optimizeRpPurchase(
    { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 100_000 },
    DEFAULT_RP_PACKAGES
  );
  assert.equal(rBig.totalVpCost, 1250n * 4800n);
  assert.equal(rBig.leftoverRp, 0n);
  assert.equal(rBig.isApproximate, false);

  // Empty RP packages
  const rEmpty = optimizeRpPurchase(
    { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 20 },
    []
  );
  assert.equal(rEmpty.status, 'no-packages');
});

test('combines skin VP and RP VP without double-counting before optimizing VNĐ top-up', () => {
  // 1.775 VP skin + 75 RP (3 levels + 3 variants -> 4.800 VP) = 6.575 VP total
  // Optimal combined: 1x6.550 (1.000.000) + 1x52 (10.000) = 6.602 VP = 1.010.000 VND (saves 80k vs separate!)
  const combined = optimizeCombinedSkinUpgrade({
    skinName: 'Vandal Reaver',
    skinPrice: 1775,
    currentVp: 0,
    rpInput: { mode: 'breakdown', currentRp: 0, upgradeLevels: 3, variants: 3, directRp: 0 },
    vpPackages: DEFAULT_VP_PACKAGES,
    rpPackages: DEFAULT_RP_PACKAGES,
  });
  assert.equal(combined.status, 'ok');
  assert.equal(combined.skinPrice, 1775);
  assert.equal(combined.rpResult.totalRpNeeded, 75);
  assert.equal(combined.rpVpCost, 4800n);
  assert.equal(combined.totalVpRequired, 6575n);
  assert.equal(combined.vpToBuy, 6575n);
  assert.equal(combined.totalCostVnd, 1010000n);
  assert.equal(combined.totalVpReceived, 6602n);
  assert.equal(combined.leftoverVp, 27n);
  assert.equal(combined.leftoverRp, 5n);

  const separateSkin = optimizeTopUp(1775, 0, DEFAULT_VP_PACKAGES).totalCostVnd;
  const separateRpVp = optimizeTopUp(4800, 0, DEFAULT_VP_PACKAGES).totalCostVnd;
  assert.ok(combined.totalCostVnd < separateSkin + separateRpVp, 'Combined top-up should save vs separate');

  // With existing RP & VP
  // 75 - 20 = 55 RP -> 40 + 20 = 60 RP (4.400 VP, leftover 5 RP)
  // 1.775 + 4.400 - 1.175 = 5.000 VP to buy
  const partial = optimizeCombinedSkinUpgrade({
    skinPrice: 1775,
    currentVp: 1175,
    rpInput: { mode: 'breakdown', currentRp: 20, upgradeLevels: 3, variants: 3, directRp: 0 },
    vpPackages: DEFAULT_VP_PACKAGES,
    rpPackages: DEFAULT_RP_PACKAGES,
  });
  assert.equal(partial.rpVpCost, 4400n);
  assert.equal(partial.totalVpRequired, 6175n);
  assert.equal(partial.vpToBuy, 5000n);
  assert.equal(partial.leftoverRp, 5n);
  assert.equal(partial.totalCostVnd, optimizeTopUp(5000, 0, DEFAULT_VP_PACKAGES).totalCostVnd);

  // Enough VP to cover both skin and RP purchase -> 0 VND, still shows RP packs
  const enoughVp = optimizeCombinedSkinUpgrade({
    skinPrice: 1775,
    currentVp: 7000,
    rpInput: { mode: 'breakdown', currentRp: 0, upgradeLevels: 3, variants: 3, directRp: 0 },
    vpPackages: DEFAULT_VP_PACKAGES,
    rpPackages: DEFAULT_RP_PACKAGES,
  });
  assert.equal(enoughVp.status, 'already-enough');
  assert.equal(enoughVp.totalCostVnd, 0n);
  assert.equal(enoughVp.leftoverVp, 425n);
  assert.equal(enoughVp.leftoverRp, 5n);
  assert.equal(enoughVp.rpResult.items.length, 1);

  // Missing RP table vs missing VP table
  const noRp = optimizeCombinedSkinUpgrade({
    skinPrice: 1775,
    currentVp: 0,
    rpInput: { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 20 },
    vpPackages: DEFAULT_VP_PACKAGES,
    rpPackages: [],
  });
  assert.equal(noRp.status, 'no-rp-packages');

  const noVp = optimizeCombinedSkinUpgrade({
    skinPrice: 1775,
    currentVp: 0,
    rpInput: { mode: 'direct', currentRp: 0, upgradeLevels: 0, variants: 0, directRp: 0 },
    vpPackages: [],
    rpPackages: DEFAULT_RP_PACKAGES,
  });
  assert.equal(noVp.status, 'no-vp-packages');
});
