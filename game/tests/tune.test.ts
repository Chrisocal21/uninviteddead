import { describe, expect, it, test } from 'vitest';
import { Trial, browserOf, chipTier, guess, judge, nextTime, older, realChip, refusal, sameChip, start, twoChips, wayOf, type Auto } from '../src/tune/rules';

const RTX = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)', LAPTOP = 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const pc = { gpu: RTX, cores: 16, memory: 8, browser: 'Chrome' }, small = { ...pc, gpu: LAPTOP };
describe('the first guess', () => {
  test.each([
    [RTX, 'high'], ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'high'], ['ANGLE (AMD, AMD Radeon RX 6700 XT Direct3D11)', 'high'], ['ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11)', 'high'], ['ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics Direct3D11)', 'high'],
    ['NVIDIA GeForce GTX 980, or similar', 'high'], ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)', 'high'], ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'medium'], ['Apple GPU', 'medium'],
    [LAPTOP, 'low'], ['ANGLE (AMD, AMD Radeon(TM) 780M Graphics Direct3D11)', 'low'], ['ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)', 'low'], ['ANGLE (AMD, AMD Radeon(TM) RX Vega 11 Graphics Direct3D11)', 'low'], ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11)', 'low'], ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)', 'low'], ['ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11)', 'low'], ['ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) Direct3D11)', 'low'],
    ['ANGLE (AMD, AMD Radeon(TM) RX 6550M (0x0000743F) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'medium'], ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11)', 'medium'], ['ANGLE (NVIDIA, NVIDIA GeForce RTX 2070 with Max-Q Design Direct3D11)', 'medium'], ['ANGLE (Intel, Intel(R) Arc(TM) A370M Graphics Direct3D11)', 'medium'], ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 SUPER Direct3D11)', 'high'],
    ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'low'], ['', 'low'],
  ])('%s starts on %s', (gpu, tier) => { expect(chipTier(gpu)).toBe(tier); });
  it('goes one lower for a small processor or little memory', () => { expect(guess(pc)).toBe('high'); expect(guess({ ...pc, cores: 4 })).toBe('medium'); expect(guess({ ...pc, memory: 4 })).toBe('medium'); expect(guess({ gpu: RTX, browser: 'Firefox' })).toBe('high'); expect(guess({ ...small, cores: 2 })).toBe('low'); });
  it('does not trust a name from another chip than the one it draws on', () => { expect(sameChip(RTX, 'intel')).toBe(''); expect(sameChip(RTX, 'nvidia')).toBe(RTX); expect(sameChip(LAPTOP, 'amd')).toBe(LAPTOP); expect(sameChip(RTX, '')).toBe(RTX); });
});
describe('what it starts on', () => {
  it('is Auto until somebody picks, and then always their pick', () => { expect(start(null, null, pc)).toMatchObject({ choice: 'auto', tier: 'high', measure: true }); expect(start('auto', null, small).tier).toBe('low'); expect(start('low', null, pc)).toMatchObject({ choice: 'low', tier: 'low', measure: false }); expect(start('junk', { tier: 'nope' }, small)).toMatchObject({ choice: 'auto', tier: 'low' }); });
  it('remembers this computer, and starts over on another chip or browser', () => { const kept = judge(start(null, null, pc).auto, 70); expect(kept.done).toBe(true); expect(start(null, kept, pc).measure).toBe(false); expect(start(null, kept, { ...pc, browser: 'Firefox' }).measure).toBe(true); expect(start(null, kept, small)).toMatchObject({ tier: 'low', measure: true }); });
});
describe('after measuring', () => {
  const at = (tier: Auto['tier'], top: Auto['tier'] = 'high'): Auto => ({ on: 'x', tier, top, done: false });
  it('under 45 goes one down', () => { expect(judge(at('high'), 44)).toMatchObject({ tier: 'medium', done: false }); expect(judge(at('medium'), 20)).toMatchObject({ tier: 'low', done: true }); expect(judge(at('low'), 20)).toMatchObject({ tier: 'low', done: true }); });
  it('45 to 100 stays, so the laptop at 89 on Low stays on Low', () => { for (const fps of [45, 89, 100]) expect(judge(at('low'), fps)).toMatchObject({ tier: 'low', done: true }); });
  it('takes a fast gaming laptop from Medium up to High', () => { const fast = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Laptop GPU Direct3D11)', { auto, tier } = start(null, null, { ...pc, gpu: fast }); expect(tier).toBe('medium'); expect(judge(auto, 130).tier).toBe('high'); expect(judge(auto, 80)).toMatchObject({ tier: 'medium', done: true }); });
  it('over 100 goes one up, never two', () => { expect(judge(at('low'), 400)).toMatchObject({ tier: 'medium', done: false }); expect(judge(at('high'), 400)).toMatchObject({ tier: 'high', done: true }); });
  it('never flips back and forth, whatever it measures', () => {
    const order = ['low', 'medium', 'high'];
    for (const from of ['low', 'medium', 'high'] as const) for (let plan = 0; plan < 243; plan++) { // every run of five slow, middling and fast visits
      let a = at(from), fell = false, visits = 0;
      for (let n = plan; !a.done && visits < 9; n = Math.floor(n / 3), visits++) { const b = judge(a, [20, 70, 200][n % 3]), by = order.indexOf(b.tier) - order.indexOf(a.tier); expect(fell && by > 0).toBe(false); fell ||= by < 0; a = b; }
      expect(visits).toBeLessThan(6);
    }
  });
  it('says so in one line', () => { expect(nextTime('low', 'low')).toBe(''); expect(nextTime('low', 'medium')).toContain('can handle Medium'); expect(nextTime('high', 'medium')).toContain('Medium graphics will run smoother'); });
});
describe('measuring', () => {
  it('waits ten seconds, then takes thirty of walking only, by what a frame costs and not by the screen', () => {
    const t = new Trial(), dt = 1 / 60; let fps: number | null = null, s = 0, began = 0;
    for (; fps === null && s < 100; s += dt) { const walking = s < 20 || s > 30, hold = t.step(dt, walking); if (hold && !began) began = s; if (s > 23 && s < 29.9) expect(hold).toBe(false); if (hold) fps = t.cost(dt, walking ? 0.008 : 1); }
    expect(began).toBeCloseTo(10, 0); expect(fps).toBeCloseTo(125, 0); expect(s).toBeGreaterThan(51); expect(s).toBeLessThan(54); expect(t.step(dt, true)).toBe(false);
  });
});
describe('when it cannot run', () => {
  const win = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ', chrome = (v: number) => `AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`, safari = (v: string) => `AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v} Safari/605.1.15`, fox = (os: string, v: number) => `Mozilla/5.0 (${os}; rv:${v}.0) Gecko/20100101 Firefox/${v}.0`;
  it('knows the browser', () => { expect(browserOf(win + chrome(140))).toEqual({ name: 'Chrome', version: 140 }); expect(browserOf(`${win + chrome(140)} Edg/140.0`).name).toBe('Edge'); expect(browserOf(mac + safari('18.2'))).toEqual({ name: 'Safari', version: 18 }); });
  const all = { gpu: true, chip: true, gl: true }, oldWay = { gpu: false, chip: false, gl: true }, none = { gpu: false, chip: false, gl: false };
  it('says nothing when all is well', () => { expect(refusal(win + chrome(140), 0, all)).toBeNull(); expect(refusal(win + chrome(140), 10, all)).toBeNull(); });
  it('takes the new way where there is one, and the older one everywhere else', () => {
    expect(wayOf(all)).toBe('webgpu'); expect(wayOf({ ...all, gl: false })).toBe('webgpu'); expect(wayOf(oldWay)).toBe('webgl2'); expect(wayOf({ gpu: true, chip: false, gl: true })).toBe('webgl2'); expect(wayOf(none)).toBeNull(); expect(wayOf({ gpu: true, chip: false, gl: false })).toBeNull();
    expect(wayOf(all, true)).toBe('webgl2'); expect(wayOf({ ...all, gl: false }, true)).toBe('webgpu'); // compatibility mode, if there is anything to fall back on
  });
  it('lets every browser on a computer play that has either', () => {
    for (const ua of [win + chrome(100), mac + safari('18.2'), fox('Windows NT 10.0; Win64; x64', 130), fox('Macintosh; Intel Mac OS X 10.15', 140), fox('X11; Linux x86_64', 150)]) { expect(refusal(ua, 0, oldWay)).toBeNull(); expect(refusal(ua, 0, none)).toContain('graphics acceleration'); }
    expect(refusal(fox('X11; Linux x86_64', 150), 0, none)).toContain('Firefox'); expect(older(fox('X11; Linux x86_64', 150))).toContain('A new Chrome or Edge'); expect(older(win + chrome(100))).toContain('The newest Chrome');
  });
  it('knows a graphics chip from a processor that plays one', () => { for (const no of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)']) expect(realChip(no)).toBe(false); for (const yes of [RTX, LAPTOP, 'Apple GPU', '']) expect(realChip(yes)).toBe(true); });
  it('tells phones and tablets first, also an iPad that says it is a Mac', () => { expect(refusal(`Mozilla/5.0 (Linux; Android 15) ${chrome(140)}`, 5, all)).toContain('needs a computer'); expect(refusal(mac + safari('26.0'), 5, all)).toContain('needs a computer'); });
  it('tips off people whose laptop may have a second chip', () => { expect(twoChips(LAPTOP, win)).toContain('High performance'); expect(twoChips(RTX, win)).toBe(''); expect(twoChips('Apple GPU', mac)).toBe(''); });
});
