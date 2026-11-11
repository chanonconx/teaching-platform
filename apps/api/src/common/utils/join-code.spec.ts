import {
  generateJoinCode,
  JOIN_CODE_CHARSET,
  JOIN_CODE_LENGTH,
  normalizeJoinCode,
} from './join-code';

describe('join-code', () => {
  it('generates 6 chars from the safe charset', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateJoinCode();
      expect(code).toHaveLength(JOIN_CODE_LENGTH);
      for (const ch of code) expect(JOIN_CODE_CHARSET).toContain(ch);
      expect(code).not.toMatch(/[0O1I]/);
    }
  });

  it('is reasonably unique', () => {
    const set = new Set(Array.from({ length: 1000 }, () => generateJoinCode()));
    expect(set.size).toBeGreaterThan(990);
  });

  it('normalizes user input', () => {
    expect(normalizeJoinCode('  abc234 ')).toBe('ABC234');
    expect(normalizeJoinCode(undefined as any)).toBe('');
  });
});
