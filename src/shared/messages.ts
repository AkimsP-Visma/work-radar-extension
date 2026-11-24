export const REFRESH_MESSAGE = 'work-radar:refresh';

export const requestRefresh = (): Promise<unknown> => chrome.runtime.sendMessage(REFRESH_MESSAGE);
