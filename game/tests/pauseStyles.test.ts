import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the pause menu styles', () => {
  it('hide nothing of the game once you are back in it', () => { // the cover stays "paused" after the first pause, and is only "gone"
    const rules = readFileSync(new URL('../src/menu/pause.css', import.meta.url), 'utf8').match(/body:has\(#cover\.paused[^{]*\{/g) ?? [];
    expect(rules.length).toBeGreaterThan(0); for (const r of rules) expect(r).toContain(':not(.gone)');
  });
});
