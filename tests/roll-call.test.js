const test = require("node:test");
const assert = require("node:assert/strict");
const RollCall = require("../roll-call/js/engine.js");
const { PRESIDENTS } = require("../roll-call/js/quizzes/presidents.js");

test("presidents data is complete", () => {
  assert.equal(PRESIDENTS.slots.length, 47);
  assert.equal(Object.keys(PRESIDENTS.answers).length, 45);
  PRESIDENTS.slots.forEach((slot, i) => {
    assert.equal(slot.label, `#${i + 1}`);
    assert.ok(PRESIDENTS.answers[slot.answer], `slot ${slot.label} has an unknown answer`);
  });
  const used = new Set(PRESIDENTS.slots.map((s) => s.answer));
  assert.equal(used.size, 45, "every person has a slot");
  const twice = PRESIDENTS.slots.filter((s) => s.answer === "cleveland" || s.answer === "trump");
  assert.deepEqual(twice.map((s) => s.label), ["#22", "#24", "#45", "#47"]);
});

test("no name fills in partway through typing someone else's name", () => {
  // Answers fill in as you type, so "Grant" must not be the first letters of
  // someone else's name or that person could never be typed.
  const index = RollCall.buildIndex(PRESIDENTS);
  for (const [key, owners] of index) {
    for (const [other, otherOwners] of index) {
      if (other !== key && other.startsWith(key)) {
        for (const id of otherOwners) {
          assert.ok(owners.has(id), `"${key}" fills in before "${other}" can be typed`);
        }
      }
    }
  }
});

test("every answer has a board label", () => {
  for (const [id, a] of Object.entries(PRESIDENTS.answers)) assert.ok(a.short, id);
});

test("surnames, full names and nicknames all count", () => {
  const game = RollCall.createGame(PRESIDENTS);
  assert.deepEqual(game.guess("Lincoln"), { type: "found", ids: ["lincoln"] });
  assert.deepEqual(game.guess("van buren").ids, ["vanburen"]);
  assert.deepEqual(game.guess("FDR").ids, ["froosevelt"]);
  assert.deepEqual(game.guess("Ike").ids, ["eisenhower"]);
  assert.deepEqual(game.guess("John F. Kennedy").ids, ["kennedy"]);
  assert.deepEqual(game.guess("Dubya").ids, ["gwbush"]);
  assert.equal(game.found.size, 6);
});

test("a shared surname fills in everyone who has it", () => {
  const game = RollCall.createGame(PRESIDENTS);
  assert.deepEqual(game.guess("Bush").ids.sort(), ["ghwbush", "gwbush"]);
  assert.equal(game.guess("Bush Jr").type, "repeat");
  assert.deepEqual(game.guess("John Adams").ids, ["jadams"], "a first name picks one");
  assert.deepEqual(game.guess("Adams").ids, ["jqadams"], "then the surname fills the rest");
  assert.equal(game.guess("Adams").type, "repeat");
  assert.deepEqual(game.guess("Johnson").ids.sort(), ["ajohnson", "ljohnson"]);
});

test("one answer covers both of Cleveland's and Trump's terms", () => {
  const game = RollCall.createGame(PRESIDENTS);
  assert.deepEqual(game.guess("Cleveland").ids, ["cleveland"]);
  assert.equal(game.guess("Grover Cleveland").type, "repeat");
  assert.deepEqual(game.guess("trump").ids, ["trump"]);
});

test("typos are only forgiven on Enter", () => {
  const game = RollCall.createGame(PRESIDENTS);
  assert.equal(game.guess("Eisenhauer"), null);
  assert.deepEqual(game.guess("Eisenhauer", { fuzzy: true }).ids, ["eisenhower"]);
  assert.deepEqual(game.guess("Jeffersen", { fuzzy: true }).ids, ["jefferson"]);
  assert.equal(game.guess("Harison", { fuzzy: true }).ids.length, 2);
  assert.equal(game.guess("Smith", { fuzzy: true }).type, "miss");
  assert.equal(game.guess("Polc", { fuzzy: true }).type, "miss", "short names need to be exact");
  assert.equal(game.guess("   "), null);
});

test("naming everyone completes the game", () => {
  const game = RollCall.createGame(PRESIDENTS);
  for (const answer of Object.values(PRESIDENTS.answers)) game.guess(answer.name);
  assert.ok(game.isComplete());
  assert.deepEqual(game.missed(), []);
});

test("formats the clock", () => {
  assert.equal(RollCall.formatClock(600), "10:00");
  assert.equal(RollCall.formatClock(61.2), "1:02");
  assert.equal(RollCall.formatClock(-3), "0:00");
});

test("easy mode initials", () => {
  assert.equal(RollCall.initials("Abraham Lincoln"), "A. L.");
  assert.equal(RollCall.initials("Ulysses S. Grant"), "U. S. G.");
  assert.equal(RollCall.initials("George H. W. Bush"), "G. H. W. B.");
  assert.equal(RollCall.initials("Martin Van Buren"), "M. V. B.");
});

