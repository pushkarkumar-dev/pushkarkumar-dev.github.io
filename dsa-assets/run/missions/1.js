export default {
  tempt: 'Put the number in the map first, then look for its partner. The order should not matter.',
  swap: [
    ['    int comp = target - nums[i];\n', '    map.put(nums[i], i);\n    int comp = target - nums[i];\n'],
    ['\n    map.put(nums[i], i);\n}', '\n}'],
  ],
  breaks: [[[3, 2, 4], 6]],
  hint: 'Try a number that is exactly half of the target.',
  why: 'The map already holds the number itself, so 3 finds itself and gets used twice.',
  legal: (nums, target) => {
    let pairs = 0; nums.forEach((x, i) => nums.slice(i + 1).forEach((y) => { if (x + y === target) pairs++; }));
    return pairs === 1 || 'Exactly one pair of numbers must add up to the target.';
  },
};
