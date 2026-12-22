export default {
  tempt: 'Skip the check for x and px being equal. The side is 0 then, and a square with side 0 adds nothing.',
  swap: [['        if(x==px) continue;\n', '']],
  breaks: ['add(1, 1); return count(1, 1);'],
  hint: 'Think about where the point you count from can be.',
  why: 'The point is already stored, so it finds itself with side 0. The code then takes that one point for all the other corners.',
};
