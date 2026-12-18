import Browser from '@/tests/helpers/browser';

export default class LogoutHelper {
  static async openSignedInBrowser() {
    const browser = await Browser.open();

    await browser.post('/api/auth/login', {username: 'alice', password: 'correct horse'});

    return browser;
  }
}
