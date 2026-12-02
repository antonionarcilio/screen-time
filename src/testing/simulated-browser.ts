import { fakeBrowser } from 'wxt/testing/fake-browser';

interface SimulatedTab {
  id: number;
  windowId: number;
  url: string;
  incognito: boolean;
  audible: boolean;
}

interface SimulatedWindow {
  id: number;
  incognito: boolean;
  activeTabId: number | undefined;
  fullscreen: boolean;
}

interface BrowserModel {
  windows: Map<number, SimulatedWindow>;
  tabs: Map<number, SimulatedTab>;
  focusedWindowId: number | null;
  nextId: number;
  inactiveSeconds: number;
  screenLocked: boolean;
  detectionIntervalSeconds: number;
  redirects: Array<{ tabId: number; url: string }>;
  badge: { text: string; color: string | null };
}

type IdleState = 'active' | 'idle' | 'locked';

export interface SimulatedBrowser {
  openWindow(options?: { incognito?: boolean }): number;
  /** Opens a tab in a window; it becomes the window's active tab only through `activateTab`. */
  openTab(windowId: number, url: string, options?: { audible?: boolean }): number;
  /**
   * Focus moves to a window (null: leaves the browser) and the focus event fires. `silent` moves it
   * without the event: the browser did report it but the worker never got it (observed on Linux,
   * where Chrome can send "no window" and then nothing for the window that got the focus back).
   */
  focusWindow(windowId: number | null, options?: { silent?: boolean }): Promise<void>;
  activateTab(tabId: number): Promise<void>;
  navigate(tabId: number, url: string): Promise<void>;
  /** The user has had no input for this long; reports `idle` once it reaches the threshold. */
  userInactiveFor(seconds: number): Promise<void>;
  userActive(): Promise<void>;
  lockScreen(): Promise<void>;
  unlockScreen(): Promise<void>;
  /**
   * The window enters or leaves full screen and the bounds event fires for it. `silent` changes the
   * state without any event (a missed or unsupported event), for the heartbeat backstop.
   */
  setWindowFullscreen(
    windowId: number,
    fullscreen: boolean,
    options?: { silent?: boolean },
  ): Promise<void>;
  /** The named alarm fires, as the browser does when its period elapses. */
  fireAlarm(name: string): Promise<void>;
  /** The address a tab shows now (a redirect by the extension changes it, like a navigation). */
  tabUrl(tabId: number): string;
  /** Every `tabs.update` the extension made, in order: which tab was sent to which address. */
  redirects(): Array<{ tabId: number; url: string }>;
  /** The text on the extension icon badge now; empty when there is none. */
  badgeText(): string;
  /** The background colour the extension last set on the icon badge, or null if it never did. */
  badgeColor(): string | null;
  /** The idle threshold the extension last asked the browser to use, in seconds. */
  idleDetectionInterval(): number;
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
  installWindowReads(model);
}

function installWindowReads(model: BrowserModel): void {
  fakeBrowser.windows.getAll = (async () =>
    [...model.windows.values()].map((window) => ({
      id: window.id,
      incognito: window.incognito,
      focused: window.id === model.focusedWindowId,
      state: windowState(window),
    }))) as never;
  fakeBrowser.windows.get = (async (windowId: number) => {
    const window = model.windows.get(windowId);
    if (!window) throw new Error(`No window with id ${windowId}`);
    return { id: window.id, incognito: window.incognito, state: windowState(window) };
  }) as never;
}

function windowState(window: SimulatedWindow): 'fullscreen' | 'normal' {
  return window.fullscreen ? 'fullscreen' : 'normal';
}

// `tabs.update` with a URL behaves like a navigation: the tab shows the new address and the browser
// reports it. The report is not awaited: the tracker calls this from inside its serial queue, and
// the event it triggers queues behind that very task.
function installTabUpdate(model: BrowserModel): void {
  fakeBrowser.tabs.update = (async (tabId: number, properties: { url?: string }) => {
    const tab = model.tabs.get(tabId);
    if (!tab) throw new Error(`No tab with id ${tabId}`);
    if (properties.url === undefined) return describeTab(model, tab);
    model.redirects.push({ tabId, url: properties.url });
    tab.url = properties.url;
    const { url } = properties;
    void Promise.resolve().then(() =>
      fakeBrowser.tabs.onUpdated.trigger(tabId, { url }, describeTab(model, tab) as never),
    );
    return describeTab(model, tab);
  }) as never;
}

// The toolbar badge is global in the extension: the simulated browser records what it was set to.
function installBadge(model: BrowserModel): void {
  fakeBrowser.action.setBadgeText = (async ({ text }: { text?: string | null }) => {
    model.badge.text = text ?? '';
  }) as never;
  fakeBrowser.action.setBadgeBackgroundColor = (async ({ color }: { color: unknown }) => {
    model.badge.color = typeof color === 'string' ? color : JSON.stringify(color);
  }) as never;
}

function computeIdleState(model: BrowserModel, thresholdSeconds: number): IdleState {
  if (model.screenLocked) return 'locked';
  return model.inactiveSeconds >= thresholdSeconds ? 'idle' : 'active';
}

type IdleListener = (state: IdleState) => unknown;

// The fake browser leaves idle.onStateChanged unimplemented, so this installs a minimal event.
function installIdleEvent(): { trigger: IdleListener } {
  const listeners = new Set<IdleListener>();
  // Typed read-only by the browser typings; the fake browser object itself is plain and writable.
  (fakeBrowser.idle as { onStateChanged: unknown }).onStateChanged = {
    addListener: (listener: IdleListener) => void listeners.add(listener),
    removeListener: (listener: IdleListener) => void listeners.delete(listener),
    hasListener: (listener: IdleListener) => listeners.has(listener),
  };
  return {
    trigger: async (state) =>
      void (await Promise.all([...listeners].map((listener) => listener(state)))),
  };
}

