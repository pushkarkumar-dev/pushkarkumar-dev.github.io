export default {
  tempt: 'In remove, take val out of the map first, then move the last number into the gap. The order should not matter.',
  swap: [
    ['    list.set(idx,last); valToIdx.put(last,idx);', '    valToIdx.remove(val); list.set(idx,last); valToIdx.put(last,idx);'],
    ['list.remove(list.size()-1); valToIdx.remove(val); return true;', 'list.remove(list.size()-1); return true;'],
  ],
  breaks: ['insert(10); remove(10); insert(10); return list.size();'],
  hint: 'Which number has no other number to take its place?',
  why: 'When val is the last number, last is val itself. The put writes it back into the map, so the set thinks it is still there.',
};
