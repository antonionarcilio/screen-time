import { fakeBrowser } from 'wxt/testing/fake-browser';

interface SimulatedTab {
  id: number;
  windowId: number;
  url: string;
  incognito: boolean;
}

interface SimulatedWindow {
  id: number;
  incognito: boolean;
  activeTabId: number | undefined;
}

interface BrowserModel {
  windows: Map<number, SimulatedWindow>;
  tabs: Map<number, SimulatedTab>;
  focusedWindowId: number | null;
  nextId: number;
}

export interface SimulatedBrowser {
  openWindow(options?: { incognito?: boolean }): number;
  /** Opens a tab in a window; it becomes the window's active tab only through `activateTab`. */
  openTab(windowId: number, url: string): number;
  focusWindow(windowId: number | null): Promise<void>;
  activateTab(tabId: number): Promise<void>;
  navigate(tabId: number, url: string): Promise<void>;
}

function describeTab(model: BrowserModel, tab: SimulatedTab) {
  return { ...tab, active: model.windows.get(tab.windowId)?.activeTabId === tab.id };
}

// The fake browser alone has a single global active tab, which cannot express "active in an
// unfocused window", so the reads the tracker uses answer from the scripted model instead.
function installReads(model: BrowserModel): void {
  fakeBrowser.tabs.get = (async (tabId: number) => {
    const tab = model.tabs.get(tabId);
    if (!tab) throw new Error(`No tab with id ${tabId}`);
    return describeTab(model, tab);
  }) as never;
  fakeBrowser.tabs.query = (async (query: { windowId?: number; active?: boolean }) =>
    [...model.tabs.values()]
      .map((tab) => describeTab(model, tab))
      .filter((tab) => query.windowId === undefined || tab.windowId === query.windowId)
      .filter((tab) => query.active === undefined || tab.active === query.active)) as never;
  fakeBrowser.windows.getAll = (async () =>
    [...model.windows.values()].map((window) => ({
      id: window.id,
      incognito: window.incognito,
      focused: window.id === model.focusedWindowId,
    }))) as never;
}

function createLayoutActions(
  model: BrowserModel,
): Pick<SimulatedBrowser, 'openWindow' | 'openTab'> {
  return {
    openWindow({ incognito = false } = {}) {
      const id = model.nextId++;
      model.windows.set(id, { id, incognito, activeTabId: undefined });
      return id;
    },
    openTab(windowId, url) {
      const id = model.nextId++;
      const incognito = model.windows.get(windowId)?.incognito ?? false;
      model.tabs.set(id, { id, windowId, url, incognito });
      return id;
    },
  };
}

function createEventActions(
  model: BrowserModel,
): Pick<SimulatedBrowser, 'focusWindow' | 'activateTab' | 'navigate'> {
  return {
    async focusWindow(windowId) {
      model.focusedWindowId = windowId;
      // WINDOW_ID_NONE (-1) is what the real browser sends when focus leaves the browser.
      await fakeBrowser.windows.onFocusChanged.trigger(windowId ?? -1);
    },
    async activateTab(tabId) {
      const tab = model.tabs.get(tabId)!;
      model.windows.get(tab.windowId)!.activeTabId = tabId;
      await fakeBrowser.tabs.onActivated.trigger({ tabId, windowId: tab.windowId });
    },
    async navigate(tabId, url) {
      const tab = model.tabs.get(tabId)!;
      tab.url = url;
      await fakeBrowser.tabs.onUpdated.trigger(tabId, { url }, describeTab(model, tab) as never);
    },
  };
}

/**
 * A small scripted browser on top of the fake browser: windows with their own active tab and
 * incognito flag, tabs with URLs, and the focus state. Actions fire the matching browser events.
 *
 * @example const browser = createSimulatedBrowser(); await browser.focusWindow(browser.openWindow());
 */
export function createSimulatedBrowser(): SimulatedBrowser {
  const model: BrowserModel = {
    windows: new Map(),
    tabs: new Map(),
    focusedWindowId: null,
    nextId: 1,
  };
  installReads(model);
  return { ...createLayoutActions(model), ...createEventActions(model) };
}
