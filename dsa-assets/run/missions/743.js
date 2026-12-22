export default {
  tempt: 'Count the nodes that already have a time in dist. As soon as all n have one, stop the loop.',
  swap: [
    ['dist[k]=0;', 'dist[k]=0; int seen=1;'],
    ['while(!pq.isEmpty()){', 'while(!pq.isEmpty()&&seen<n){'],
    ['if(nd<dist[e[0]]){ dist[e[0]]=nd;', 'if(nd<dist[e[0]]){ if(dist[e[0]]==Integer.MAX_VALUE) seen++; dist[e[0]]=nd;'],
  ],
  breaks: [[[[1, 2, 5], [1, 3, 1], [3, 2, 1]], 3, 1]],
  hint: 'Make a direct edge slower than a way around.',
  why: 'The first time in dist is only a first guess. A node is final when it leaves pq, and a faster way around can still show up before that.',
  legal: (times, n, k) => {
    if (!Number.isInteger(n) || n < 2 || n > 6) return 'Use 2 to 6 nodes.';
    if (!Number.isInteger(k) || k < 1 || k > n) return 'The start node k must be from 1 to n.';
    if (times.length < 1 || times.length > 10) return 'Use 1 to 10 edges.';
    if (!times.every((e) => Array.isArray(e) && e.length === 3 && e.every(Number.isInteger))) return 'Every edge needs three numbers: from, to and time.';
    if (!times.every(([u, v]) => u >= 1 && u <= n && v >= 1 && v <= n && u !== v)) return 'Every edge must join two different nodes from 1 to n.';
    if (!times.every((e) => e[2] >= 0 && e[2] <= 100)) return 'Every time must be from 0 to 100.';
    return new Set(times.map((e) => e[0] + ',' + e[1])).size === times.length || 'Use at most one edge from one node to another.';
  },
};
