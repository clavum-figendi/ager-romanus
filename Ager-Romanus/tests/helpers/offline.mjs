import {fileURLToPath} from 'node:url';

function fixtureAddress(source) {
  return 'http://127.0.0.1/offline/' + source.pathname.split('/').pop() + source.search;
}

export function fixtureNavigation(request,url) {
  return process.env.AGER_OFFLINE_FIXTURE === '1' && request.isNavigationRequest()
    && request.url() === fixtureAddress(new URL(url));
}

// The normal suite tests file:// launch. On managed machines that cannot open
// local files, serve just the requested document inside Playwright. The browser
// stays offline and existing request guards still see every other resource.
export async function openOffline(page,url,options) {
  if (process.env.AGER_OFFLINE_FIXTURE !== '1') return page.goto(url,options);
  const source = new URL(url);
  const address = fixtureAddress(source);
  await page.context().setOffline(true);
  await page.route(address, route => {
    const req = route.request();
    if (!req.isNavigationRequest() || req.frame() !== page.mainFrame()) return route.fallback();
    return route.fulfill({path:fileURLToPath(source),contentType:'text/html; charset=utf-8'});
  });
  console.log('Offline document fixture',source.pathname);
  return page.goto(address + source.hash,options);
}
