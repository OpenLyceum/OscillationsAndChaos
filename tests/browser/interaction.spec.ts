/**
 * Keyboard shortcuts, dragging and graph gestures with real input in a browser.
 *
 * Run: FUZZ_PORT=<free port> npx playwright test tests/browser/interaction.spec.ts
 */

import { expect, type Page, test } from "@playwright/test";

type Point = { x: number; y: number };
type NumberValue = { value: number };
type SceneNode = {
  center: Point;
  globalBounds: { centerX: number; centerY: number; minX: number; maxX: number };
};
type RangeValue = { min: number; max: number };
type SimView = {
  model: {
    timer: { isPlayingProperty: { value: boolean }; timeProperty: NumberValue };
    massProperty: NumberValue;
    springConstantProperty: NumberValue;
    angleProperty: NumberValue;
  };
  showVelocityProperty: { value: boolean };
  bobNode: SceneNode;
  configurableGraph: {
    graphVisibleProperty: { value: boolean };
    chartTransform: { modelXRange: RangeValue };
    chartRectangle: SceneNode;
    headerBar: SceneNode;
  };
};
type PageGlobals = { phet: { joist: { sim: { screens: { view: SimView; hasView(): boolean }[] } } } };

async function openScreen(page: Page, screen: number): Promise<void> {
  await page.goto(`/?ea&screens=${screen}`);
  await page.waitForFunction(() => {
    const phet = (globalThis as unknown as Partial<PageGlobals>).phet;
    return phet?.joist?.sim?.screens?.[0]?.hasView();
  });
  await expect(page.getByRole("button", { name: "Reset All" })).toBeAttached();
}

/** Reads something from the screen view. The function runs in the page. */
function read<T>(page: Page, reader: (view: SimView) => T): Promise<T> {
  return page.evaluate(`(${reader.toString()})(globalThis.phet.joist.sim.screens[0].view)`) as Promise<T>;
}

const readState = (page: Page) =>
  read(page, ({ model }) => ({
    time: model.timer.timeProperty.value,
    playing: model.timer.isPlayingProperty.value,
    mass: model.massProperty.value,
    k: model.springConstantProperty.value,
  }));

async function pause(page: Page): Promise<void> {
  await read(page, (view) => {
    view.model.timer.isPlayingProperty.value = false;
  });
}

/** Waits until the simulation clock has advanced by this many seconds. */
async function letSimRun(page: Page, seconds: number): Promise<void> {
  const time = () => read(page, (view) => view.model.timer.timeProperty.value);
  const start = await time();
  await expect.poll(time).toBeGreaterThan(start + seconds);
}

test.describe("shortcuts and the focused control", () => {
  test.beforeEach(({ page }) => openScreen(page, 1));

  test("Space on a checkbox toggles only the checkbox", async ({ page }) => {
    await page.getByRole("checkbox", { name: "Velocity" }).focus();
    await page.keyboard.press("Space");
    await expect.poll(() => read(page, (view) => view.showVelocityProperty.value)).toBe(true);
    expect((await readState(page)).playing).toBe(true);
  });

  test("arrows on a slider change only its value while paused", async ({ page }) => {
    await letSimRun(page, 0.3);
    await pause(page);
    const before = await readState(page);
    expect(before.time).toBeGreaterThan(0);

    await page.getByRole("slider", { name: "Mass" }).focus();
    await page.keyboard.press("ArrowLeft");
    const lighter = await readState(page);
    expect(lighter.mass).toBeLessThan(before.mass);
    expect(lighter.time).toBe(before.time);

    await page.getByRole("slider", { name: "Spring Constant" }).focus();
    await page.keyboard.press("ArrowLeft");
    const softer = await readState(page);
    expect(softer.k).toBeLessThan(before.k);
    expect(softer.mass).toBe(lighter.mass);
    expect(softer.time).toBe(before.time);

    await page.keyboard.press("ArrowRight");
    expect((await readState(page)).k).toBeGreaterThan(softer.k);
    expect((await readState(page)).time).toBe(before.time);
  });

  test("the shortcuts work when no control uses the key", async ({ page }) => {
    await page.keyboard.press("Space");
    const paused = await readState(page);
    expect(paused.playing).toBe(false);
    await page.keyboard.press("ArrowRight");
    const forward = await readState(page);
    expect(forward.time).toBeGreaterThan(paused.time);
    await page.keyboard.press("ArrowLeft");
    expect((await readState(page)).time).toBeCloseTo(paused.time, 9);
    await page.keyboard.press("r");
    await expect.poll(async () => (await readState(page)).playing).toBe(true);
  });

  test("both step buttons have their own name", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Step Forward" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Step Backward" })).toHaveCount(1);
  });
});

