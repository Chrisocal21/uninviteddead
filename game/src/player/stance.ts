/** Standing, crouching and crawling: what each key press does to it. Pure rules. */
export type Mode = 'stand' | 'crouch' | 'crawl';
export type Asked = { /** Pressed since last time. */ crouch: boolean; crawl: boolean; jump: boolean; /** Held now. */ run: boolean; crouchHeld: boolean };
export class Stance {
  mode: Mode = 'stand';
  /** `hold`: crouch only for as long as the key is down. True if the jump still counts: from low down, it only gets you up. */
  update(a: Asked, hold: boolean): boolean {
    if (a.crawl) this.mode = this.mode === 'crawl' ? 'stand' : 'crawl';
    else if (hold) { if (this.mode !== 'crawl' || a.crouch) this.mode = a.crouchHeld ? 'crouch' : 'stand'; }
    else if (a.crouch) this.mode = this.mode === 'crouch' ? 'stand' : 'crouch';
    if (a.run && !(hold && a.crouchHeld)) this.mode = 'stand';
    if (a.jump && this.mode !== 'stand') { this.mode = 'stand'; return false; }
    return a.jump;
  }
}
