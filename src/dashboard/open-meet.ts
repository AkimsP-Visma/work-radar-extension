import { isWebAddress } from '../shared/url.ts';

// A window of its own, so the meeting runs next to the dashboard instead of replacing its tab.
export const openMeetWindow = (meetUrl: string): void => {
  if (!isWebAddress(meetUrl)) {
    console.error('Work Radar: not opening a Meet address that is not a web address:', meetUrl);
    return;
  }
  chrome.windows.create({ url: meetUrl, focused: true }).catch((error) => console.error('Work Radar: opening Meet failed:', error));
};
