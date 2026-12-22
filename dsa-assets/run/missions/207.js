export default {
  tempt: 'Start one search at course 0. It follows the links to the other courses, so the loop is not needed.',
  swap: [
    ['for (int i=0;i<numCourses;i++) if(!dfs(i)) return false;', 'if(!dfs(0)) return false;'],
  ],
  breaks: [[3, [[1, 2], [2, 1]]]],
  hint: 'Can the links from course 0 lead to every other course?',
  why: 'The search from course 0 never gets to the circle, so nobody sees it. The search must start from every course.',
  legal: (numCourses, prerequisites) => {
    if (!Number.isInteger(numCourses) || numCourses < 1 || numCourses > 8) return 'Use 1 to 8 courses.';
    if (prerequisites.length > 12) return 'Use at most 12 prerequisites.';
    if (!prerequisites.every((p) => Array.isArray(p) && p.length === 2)) return 'Every prerequisite is a pair of two courses.';
    if (!prerequisites.flat().every((x) => Number.isInteger(x) && x >= 0 && x < numCourses)) return `Courses go from 0 to ${numCourses - 1}.`;
    if (prerequisites.some(([a, b]) => a === b)) return 'A course cannot be its own prerequisite.';
    return new Set(prerequisites.map(String)).size === prerequisites.length || 'Use every pair only once.';
  },
};
