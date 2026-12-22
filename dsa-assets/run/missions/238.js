export default {
  tempt: 'A zero would wipe out the whole product, so leave zeros out when you multiply into right.',
  swap: [['right *= nums[i]; }', 'if (nums[i] != 0) right *= nums[i]; }']],
  breaks: [[[2, 0]]],
  hint: 'Put a zero somewhere after the first number.',
  why: 'The numbers before the zero must get 0, because the zero is one of the others. right skipped it, so they keep a wrong product.',
  legal: (nums) => {
    if (nums.length < 2 || nums.length > 8) return 'Use 2 to 8 numbers.';
    return nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 20) || 'Every number must be from -20 to 20.';
  },
};
