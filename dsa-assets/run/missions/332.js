export default {
  tempt: 'Always fly to the first airport in the alphabet, and write each airport down when you arrive.',
  swap: [
    ['    PriorityQueue<String> pq=adj.get(airport);\n', '    route.add(airport);\n    PriorityQueue<String> pq=adj.get(airport);\n'],
    ['\n    route.add(0,airport);\n', '\n'],
  ],
  breaks: [[[['JFK', 'KUL'], ['JFK', 'NRT'], ['NRT', 'JFK']]]],
  hint: 'Give JFK two tickets, and make one of them lead to a dead end.',
  why: 'The first airport in the alphabet can be a dead end that has to come last. Adding an airport only after its tickets are used puts it at the end.',
  legal: (tickets) => {
    if (tickets.length < 1 || tickets.length > 10) return 'Use 1 to 10 tickets.';
    if (!tickets.every((t) => Array.isArray(t) && t.length === 2 && t.every((x) => /^[A-Z]{3}$/.test(x)))) return 'Every ticket needs two airports of three capital letters.';
    if (tickets.some(([a, b]) => a === b)) return 'A ticket must go to a different airport.';
    const out = {}, trip = []; for (const [a, b] of tickets) (out[a] ??= []).push(b);
    const fly = (a) => { while (out[a]?.length) fly(out[a].pop()); trip.unshift(a); }; fly('JFK');
    const left = tickets.map(String), used = trip.slice(1).every((b, i) => { const at = left.indexOf(trip[i] + ',' + b); if (at < 0) return false; left.splice(at, 1); return true; });
    return (used && !left.length) || 'One trip from JFK must be able to use every ticket.';
  },
};
