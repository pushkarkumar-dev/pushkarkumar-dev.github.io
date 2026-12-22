export default {
  tempt: 'A put on a key that is already there replaces the old value, so removing the key first is not needed.',
  swap: [['cache.remove(key); cache.put(key,val);', 'cache.put(key,val);']],
  breaks: ['LRUCache c = new LRUCache(2); c.put(1, 10); c.put(2, 20); c.put(1, 11); c.put(3, 30); return c.get(1);'],
  hint: 'A get makes a key recent. What else counts as using a key?',
  why: 'A put on an old key also counts as using it. Without the remove, the key keeps its old place in line and is thrown out too early.',
};
