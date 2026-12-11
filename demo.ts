// Demo specs import from this file by absolute path, never '@playwright/test':
// a spec inside another project's checkout would otherwise load that project's own Playwright.
// App-specific fixtures (seeding, consent, mocks) extend `test` in a file of their own.
import { expect, test as base, type Locator } from '@playwright/test';

const TYPING_DELAY_MS = Number(process.env.DEMO_TYPING_DELAY ?? 40);
// Covers the app's fade-in once the first target is visible
const PAGE_SETTLE_MS = Number(process.env.DEMO_PAGE_SETTLE ?? 800);
// How long the video shows the page before the first gesture
const OPENING_HOLD_MS = Number(process.env.DEMO_OPENING_HOLD ?? 600);
const GLIDE_MS = Number(process.env.DEMO_GLIDE ?? 600);
const PRESS_MS = Number(process.env.DEMO_PRESS ?? 400);

export interface User {
  // Opens the page and waits for `ready` to be visible; the first call starts the video there
  open: (path: string, ready: Locator) => Promise<void>;
  click: (target: Locator) => Promise<void>;
  // Clicks the field, then types one key at a time
  type: (target: Locator, text: string) => Promise<void>;
  // Clicks the field, then inserts the text at once, as a paste does; for values the user would not type, such as a generated email
  paste: (target: Locator, text: string) => Promise<void>;
}

export const test = base.extend<{ user: User }>({
  // Each gesture: the cursor glides to the target with no marker, then the click draws the marker
  user: async ({ page }, use, testInfo) => {
    let recording = false;

    // `duration` is also the cursor's travel time and the pause before each action
    const glide = { cursor: 'pointer', duration: GLIDE_MS, style: { title: 'display: none' } } as const;
    const press = {
      cursor: 'pointer',
      duration: PRESS_MS,
      style: {
        point:
          'width: 28px; height: 28px; border-radius: 50%; background: rgba(140, 116, 255, .35); border: 2px solid rgb(140, 116, 255)',
        highlight: 'outline: 2px solid rgb(140, 116, 255); border-radius: 4px',
        // No captions in demo videos: explanations go next to the video
        title: 'display: none',
      },
    } as const;

    const clickLikeUser = async (target: Locator) => {
      await page.screencast.showActions(glide);
      await target.hover();
      await page.screencast.showActions(press);
      await target.click();
    };

    await use({
      open: async (path, ready) => {
        await page.goto(path);
        await expect(ready).toBeVisible();
        await page.waitForTimeout(PAGE_SETTLE_MS);
        if (!recording) {
          await page.screencast.start({
            path: testInfo.outputPath('video.webm'),
            size: page.viewportSize() ?? undefined,
            quality: 100,
          });
          recording = true;
          await page.waitForTimeout(OPENING_HOLD_MS);
        }
      },
      click: clickLikeUser,
      type: async (target, text) => {
        await clickLikeUser(target);
        await page.keyboard.type(text, { delay: TYPING_DELAY_MS });
      },
      paste: async (target, text) => {
        await clickLikeUser(target);
        await page.keyboard.insertText(text);
      },
    });

    // Saves the video, also when the test failed
    if (recording) await page.screencast.stop();
  },
});

export { expect };