test("tracks which answers needed a hint", () => {
  const game = RollCall.createGame(PRESIDENTS);
  game.guess("Lincoln");
  assert.equal(game.hint("lincoln"), false, "a hint after naming doesn't count");
  assert.equal(game.hint("polk"), true);
  assert.equal(game.hint("polk"), false);
  game.hint("biden");
  game.guess("Polk");
  assert.ok(game.isHinted("polk"));
  assert.ok(!game.isHinted("lincoln"));
  assert.equal(game.found.size, 2);
  assert.equal(game.unaided(), 1, "Lincoln on their own, Polk with a hint, Biden not named");
});

const { AMENDMENTS } = require("../roll-call/js/quizzes/amendments.js");

test("amendments data is complete", () => {
  assert.equal(AMENDMENTS.mode, "say");
  assert.equal(AMENDMENTS.slots.length, 27);
  AMENDMENTS.slots.forEach((slot, i) => {
    assert.equal(parseInt(slot.label, 10), i + 1);
    assert.match(slot.sub, /^1[789]\d\d$/, `${slot.label} needs a ratification year`);
    const a = AMENDMENTS.answers[slot.answer];
    assert.ok(a && a.name && a.hint, `${slot.label} needs a name and a hint`);
  });
  const years = AMENDMENTS.slots.map((s) => Number(s.sub));
  assert.deepEqual(years, [...years].sort((a, b) => a - b), "ratified in order");
});

test("the quizmaster can tick answers off and undo a mis-tap", () => {
  const game = RollCall.createGame(AMENDMENTS);
  assert.equal(game.toggle("a2"), true);
  game.hint("a5");
  assert.equal(game.toggle("a5"), true);
  assert.equal(game.toggle("a7"), true);
  assert.equal(game.toggle("a7"), false, "tapping again unticks");
  assert.equal(game.found.size, 2);
  assert.equal(game.unaided(), 1);
  assert.equal(game.missed().length, 25);
});

const { MLB_TEAMS } = require("../roll-call/js/quizzes/mlb-teams.js");
const { MLB_DECADES } = require("../roll-call/js/quizzes/mlb-decades.js");

// Play a variant the way the app does: its own slots and answers.
const variantQuiz = (q, v) => ({ ...q, id: `${q.id}:${v.id}`, slots: v.slots, answers: v.answers });

test("MLB lists cover every team and decade, five categories each", () => {
  assert.equal(MLB_TEAMS.variants.length, 30);
  assert.deepEqual(MLB_DECADES.variants.map((v) => v.id), ["2000s", "2010s", "2020s"]);
  for (const [q, top] of [[MLB_TEAMS, 3], [MLB_DECADES, 10]]) {
    for (const v of q.variants) {
      const groups = {};
      for (const s of v.slots) {
        assert.ok(v.answers[s.answer], `${v.label}: ${s.answer} has no answer`);
        groups[s.group] = (groups[s.group] || 0) + 1;
      }
      assert.equal(Object.keys(groups).length, 5, `${v.label} categories`);
      for (const [g, n] of Object.entries(groups)) assert.ok(n >= top, `${v.label} ${g} has ${n}`);
    }
  }
});

test("known franchise leaders", () => {
  const nyy = MLB_TEAMS.variants.find((v) => v.label === "New York Yankees");
  const top = (group) => nyy.answers[nyy.slots.find((s) => s.group === group).answer].name;
  assert.equal(top("Home runs"), "Babe Ruth");
  assert.equal(top("Hits"), "Derek Jeter");
  assert.equal(top("Pitching wins"), "Whitey Ford");
});

test("every MLB player can be typed in, letter by letter", () => {
  for (const q of [MLB_TEAMS, MLB_DECADES]) {
    for (const v of q.variants) {
      const game = RollCall.createGame(variantQuiz(q, v));
      for (const [id, answer] of Object.entries(v.answers)) {
        if (game.isFound(id)) continue; // filled by a shared surname
        const name = answer.name;
        let done = false;
        for (let i = 1; i <= name.length && !done; i++) {
          const r = game.guess(name.slice(0, i));
          done = r && r.type === "found";
        }
        if (!done) game.guess(name, { fuzzy: true }); // Enter
        assert.ok(game.isFound(id), `${v.label}: can't type ${name}`);
      }
      assert.ok(game.isComplete(), v.label);
    }
  }
});

test("a short name waits while it could be the start of a longer one", () => {
  const quiz = { answers: { bell: { name: "Jay Bell", accept: ["Bell"] }, bellinger: { name: "Cody Bellinger", accept: ["Bellinger"] } } };
  const game = RollCall.createGame(quiz);
  assert.equal(game.guess("Bell"), null, "might be Bellinger");
  assert.deepEqual(game.guess("Bellinger").ids, ["bellinger"]);
  assert.deepEqual(game.guess("Bell").ids, ["bell"], "fills in once Bellinger is named");
  const game2 = RollCall.createGame(quiz);
  assert.deepEqual(game2.guess("Bell", { fuzzy: true }).ids, ["bell"], "Enter fills it in");
});
