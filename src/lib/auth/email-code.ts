// Match the project's Supabase Auth email OTP length. Keep leading zeroes.
export const emailCodeLength = 8;

export function emailCodeDigits(raw: string, previous: string, cursor: number) {
  const digits = raw.replace(/\D/g, "");
  // Some keyboards insert their suggestion at the caret instead of replacing
  // unfinished input. Treat an entire pasted code as a replacement.
  if (digits.length > emailCodeLength && previous.length) {
    const start = Math.min(cursor, previous.length);
    const end = start + emailCodeLength;
    if (
      digits.length >= end &&
      digits.startsWith(previous.slice(0, start)) &&
      (digits.slice(end) === previous.slice(start) ||
        (start < previous.length &&
          digits.slice(end) === previous.slice(start + 1)))
    ) {
      return digits.slice(start, end);
    }
    return previous;
  }
  return digits.length <= emailCodeLength ? digits : previous;
}
