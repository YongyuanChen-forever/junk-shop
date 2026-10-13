import json
from pathlib import Path

from playwright.sync_api import sync_playwright
from review_shop import ROOT, URL, EDGE, SAVE_KEY, VIEWPORTS, NATIVE_SAFE_AREA, fixture_states, snapshot, click


directory = ROOT / 'artifacts' / 'ui-review' / 'final'
fixtures = fixture_states()
bundle = (ROOT / 'game.js').read_text(encoding='utf-8')
needle = "const REWARDED_AD_UNIT_ID = '';"
assert bundle.count(needle) == 1
test_bundle = bundle.replace(needle, "const REWARDED_AD_UNIT_ID = 'isolated-ui-test-only';")
ad_mock = r"""
window.__testAd = { shows: 0 };
tt.createRewardedVideoAd = () => ({
  onClose(handler) { window.__testAd.close = handler; },
  onError(handler) { window.__testAd.error = handler; },
  show() { window.__testAd.shows++; return Promise.resolve(); },
  load() { return Promise.resolve(); }
});
"""
results = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EDGE, headless=True)
    for width, height in VIEWPORTS:
        context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1, has_touch=True)
        context.add_init_script(NATIVE_SAFE_AREA + ad_mock)
        context.route('**/game.js', lambda route: route.fulfill(body=test_bundle, content_type='application/javascript'))
        page = context.new_page(); page.goto(URL)
        for fixture_name, title, kind in [('customer', '视频 · 专家鉴定', 'expert'), ('result', '视频 · 额外获得', 'profit')]:
            page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures[fixture_name]])
            page.reload(); page.wait_for_timeout(350)
            before = snapshot(page)['state']
            page.screenshot(path=str(directory / f'{width}x{height}-ad-shop-{kind}-entry.png'))
            click(page, title, partial=kind == 'profit')
            assert all(b['disabled'] for b in snapshot(page)['buttons'])
            assert page.evaluate('window.__testAd.shows') == 1
            page.evaluate('window.__testAd.close({isEnded:false, count:0})')
            page.wait_for_timeout(100)
            after = snapshot(page)['state']
            assert after['cash'] == before['cash']
            if kind == 'expert':
                assert not after['item']['expert'] and not after['item']['inspected']
            else:
                assert not after['lastResult']['bonusClaimed']
            assert '未完成' in after['message']
            page.screenshot(path=str(directory / f'{width}x{height}-ad-shop-{kind}-cancel.png'))
            results.append({'viewport': [width, height], 'kind': kind, 'pendingDisabled': True, 'cancelNoReward': True})
        context.close()
    browser.close()
(directory / 'ad-ui-report.json').write_text(json.dumps({'mode': 'isolated SDK mock; only canceled playback', 'results': results}, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'Passed {len(results)} isolated ad UI checks; formal ad configuration was not modified')
