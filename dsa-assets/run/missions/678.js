export default {
  tempt: 'Let lo go below zero. If it is zero or less at the end, every open bracket can be closed.',
  swap: [
    ["else if(c==')'){lo=Math.max(lo-1,0);hi--;}", "else if(c==')'){lo--;hi--;}"],
    ['else{lo=Math.max(lo-1,0);hi++;}', 'else{lo--;hi++;}'],
    ['return lo==0;', 'return lo<=0;'],
  ],
  breaks: [['*(']],
  hint: 'Think about the order of the star and the bracket.',
  why: 'A "(" can only be closed by something after it. When lo is below zero, a later "(" counts as closed already.',
  legal: (s) => /^[()*]{1,12}$/.test(s) || 'Use 1 to 12 characters, only ( and ) and *.',
};
