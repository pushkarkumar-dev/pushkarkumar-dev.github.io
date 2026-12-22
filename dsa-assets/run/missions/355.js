export default {
  tempt: 'A newer tweet has a larger id, so let the heap sort by tweet id. The time is not needed.',
  swap: [['(a,b)->b[1]-a[1]', '(a,b)->b[0]-a[0]']],
  breaks: ['postTweet(1, 9); postTweet(1, 4); return getNewsFeed(1);'],
  hint: 'You choose the ids of the tweets. Must they go up?',
  why: 'The heap now gives the largest id first. The newest tweet is the one with the largest time, and its id can be any number.',
};
