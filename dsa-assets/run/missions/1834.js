export default {
  tempt: 'Sort the tasks by the time they arrive. After that, the place in the sorted list is the number of the task.',
  swap: [['{t[next][1],t[next][2]}', '{t[next][1],next}']],
  breaks: [[[[2, 1], [1, 1]]]],
  hint: 'Look at the order in which the example lists its tasks.',
  why: 'Sorting moves the tasks. The answer needs the old index of each task, but the shortcut writes down next, its place after sorting.',
  legal: (tasks) => {
    if (!tasks.length || tasks.length > 8) return 'Use 1 to 8 tasks.';
    return tasks.every((t) => Array.isArray(t) && t.length === 2 && t.every((x) => Number.isInteger(x) && x >= 1 && x <= 99)) || 'Each task needs two whole numbers from 1 to 99.';
  },
};
