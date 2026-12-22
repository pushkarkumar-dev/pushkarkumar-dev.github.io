export default {
  tempt: 'Look at the next wall on each side, and move the pointer that gets the taller one.',
  swap: [['if (height[l] < height[r]) l++;', 'if (height[l+1] > height[r-1]) l++;']],
  breaks: [[[4, 5, 4, 1]]],
  hint: 'Make the code leave a good wall too early.',
  why: 'The short wall sets the water level, so only that one is safe to leave. The shortcut can leave the taller wall, which was still needed.',
  legal: (height) => {
    if (height.length < 2 || height.length > 10) return 'Use 2 to 10 walls.';
    return height.every((x) => Number.isInteger(x) && x >= 0 && x <= 100) || 'Each height must be a whole number from 0 to 100.';
  },
};