// The browser only fires `onStateChanged` when the state under its current threshold changes.
function installIdle(model: BrowserModel): { trigger: IdleListener } {
  fakeBrowser.idle.queryState = (async (thresholdSeconds: number) =>
    computeIdleState(model, thresholdSeconds)) as never;
  fakeBrowser.idle.setDetectionInterval = ((thresholdSeconds: number) => {
    model.detectionIntervalSeconds = thresholdSeconds;
  }) as never;
  return installIdleEvent();
}

// Applies one change to the model and fires the event only if the reported state changed.
function createIdleChanger(model: BrowserModel, idleEvent: { trigger: IdleListener }) {
  return async (update: () => void) => {
    const before = computeIdleState(model, model.detectionIntervalSeconds);
    update();
    const after = computeIdleState(model, model.detectionIntervalSeconds);
    if (after !== before) await idleEvent.trigger(after);
  };
}

function createIdleActions(
  model: BrowserModel,
  idleEvent: { trigger: IdleListener },
): Pick<
  SimulatedBrowser,
  'userInactiveFor' | 'userActive' | 'lockScreen' | 'unlockScreen' | 'idleDetectionInterval'
> {
  const change = createIdleChanger(model, idleEvent);
  return {
    userInactiveFor: (seconds) => change(() => void (model.inactiveSeconds = seconds)),
    userActive: () => change(() => void (model.inactiveSeconds = 0)),
    lockScreen: () => change(() => void (model.screenLocked = true)),
    unlockScreen: () => change(() => void (model.screenLocked = false)),
    idleDetectionInterval: () => model.detectionIntervalSeconds,
  };
}

// The fake browser leaves windows.onBoundsChanged unimplemented, so this installs a minimal event.
function installBoundsEvent(): { trigger: (window: object) => Promise<void> } {
  type BoundsListener = (window: object) => unknown;
  const listeners = new Set<BoundsListener>();
  (fakeBrowser.windows as { onBoundsChanged: unknown }).onBoundsChanged = {
    addListener: (listener: BoundsListener) => void listeners.add(listener),
    removeListener: (listener: BoundsListener) => void listeners.delete(listener),
    hasListener: (listener: BoundsListener) => listeners.has(listener),
  };
  return {
    trigger: async (window) =>
      void (await Promise.all([...listeners].map((listener) => listener(window)))),
  };
}

function createWindowStateActions(
  model: BrowserModel,
  boundsEvent: { trigger: (window: object) => Promise<void> },
): Pick<SimulatedBrowser, 'setWindowFullscreen'> {
  return {
    async setWindowFullscreen(windowId, fullscreen, { silent = false } = {}) {
      const window = model.windows.get(windowId)!;
      // The real browser's event can carry the state from before the change (verified in
      // Chromium), so the event gets the old one and the tracker must re-read the window.
      const staleState = windowState(window);
      window.fullscreen = fullscreen;
      if (silent) return;
      await boundsEvent.trigger({ id: window.id, state: staleState });
    },
  };
}

function createLayoutActions(
  model: BrowserModel,
): Pick<SimulatedBrowser, 'openWindow' | 'openTab'> {
  return {
    openWindow({ incognito = false } = {}) {
      const id = model.nextId++;
      model.windows.set(id, { id, incognito, activeTabId: undefined, fullscreen: false });
      return id;
    },
    openTab(windowId, url, { audible = false } = {}) {
      const id = model.nextId++;
      const incognito = model.windows.get(windowId)?.incognito ?? false;
      model.tabs.set(id, { id, windowId, url, incognito, audible });
      return id;
    },
  };
}

async function focusWindowInModel(
  model: BrowserModel,
  windowId: number | null,
  silent: boolean,
): Promise<void> {
  model.focusedWindowId = windowId;
  if (silent) return;
  // WINDOW_ID_NONE (-1) is what the real browser sends when focus leaves the browser.
  await fakeBrowser.windows.onFocusChanged.trigger(windowId ?? -1);
}

function createEventActions(
  model: BrowserModel,
): Pick<SimulatedBrowser, 'focusWindow' | 'activateTab' | 'navigate'> {
  return {
    focusWindow: (windowId, { silent = false } = {}) => focusWindowInModel(model, windowId, silent),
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

function createAlarmActions(): Pick<SimulatedBrowser, 'fireAlarm'> {
  return {
    async fireAlarm(name) {
      const alarm = { name, scheduledTime: Date.now(), persistAcrossSessions: false };
      await fakeBrowser.alarms.onAlarm.trigger(alarm);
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
  const model = createBrowserModel();
  installReads(model);
  installTabUpdate(model);
  installBadge(model);
  const idleEvent = installIdle(model);
  const boundsEvent = installBoundsEvent();
  return {
    ...createWindowStateActions(model, boundsEvent),
    ...createLayoutActions(model),
    ...createEventActions(model),
    ...createIdleActions(model, idleEvent),
    ...createAlarmActions(),
    ...createTabReads(model),
    badgeText: () => model.badge.text,
    badgeColor: () => model.badge.color,
  };
}

function createBrowserModel(): BrowserModel {
  return {
    windows: new Map(),
    tabs: new Map(),
    focusedWindowId: null,
    nextId: 1,
    inactiveSeconds: 0,
    screenLocked: false,
    detectionIntervalSeconds: 60,
    redirects: [],
    badge: { text: '', color: null },
  };
}

function createTabReads(model: BrowserModel): Pick<SimulatedBrowser, 'tabUrl' | 'redirects'> {
  return {
    tabUrl: (tabId) => model.tabs.get(tabId)!.url,
    redirects: () => [...model.redirects],
  };
}
