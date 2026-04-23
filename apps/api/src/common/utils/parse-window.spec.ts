import { parseWindow } from './parse-window';

describe('parseWindow', () => {
  it('parses seconds', () => {
    expect(parseWindow('30s')).toBe(30_000);
  });

  it('parses minutes', () => {
    expect(parseWindow('5m')).toBe(300_000);
  });

  it('parses hours', () => {
    expect(parseWindow('1h')).toBe(3_600_000);
  });

  it('parses days', () => {
    expect(parseWindow('7d')).toBe(604_800_000);
  });

  it('throws on invalid format', () => {
    expect(() => parseWindow('abc')).toThrow('Invalid time window format');
    expect(() => parseWindow('10x')).toThrow('Invalid time window format');
    expect(() => parseWindow('')).toThrow('Invalid time window format');
  });
});
