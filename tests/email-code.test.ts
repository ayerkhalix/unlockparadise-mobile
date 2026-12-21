import assert from "node:assert/strict";
import test from "node:test";
import { emailCodeDigits, emailCodeLength } from "../src/lib/auth/email-code";

test("email verification keeps leading zeroes and accepts a formatted code", () => {
  assert.equal(emailCodeLength, 8);
  assert.equal(emailCodeDigits(" 0123-4567 ", "", 0), "01234567");
  assert.equal(emailCodeDigits("12345678", "2", 1), "12345678");
  assert.equal(emailCodeDigits("123456789", "", 0), "");
});

test("a complete keyboard suggestion can replace partial or selected digits", () => {
  assert.equal(emailCodeDigits("1201234567", "12", 2), "01234567");
  assert.equal(emailCodeDigits("1012345673", "123", 1), "01234567");
  assert.equal(emailCodeDigits("10123456723", "123", 1), "01234567");
  assert.equal(emailCodeDigits("012345679", "01234567", 8), "01234567");
});

test("typing, edits and deletion work without numeric coercion", () => {
  assert.equal(emailCodeDigits("03", "0", 1), "03");
  assert.equal(emailCodeDigits("02", "03", 1), "02");
  assert.equal(emailCodeDigits("0", "02", 2), "0");
  assert.equal(emailCodeDigits("", "0", 1), "");
});