test("a held bob stays put while the sim plays, then swings", async ({ page }) => {
  await openScreen(page, 3);
  const bob = await read(page, (view) => ({
    x: view.bobNode.globalBounds.centerX,
    y: view.bobNode.globalBounds.centerY,
  }));
  await page.mouse.move(bob.x, bob.y);
  await page.mouse.down();
  await page.mouse.move(bob.x + 60, bob.y - 60, { steps: 4 });
  const held = await read(page, (view) => view.model.angleProperty.value);
  await letSimRun(page, 0.7);
  expect(await read(page, (view) => view.model.angleProperty.value)).toBe(held);
  await page.mouse.up();
  await expect.poll(() => read(page, (view) => view.model.angleProperty.value)).toBeLessThan(held - 0.05);
});

for (const width of [1024, 1600]) {
  test(`graph gestures follow the pointer at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: Math.round(width * 0.65) });
    await openScreen(page, 1);
    await read(page, (view) => {
      view.configurableGraph.graphVisibleProperty.value = true;
    });
    await letSimRun(page, 0.5);
    await pause(page);

    const graph = () =>
      read(page, ({ configurableGraph: { chartTransform, chartRectangle, headerBar } }) => ({
        min: chartTransform.modelXRange.min,
        length: chartTransform.modelXRange.max - chartTransform.modelXRange.min,
        chart: { x: chartRectangle.globalBounds.centerX, y: chartRectangle.globalBounds.centerY },
        chartWidth: chartRectangle.globalBounds.maxX - chartRectangle.globalBounds.minX,
        // Left of the axis menus
        header: { x: headerBar.globalBounds.minX + 12, y: headerBar.globalBounds.centerY },
      }));
    const drag = async (from: Point, dx: number) => {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + dx, from.y, { steps: 10 });
      await page.mouse.up();
    };

    const before = await graph();
    await drag(before.chart, 100);
    const panned = await graph();
    expect((before.min - panned.min) / before.length).toBeCloseTo(100 / before.chartWidth, 2);
    expect(panned.length).toBeCloseTo(before.length, 9);

    await drag(panned.header, 100);
    const moved = await graph();
    expect(moved.header.x - panned.header.x).toBeCloseTo(100, 0);
  });
}

test("zooming with the button lasts while new data arrives", async ({ page }) => {
  await openScreen(page, 1);
  await read(page, (view) => {
    view.configurableGraph.graphVisibleProperty.value = true;
  });
  await letSimRun(page, 0.5);
  const rangeLength = () =>
    read(
      page,
      ({ configurableGraph: { chartTransform } }) => chartTransform.modelXRange.max - chartTransform.modelXRange.min,
    );
  await page.getByRole("button", { name: "Zoom in" }).press("Enter");
  const zoomed = await rangeLength();
  await letSimRun(page, 0.5);
  expect(await rangeLength()).toBe(zoomed);
  await page.getByRole("button", { name: "Rescale graph to fit" }).press("Enter");
  await expect.poll(rangeLength).not.toBe(zoomed);
});
