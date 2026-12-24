import test from "node:test";
import assert from "node:assert/strict";
import Avatar from "../src/open-world/vendor/avatar.cjs";

const catalog = Avatar.catalog();
const base = Avatar.applyPreset("daiGirl");

function validDesc(desc) {
  assert.deepEqual(Object.keys(desc).sort(), Object.keys(catalog).sort());
  for (const [field, entries] of Object.entries(catalog)) {
    assert.ok(entries.some(entry => entry.id === desc[field]), `${field}: ${String(desc[field])}`);
  }
}

test("every appearance choice survives sharing without changing its ID type or other choices", () => {
  for (const [field, entries] of Object.entries(catalog)) {
    for (const { id } of entries) {
      const desc = { ...base, [field]: id };
      const before = structuredClone(desc);
      const code = Avatar.packCode(desc);
      assert.equal(code.length, 18, field);
      assert.match(code, /^A[0-9a-zA-Z_-]{17}$/);
      assert.deepEqual(Avatar.parseCode(code), desc, `${field}: ${String(id)}`);
      assert.deepEqual(desc, before, "export does not mutate the selected appearance");
    }
  }
});

test("appearance codes reject a wrong version, missing or extra fields, invalid characters and unknown choices", () => {
  const code = Avatar.packCode(base);
  for (const invalid of [null, undefined, 5, "", code.slice(0, -1), code + "0", "B" + code.slice(1), " " + code.slice(1)]) {
    assert.equal(Avatar.parseCode(invalid), null, String(invalid));
  }
  for (let i = 1; i < code.length; i++) {
    for (const badChoice of ["!", " ", "-", "_"]) {
      const invalid = code.slice(0, i) + badChoice + code.slice(i + 1);
      assert.equal(Avatar.parseCode(invalid), null, `field ${i}: ${badChoice}`);
    }
  }
});

test("named presets retain their intended clothes, colours and ages", () => {
  const expected = {
    daiGirl: { age: "young", top: "daiBlouse", topColor: 6, bottom: "skirtTube", hair: "bun", skin: 1, height: 2 },
    daiBoy: { gender: "m", top: "daiMan", topColor: 1, skin: 2, height: 4 },
    jingpoMum: { age: "middle", top: "jingpoTop", topColor: 8, skin: 3, height: 1 },
    fairYouth: { top: "tee", topColor: 7, bottom: "jeans", bottomColor: 9, hairColor: 3, shoeColor: 1 },
    oldMan: { age: "elder", topColor: 2, bottomColor: 8, skin: 4, shoeColor: 2, height: 0 },
    kid: { age: "child", top: "childVest", topColor: 3, bottom: "childShorts", shoeColor: 4, skin: 0, height: 0 },
  };
  assert.deepEqual(Object.keys(Avatar.PRESETS).sort(), Object.keys(expected).sort());
  for (const [key, selected] of Object.entries(expected)) {
    const desc = Avatar.applyPreset(key);
    validDesc(desc);
    for (const [field, value] of Object.entries(selected)) assert.equal(desc[field], value, `${key}.${field}`);
    assert.deepEqual(Avatar.parseCode(Avatar.packCode(desc)), desc);
    desc.topColor = 9;
    assert.equal(Avatar.applyPreset(key).topColor, selected.topColor, "editing a returned preset does not mutate its source");
  }
});

test("seeded random appearances are repeatable, valid and honour selected gender and age", () => {
  const selectedAge = ["child", "teen", "young", "middle", "elder"];
  for (let seed = 0; seed < 200; seed++) {
    const options = { seed: `avatar-qa-${seed}`, gender: seed % 2 ? "f" : "m", age: selectedAge[seed % selectedAge.length], festive: seed % 3 === 0 };
    const desc = Avatar.randomDesc(options);
    assert.deepEqual(Avatar.randomDesc(options), desc, "same seed and constraints reproduce a look");
    validDesc(desc);
    assert.equal(desc.gender, options.gender);
    assert.equal(desc.age, options.age);
    assert.equal(Avatar.compatible(desc.top, desc.bottom), true, `${desc.top}/${desc.bottom}`);
    assert.deepEqual(Avatar.parseCode(Avatar.packCode(desc)), desc);
  }
});
