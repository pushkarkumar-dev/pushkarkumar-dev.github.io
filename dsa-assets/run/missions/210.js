export default {
  tempt: 'One visited mark is enough. If a course has been seen before, skip it and go on.',
  swap: [
    ['if(state[u]==1) return false; if(state[u]==2) return true;', 'if(state[u]!=0) return true;'],
  ],
  breaks: [[2, [[1, 0], [0, 1]]]],
  hint: 'The courses in the example can all be finished. Is that always so?',
  why: 'Meeting a course that is still being visited means there is a circle. The shortcut skips it and returns an order that cannot work.',
  legal: (numCourses, prerequisites) => {
    if (!Number.isInteger(numCourses) || numCourses < 1 || numCourses > 8) return 'Use 1 to 8 courses.';
    if (prerequisites.length > 12) return 'Use at most 12 prerequisites.';
    if (!prerequisites.every((p) => Array.isArray(p) && p.length === 2)) return 'Every prerequisite is a pair of two courses.';
    if (!prerequisites.flat().every((x) => Number.isInteger(x) && x >= 0 && x < numCourses)) return `Courses go from 0 to ${numCourses - 1}.`;
    if (prerequisites.some(([a, b]) => a === b)) return 'A course cannot be its own prerequisite.';
    return new Set(prerequisites.map(String)).size === prerequisites.length || 'Use every pair only once.';
  },
};
