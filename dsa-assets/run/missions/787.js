export default {
  tempt: 'Write the new prices straight into dist. Making a copy in every round is a waste of memory.',
  swap: [['int[] tmp=dist.clone();', 'int[] tmp=dist;']],
  breaks: [[3, [[0, 1, 1], [1, 2, 1]], 0, 2, 0], [3, [[0, 1, 1], [1, 2, 1], [0, 2, 5]], 0, 2, 0]],
  hint: 'Allow fewer stops than the cheapest way needs.',
  why: 'A price written in this round is used again in the same round. So one round can take two flights, and the limit of k stops is broken.',
  legal: (n, flights, src, dst, k) => {
    if (!Number.isInteger(n) || n < 2 || n > 6) return 'Use 2 to 6 cities.';
    const city = (x) => Number.isInteger(x) && x >= 0 && x < n;
    if (!city(src) || !city(dst)) return 'src and dst must be from 0 to n - 1.';
    if (src === dst) return 'src and dst must be different.';
    if (!Number.isInteger(k) || k < 0 || k >= n) return 'k must be from 0 to n - 1.';
    if (flights.length > 10) return 'Use at most 10 flights.';
    if (!flights.every((f) => Array.isArray(f) && f.length === 3 && f.every(Number.isInteger))) return 'Every flight needs three numbers: from, to and price.';
    if (!flights.every(([u, v]) => city(u) && city(v) && u !== v)) return 'Every flight must join two different cities from 0 to n - 1.';
    if (!flights.every((f) => f[2] >= 1 && f[2] <= 10000)) return 'Every price must be from 1 to 10000.';
    return new Set(flights.map((f) => f[0] + ',' + f[1])).size === flights.length || 'Use at most one flight from one city to another.';
  },
};
