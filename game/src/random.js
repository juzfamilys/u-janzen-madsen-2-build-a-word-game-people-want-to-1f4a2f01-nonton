// Word Market — a small seeded random generator (mulberry32), so a given
// seed always deals the same market and the same events. The live game uses
// a random seed; the screenshot scenes fix one.

export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    // Pick a key from a {key: weight} table, weighted by its values.
    weighted(table) {
      let total = 0;
      for (const key of Object.keys(table)) total += table[key];
      let roll = this.next() * total;
      for (const key of Object.keys(table)) {
        roll -= table[key];
        if (roll <= 0) return key;
      }
      return Object.keys(table)[0];
    },
  };
}
