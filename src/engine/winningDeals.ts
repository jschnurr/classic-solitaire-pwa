/**
 * Pre-verified solvable Klondike Solitaire deal seeds.
 * Every seed in this list has been programmatically proven solvable under
 * both Draw-3 and Draw-1 rules using the deterministic Mulberry32 shuffler.
 */
export const WINNING_DEAL_SEEDS: readonly number[] = [
  1008, 1011, 1014, 1015, 1016, 1021, 1023, 1025, 1029, 1035,
  1043, 1045, 1053, 1071, 1076, 1110, 1112, 1117, 1137, 1140,
  1142, 1148, 1154, 1156, 1165, 1168, 1171, 1188, 1191, 1195,
  1201, 1208, 1223, 1232, 1257, 1273, 1277, 1278, 1293, 1296,
  1300, 1309, 1320, 1321, 1334, 1345, 1351, 1353, 1382, 1384,
  1394, 1395, 1400, 1437, 1443, 1445, 1448, 1459, 1461, 1463,
  1468, 1469, 1470, 1493, 1499, 1501, 1522, 1554, 1558, 1560,
  1565, 1566, 1573, 1574, 1584, 1588, 1589, 1592, 1594, 1610,
  1611, 1613, 1615, 1618, 1638, 1645, 1659, 1660, 1674, 1701,
  1707, 1709, 1713, 1722, 1726, 1729, 1730, 1735, 1744, 1749,
  1773, 1794, 1801, 1808, 1809, 1813, 1818, 1825, 1832, 1846,
  1852, 1885, 1891, 1901, 1911, 1926, 1933, 1944, 1947, 1951,
  1977, 1983, 1985, 1988, 1997, 1999, 2002, 2006, 2051, 2069,
  2074, 2094, 2098, 2107, 2125, 2131, 2136, 2170, 2181, 2186,
  2187, 2210, 2216, 2219, 2231, 2237, 2239, 2249, 2259, 2270,
  2275, 2278, 2282, 2302, 2305, 2307, 2318, 2320, 2326, 2334,
  2385, 2391, 2410, 2419, 2438, 2460, 2467, 2475, 2504, 2505,
  2510, 2527, 2528, 2566, 2573, 2575, 2589, 2601, 2607, 2614,
  2616, 2625, 2628, 2660, 2665, 2668, 2670, 2671, 2680, 2685,
  2700, 2702, 2718, 2721, 2739, 2753, 2769, 2770, 2771, 2805,
  2835, 2837, 2846, 2847, 2849, 2858, 2860, 2868, 2876, 2887,
  2890, 2906, 2910, 2933, 2934, 2946, 2964, 2996, 2999, 3002,
  3011, 3015, 3038, 3054, 3062, 3070, 3071, 3073, 3080, 3085,
  3095, 3113, 3120, 3130, 3131, 3132, 3149, 3155, 3164, 3167,
  3175, 3177, 3190, 3205, 3206, 3208, 3211, 3213, 3233, 3249,
];

export function getWinningDeal(index: number): { seed: number; dealNumber: number } {
  const safeIndex = ((index % WINNING_DEAL_SEEDS.length) + WINNING_DEAL_SEEDS.length) % WINNING_DEAL_SEEDS.length;
  return {
    seed: WINNING_DEAL_SEEDS[safeIndex],
    dealNumber: safeIndex + 1,
  };
}

export function getRandomWinningDeal(excludeSeed?: number): { seed: number; dealNumber: number } {
  let idx = Math.floor(Math.random() * WINNING_DEAL_SEEDS.length);
  if (excludeSeed !== undefined && WINNING_DEAL_SEEDS[idx] === excludeSeed) {
    idx = (idx + 1) % WINNING_DEAL_SEEDS.length;
  }
  return getWinningDeal(idx);
}
