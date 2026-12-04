import { describe, expect, it } from 'vitest';
import { romanToChords } from './keys';
import { tonicName } from './notes';
import { PATTERNS } from './progressions';

describe('PATTERNS', () => {
  it('五个常用套路，顺序固定', () => {
    expect(PATTERNS.map((p) => p.name.zh)).toEqual(['I–V–vi–IV', 'vi–IV–I–V', 'ii–V–I', '卡农进行', '12 小节布鲁斯']);
    expect(PATTERNS.map((p) => p.name.en)).toEqual(['I–V–vi–IV', 'vi–IV–I–V', 'ii–V–I', 'Canon progression', '12-bar blues']);
    expect(PATTERNS.map((p) => p.romans.length)).toEqual([4, 4, 3, 8, 12]);
  });

  it('每个套路在 12 个大调里都换算得出来', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const p of PATTERNS) expect(romanToChords(p.romans, tonicName(pc, 'major'))).not.toBeNull();
    }
  });
});
