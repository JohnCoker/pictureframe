const fs = require('fs'),
      { execSync } = require('child_process'),
      Sequence = require("../lib/sequence.js"),
      Pictures = require("../lib/pictures.js"),
      { SAMPLES, clearConfig } = require("./samples.js");

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

describe("sequence", function() {
  describe("EPOCH", function() {
    it("must be defined", function() {
      expect(Sequence.EPOCH).toBeDefined();
      expect(typeof Sequence.EPOCH).toBe('object');
      expect(Sequence.EPOCH instanceof Date).toBe(true);
    });
  });

  describe("dateToNumber", function() {
    it("must not convert invalid values", function() {
      expect(Sequence.dateToNumber()).not.toBeDefined();
      expect(Sequence.dateToNumber(new Date(1900, 0, 1))).toBe(0);
    });
    it("must start at 1", function() {
      expect(Sequence.dateToNumber(Sequence.EPOCH)).toBe(1);
    });
    it("must handle epoch year", function() {
      expect(Sequence.dateToNumber(new Date(2000, 1, 28))).toBe(59);
      expect(Sequence.dateToNumber(new Date(2000, 1, 29))).toBe(60);
      expect(Sequence.dateToNumber(new Date(2000, 2, 1))).toBe(61);
    });
    it("must handle leap year", function() {
      const n0 = Sequence.dateToNumber(new Date(2003, 11, 31));
      expect(n0).toBe(366 + 365 + 365 + 365);
      expect(Sequence.dateToNumber(new Date(2004, 1, 28))).toBe(n0 + 59);
      expect(Sequence.dateToNumber(new Date(2004, 1, 29))).toBe(n0 + 60);
      expect(Sequence.dateToNumber(new Date(2004, 2, 1))).toBe(n0 + 61);
    });
    it("must handle regular years", function() {
      const n0 = Sequence.dateToNumber(new Date(2002, 11, 31));
      expect(n0).toBe(366 + 365 + 365);
      expect(Sequence.dateToNumber(new Date(2003, 1, 28))).toBe(n0 + 59);
      expect(Sequence.dateToNumber(new Date(2003, 2, 1))).toBe(n0 + 60);
    });
    it("must handle entire day", function() {
      const n0 = Sequence.dateToNumber(new Date(2017, 9, 19));
      expect(n0).toBeGreaterThan(17 * 365);
      expect(n0).toBeLessThan(18 * 365);
      for (let i = 0; i < 1000; i++) {
        let h = Math.round(Math.random() * 23);
        let m = Math.round(Math.random() * 59);
        let s = Math.round(Math.random() * 59);
        expect(Sequence.dateToNumber(new Date(2017, 9, 19, h, m, s))).toBe(n0);
      }
    });
  });

  describe("todayToNumber", function() {
    it("must match today", function() {
      let n = Sequence.todayToNumber();
      expect(n).toBeDefined();
      expect(n).toBeGreaterThan(0);
      expect(n).toBe(Sequence.dateToNumber(new Date()));
    });
  });

  describe("numberToDate", function() {
    it("must not convert invalid values", function() {
      expect(Sequence.numberToDate()).not.toBeDefined();
      expect(Sequence.numberToDate(-1)).not.toBeDefined();
      expect(Sequence.numberToDate('one')).not.toBeDefined();
      expect(Sequence.numberToDate(NaN)).not.toBeDefined();
    });
    it("must start at 1", function() {
      expect(Sequence.numberToDate(1)).toEqual(Sequence.EPOCH);
    });
    it("must handle epoch year", function() {
      expect(Sequence.numberToDate(59)).toEqual(new Date(2000, 1, 28));
      expect(Sequence.numberToDate(60)).toEqual(new Date(2000, 1, 29));
      expect(Sequence.numberToDate(61)).toEqual(new Date(2000, 2, 1));
    });
    it("must handle leap year", function() {
      const n0 = Sequence.dateToNumber(new Date(2003, 11, 31));
      expect(Sequence.numberToDate(n0 + 59)).toEqual(new Date(2004, 1, 28));
      expect(Sequence.numberToDate(n0 + 60)).toEqual(new Date(2004, 1, 29));
      expect(Sequence.numberToDate(n0 + 61)).toEqual(new Date(2004, 2, 1));
    });
    it("must handle regular years", function() {
      const n0 = Sequence.dateToNumber(new Date(2002, 11, 31));
      expect(Sequence.numberToDate(n0 + 59)).toEqual(new Date(2003, 1, 28));
      expect(Sequence.numberToDate(n0 + 60)).toEqual(new Date(2003, 2, 1));
    });
  });

  describe("initial setup", function() {
    describe("empty", function() {
      it("number", function() {
        let seq = new Sequence(0);
        expect(seq.length).toBe(0);
        expect(seq.increment).toBe(1);
      });
      it("config", function() {
        let seq = new Sequence({ length: 0, increment: 30, selector: 'rotate' });
        expect(seq.length).toBe(0);
        expect(seq.increment).toBe(30);
      });
      it("pictures", function() {
        let pictures = new Pictures(SAMPLES);
        let seq = new Sequence({ pictures, selector: 'unshown' });
        expect(seq.length).toBe(0);
        expect(seq.index(1)).toBe(0);

        pictures.reload();
        seq.length = pictures.length;
        expect(seq.length).toBe(3);
        expect(pictures.byIndex(seq.index(1))).toBeDefined();
      });
    });
    describe("with length value", function() {
      it("setup", function() {
        let seq = new Sequence(22);
        expect(seq.length).toBe(22);

        expect(seq.increment).toBe(1);

        expect(typeof seq.increment).toBe('number');
        expect(seq.config).toEqual({ length: 22, increment: 1, selector: 'rotate' });
      });
    });
    describe("with config length only", function() {
      it("setup", function() {
        let seq = new Sequence({ length: 34 });
        expect(seq.length).toBe(34);
        expect(seq.increment).toBe(3);
        expect(seq.config).toEqual({ length: 34, increment: 3, selector: 'rotate' });
      });
    });
    describe("with full config", function() {
      it("object", function() {
        let config = { length: 47, increment: 24, selector: 'random' };
        let seq = new Sequence(config);
        expect(seq.length).toBe(47);
        expect(seq.increment).toBe(24);
        expect(seq.config).toEqual({ ...config, selector: 'random' });
      });
    });
    describe("with pictures", function() {
      it("object", function() {
        let pictures = new Pictures(SAMPLES);
        pictures.reload();
        let config = { pictures, selector: 'unshown' };
        let seq = new Sequence(config);
        expect(seq.length).toBe(pictures.length);
        expect(seq.pictures).toBe(pictures);
        expect(seq.config).toEqual({ length: pictures.length, increment: 1, selector: 'unshown' });
      });
    });
  });

  describe("set selector", function() {
    let pictures = new Pictures(SAMPLES);
    pictures.reload();
    ['rotate', 'random', 'unshown'].forEach(name => {
      it(name, function() {
        let seq = new Sequence({ pictures, selector: name == 'random' ? 'rotate' : 'random' });
        seq.selector = name;
        expect(seq.selector).toBe(name);
      });
    });
    it("invalid", function() {
      expect(() => { new Sequence(3).selector = 'other'; }).toThrow();
    });
  });

  describe("set length", function() {
    describe("longer", function() {
      let seq = new Sequence(50);
      it("setup", function() {
        expect(seq.length).toBe(50);
        expect(seq.increment).toBe(3);
      });
      it("resize", function() {
        seq.length = 100;
        expect(seq.length).toBe(100);
        expect(seq.increment).toBe(7);
      });
    });
    describe("shorter", function() {
      let seq = new Sequence(121);
      it("setup", function() {
        expect(seq.length).toBe(121);
        expect(seq.increment).toBe(5);
      });
      it("resize", function() {
        seq.length = 65;
        expect(seq.length).toBe(65);
        expect(seq.increment).toBe(3);
      });
    });
  });

  describe("index", function() {
    function loop(seq, counts) {
      if (counts == null)
        counts = new Array(seq.length).fill(0);
      const n0 = 1 + Math.floor(Math.random() * 100);
      for (let i = 0; i < seq.length; i++) {
        let n = seq.index(n0 + i);
        expect(n).toBeGreaterThan(-1);
        expect(n).toBeLessThan(seq.length);
        expect(n).toMatch(/^\d+$/);
        counts[n]++;
      }
      return counts;
    }
    function loops(seq, n) {
      let counts = loop(seq);
      for (let i = 1; i < n; i++)
        loop(seq, counts);
      return counts;
    }
    function summarize(counts) {
      let sum = counts.reduce((s, c) => s + c, 0);
      let min, max;
      counts.forEach((c, i) => {
        if (i == 0)
          min = max = c;
        else {
          if (c < min)
            min = c;
          if (c > max)
            max = c;
        }
      });
      return {
        length: counts.length,
        min, max, sum,
        avg: sum / counts.length,
      }
    }

    describe('rotate', function() {
      for (let length = 3; length < 1000; length = Math.floor(length * 1.414)) {
        describe("length " + length, function() {
          let seq = new Sequence(length);
          it("setup", function() {
            expect(seq.length).toBe(length);
            expect(seq.increment).toBeGreaterThan(0);
            expect(seq.increment).toBeLessThan(length);
            expect(seq.increment).toMatch(/^\d+$/);
            expect(seq.selector).toBe('rotate');
          });
          let counts
          it("first loop", function() {
            counts = loop(seq);
            for (let i = 0; i < length; i++)
              expect(counts[i]).toBe(1);
          });
          it("second loop", function() {
            loop(seq, counts);
            for (let i = 0; i < length; i++)
              expect(counts[i]).toBe(2);
          });
        });
      }
    });
    describe('random', function() {
      const N = 51;
      let seq = new Sequence({ length: N, selector: 'random' });
      it("setup", function() {
        expect(seq.length).toBe(N);
        expect(seq.selector).toBe('random');
      });
      it("distribution", function() {
        const M = 500;
        let counts = loops(seq, M);
        let stats = summarize(counts);
        expect(stats.length).toBe(N);
        expect(stats.sum).toBe(N * M);
        expect(stats.avg).toBeGreaterThan(M / 100);
        expect(stats.min).toBeGreaterThan(stats.avg * 0.33);
        expect(stats.max).toBeLessThan(stats.avg * 1.5);
      });
    });
    describe('unshown', function() {
      clearConfig(SAMPLES.pictures);
      let pictures = new Pictures(SAMPLES);
      pictures.reload();
      pictures.switch('watch.jpeg');
      execSync('sleep 1');
      pictures.switch('drops.jpg');
      let seq = new Sequence({ pictures, selector: 'unshown' });
      it("setup", function() {
        expect(seq.length).toBe(pictures.length);
        expect(seq.selector).toBe('unshown');
        expect(pictures.byIndex(0).file).toBe('balloons.png');
        expect(pictures.byIndex(1).file).toBe('drops.jpg');
        expect(pictures.byIndex(2).file).toBe('watch.jpeg');
      });
      it("only unshown", function() {
        let counts = loop(seq);
        expect(counts.length).toBe(3);
        expect(counts[0]).toBe(pictures.length);
        expect(counts[1]).toBe(0);
        expect(counts[2]).toBe(0);
      });
      it("all shown", function() {
        const M = 10_000;
        pictures.switch('balloons.png');
        execSync('sleep 1');
        let counts = loops(seq, M);
        console.log(counts);
        expect(counts.length).toBe(3);
        expect(counts[2]).toBeGreaterThan(0);
        expect(counts[0]).toBeLessThan(counts[1]);
        expect(counts[0]).toBeLessThan(counts[2]);
        expect(counts[1]).toBeLessThan(counts[2]);
      });
      it("favors longest ago with many pictures", function() {
        const N = 500, DRAWS = 10_000;
        let many = new Pictures(SAMPLES);
        // index 0 was shown the longest ago
        many.$list = Array.from({ length: N }, (_, i) => ({
          file: `${i}.jpg`,
          lastShown: new Date(2020, 0, 1 + i),
        }));
        let seq = new Sequence({ pictures: many, selector: 'unshown' });
        // a realistic day number, since it must not affect the weighting (fixed so draws repeat)
        let today = Sequence.dateToNumber(new Date(2026, 0, 1));
        let counts = new Array(N).fill(0);
        for (let n = 0; n < DRAWS; n++)
          counts[seq.index(today + n)]++;

        let share = (from, to) => counts.slice(from, to).reduce((s, c) => s + c, 0) / DRAWS;
        let expected = (from, to) => Math.log((to + 1) / (from + 1)) / Math.log(N + 1);
        [[0, 1], [1, 10], [10, 50], [50, 250], [250, N]].forEach(([from, to]) =>
          expect(share(from, to)).toBeCloseTo(expected(from, to), 1));
      });
    });
  });

  describe("save/load", function() {
    const path = "/tmp/sequence.json";
    it("prepare", function() {
      if (fs.existsSync(path))
        fs.unlinkSync(path);
    });

    it("no file", function() {
      let sequence = Sequence.loadConfig(path);
      expect(sequence).not.toBeDefined();
    });

    let orig;
    it("setup", function() {
      let sequence = new Sequence(77);
      orig = sequence.config;
      expect(orig.length).toBe(77);
      sequence.saveConfig(path);
    });
    it("load/save", function() {
      let sequence = Sequence.loadConfig(path);
      expect(sequence).toBeDefined();
      expect(sequence.length).toBe(orig.length);
      expect(sequence.increment).toBe(orig.increment);
      sequence.saveConfig();
    });
    it("reload", function() {
      let sequence = Sequence.loadConfig(path);
      expect(sequence).toBeDefined();
      expect(sequence.length).toBe(orig.length);
      expect(sequence.increment).toBe(orig.increment);
    });
    it("picture count changed", function() {
      let saved = new Sequence({ length: 200, selector: 'rotate' });
      expect(saved.increment).toBe(7);
      saved.saveConfig(path);

      // 7 is not coprime with 105, so keeping it would skip pictures
      let pictures = new Pictures(SAMPLES);
      pictures.$list = Array.from({ length: 105 }, (_, i) => ({ file: `${i}.jpg` }));
      let sequence = Sequence.loadConfig(path, pictures);
      expect(sequence.length).toBe(105);
      expect(sequence.increment).toBe(new Sequence(105).increment);
      let chosen = new Set(pictures.$list.map((_, i) => sequence.index(i + 1)));
      expect(chosen.size).toBe(105);
    });
  });
});
