export default {
  tempt: 'Go from the front car to the back. A car starts a new fleet when it takes longer to arrive than the car directly ahead.',
  swap: [['if (t > prev) { fleets++; prev = t; }', 'if (t > prev) fleets++;\n    prev = t;']],
  breaks: [[10, [6, 4, 0], [1, 6, 4]]],
  hint: 'Think about a very fast car that gets stuck in the middle.',
  why: 'A fast car stuck behind a slow one arrives together with the slow one. The shortcut stores its own shorter time in prev, so the next car looks like a new fleet.',
  legal: (target, position, speed) => {
    const whole = (l) => Array.isArray(l) && l.every(Number.isInteger);
    if (!Number.isInteger(target) || target < 1 || target > 100) return 'The target must be a whole number from 1 to 100.';
    if (!whole(position) || !whole(speed)) return 'Use whole numbers for positions and speeds.';
    if (!position.length || position.length > 8) return 'Use 1 to 8 cars.';
    if (position.length !== speed.length) return 'Every car needs one position and one speed.';
    if (position.some((x) => x < 0 || x >= target)) return 'Every car starts at 0 or later, and before the target.';
    if (new Set(position).size !== position.length) return 'Two cars cannot start at the same position.';
    return speed.every((x) => x >= 1 && x <= 100) || 'Every speed must be from 1 to 100.';
  },
};
