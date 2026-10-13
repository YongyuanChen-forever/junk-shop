import argparse
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
URL = 'http://127.0.0.1:5177/'
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
SAVE_KEY = 'my-secondhand-shop-v1'
VIEWPORTS = [(375, 667), (390, 844), (430, 932)]
FIXTURE_JS = r"""
const c = require('./src/core');
const { ITEMS } = require('./src/catalog');
const fixtures = {};
const fresh = () => { const s = c.newGame(7); s.item.patience = 1; return s; };
fixtures.customer = fresh();
fixtures.counter = fresh(); c.offer(fixtures.counter, c.offerPrices(fixtures.counter.item)[0]);
fixtures.repair = fresh(); c.offer(fixtures.repair, c.offerPrices(fixtures.repair.item)[2]);
fixtures.result = JSON.parse(JSON.stringify(fixtures.repair)); c.repair(fixtures.result, 'clean'); c.sell(fixtures.result);
fixtures.walked = fresh(); c.passCustomer(fixtures.walked);
fixtures.summary = fresh();
for (let i = 0; i < 5; i++) { c.passCustomer(fixtures.summary); c.continueDay(fixtures.summary); }
fixtures['summary-poor'] = JSON.parse(JSON.stringify(fixtures.summary)); fixtures['summary-poor'].cash = 0;
fixtures['summary-upgrade'] = JSON.parse(JSON.stringify(fixtures.summary)); fixtures['summary-upgrade'].cash = 12000;
fixtures['summary-upgrade'].collection = { phone: { sales: 2, bestProfit: 100 }, radio: { sales: 1, bestProfit: 100 } };
fixtures['collection-complete'] = fresh(); fixtures['collection-complete'].shopLevel = 4;
fixtures['collection-complete'].collection = Object.fromEntries(ITEMS.map(t => [t.id, { sales: 5, bestProfit: 2350 }]));
fixtures['collection-complete'].daily = { sales: 3, appraisals: 3, repairs: 2, claimed: [] };
fixtures['collection-complete'].order.progress = fixtures['collection-complete'].order.quantity;
fixtures.large = fresh(); fixtures.large.cash = 999999999999; fixtures.large.day = 1000000;
console.log(JSON.stringify(fixtures));
"""

INSTRUMENT = r"""
window.__textReview = [];
const proto = CanvasRenderingContext2D.prototype;
const originalSet = proto.setTransform;
proto.setTransform = function(...a) {
  if (a[0] === 1 && a[3] === 1) window.__textReview = [];
  return originalSet.apply(this, a);
};
const originalText = proto.fillText;
proto.fillText = function(value, x, y, ...a) {
  const m = this.measureText(String(value));
  const tr = this.getTransform();
  let left = x;
  if (this.textAlign === 'center') left -= m.width / 2;
  else if (this.textAlign === 'right' || this.textAlign === 'end') left -= m.width;
  const ascent = m.actualBoundingBoxAscent || parseFloat(this.font) || 14;
  const descent = m.actualBoundingBoxDescent || 2;
  window.__textReview.push({ text: String(value), x: tr.a * left + tr.e,
    y: tr.d * (y - ascent) + tr.f, right: tr.a * (left + m.width) + tr.e,
    bottom: tr.d * (y + descent) + tr.f });
  return originalText.call(this, value, x, y, ...a);
};
"""

NATIVE_SAFE_AREA = r"""
window.tt = {
  createCanvas() { const canvas = document.createElement('canvas'); document.body.appendChild(canvas); return canvas; },
  createImage: () => new Image(),
  getSystemInfoSync: () => ({ screenWidth: innerWidth, screenHeight: innerHeight, pixelRatio: 1,
    safeArea: { top: 42, bottom: innerHeight - 35 } }),
  getStorageSync: key => localStorage.getItem(key),
  setStorageSync: (key, value) => localStorage.setItem(key, value),
  onTouchEnd: callback => document.addEventListener('pointerup', event => callback({ changedTouches: [{ screenX: event.clientX, screenY: event.clientY }] })),
  onWindowResize: callback => addEventListener('resize', callback),
  vibrateShort() {}
};
"""


def fixture_states():
    return json.loads(subprocess.check_output(['node', '-e', FIXTURE_JS], cwd=ROOT, text=True, encoding='utf-8'))


def snapshot(page):
    return page.evaluate('window.__secondhandShopUI.snapshot()')


def click(page, title, partial=False):
    found = [b for b in snapshot(page)['buttons'] if not b['disabled'] and (title in b['title'] if partial else title == b['title'])]
    assert found, f'No enabled button {title!r}: {snapshot(page)["buttons"]}'
    b = found[0]
    rect = page.locator('canvas').bounding_box()
    page.touchscreen.tap(rect['x'] + b['x'] + b['w'] / 2, rect['y'] + b['y'] + b['h'] / 2)
    page.wait_for_timeout(240)


def run(output_name):
    fixtures = fixture_states()
    directory = ROOT / 'artifacts' / 'ui-review' / output_name
    directory.mkdir(parents=True, exist_ok=True)
    report = {'round': output_name, 'screens': [], 'regression': []}
    before = output_name == 'before'
    original_js = subprocess.check_output(['git', 'show', 'ui-before-20261013:./game.js'], cwd=ROOT, text=True, encoding='utf-8') if before else None
    original_html = subprocess.check_output(['git', 'show', 'ui-before-20261013:./web/index.html'], cwd=ROOT, text=True, encoding='utf-8') if before else None
    screen_names = ['counter', 'walked', 'summary', 'nextDay', 'summary-poor', 'summary-upgrade'] if before else [
        'customer', 'counter', 'repair', 'result', 'walked', 'summary', 'nextDay', 'growth', 'orders', 'collection',
        'summary-poor', 'summary-upgrade', 'collection-complete', 'large']
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=EDGE, headless=True)
        for width, viewport_height in VIEWPORTS:
            context = browser.new_context(viewport={'width': width, 'height': viewport_height}, device_scale_factor=1, has_touch=True)
            if before:
                context.route('**/game.js', lambda route: route.fulfill(body=original_js, content_type='application/javascript'))
                context.route(URL, lambda route: route.fulfill(body=original_html, content_type='text/html'))
            else:
                context.add_init_script(INSTRUMENT)
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(URL)
            for name in screen_names:
                fixture_name = 'summary' if name == 'nextDay' else 'customer' if name in ['growth', 'orders', 'collection'] else name
                page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures[fixture_name]])
                page.reload()
                page.wait_for_timeout(400)
                if before:
                    if name == 'nextDay':
                        rect = page.locator('canvas').bounding_box()
                        page.touchscreen.tap(rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] * 783 / 844)
                        page.wait_for_timeout(250)
                else:
                    page.wait_for_function("window.__secondhandShopUI && window.__secondhandShopUI.snapshot().buttons.length > 0")
                    if name == 'nextDay': click(page, '开始新一天')
                    elif name == 'growth': click(page, '经营')
                    elif name == 'orders': click(page, '经营'); click(page, '委托')
                    elif name in ['collection', 'collection-complete']: click(page, '藏品')
                filename = directory / f'{width}x{viewport_height}-shop-{name}.png'
                page.screenshot(path=str(filename))
                variance = sum(ImageStat.Stat(Image.open(filename).convert('RGB')).var) / 3
                entry = {'viewport': [width, viewport_height], 'screen': name, 'path': str(filename), 'pixelVariance': variance}
                assert variance > 100, f'Blank canvas {name}'
                if not before:
                    snap = snapshot(page)
                    cw, ch = snap['canvas']['width'], snap['canvas']['height']
                    texts = page.evaluate('window.__textReview')
                    entry['textClips'] = [t for t in texts if t['x'] < -1 or t['y'] < -1 or t['right'] > cw + 1 or t['bottom'] > ch + 1]
                    entry['buttonClips'] = [b for b in snap['buttons'] if b['x'] < 0 or b['y'] < 0 or b['x'] + b['w'] > cw + .1 or b['y'] + b['h'] > ch + .1]
                    entry['assetStatus'] = snap['sceneAssetStatus']
                    assert not entry['textClips'], entry
                    assert not entry['buttonClips'], entry
                    assert snap['sceneAssetStatus'] == 'loaded', snap['sceneAssetStatus']
                    assert not any('视频' in b['title'] for b in snap['buttons']), 'Unconfigured ads must stay hidden'
                assert not errors, errors
                report['screens'].append(entry)
            if not before:
                page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures['customer']])
                page.reload(); page.wait_for_timeout(300)
                cash = snapshot(page)['state']['cash']
                click(page, '经营'); click(page, '委托'); click(page, '藏品'); click(page, '关闭')
                assert snapshot(page)['screen'] == 'customer'
                assert snapshot(page)['state']['cash'] == cash
                click(page, '仔细鉴定')
                assert snapshot(page)['state']['item']['inspected'] and snapshot(page)['state']['cash'] == cash
                page.reload(); page.wait_for_timeout(300)
                assert snapshot(page)['state']['item']['inspected']
                prices = [b for b in snapshot(page)['buttons'] if b['title'].startswith('¥')]
                click(page, prices[0]['title'])
                assert snapshot(page)['screen'] == 'counter'
                counter = snapshot(page)['state']['item']['counter']
                click(page, '成交 ', partial=True)
                assert snapshot(page)['screen'] == 'repair'
                assert snapshot(page)['state']['cash'] == cash - counter
                repair_buttons = [b for b in snapshot(page)['buttons'] if b['title'] == '仔细清洁']
                click(page, '仔细清洁')
                assert 'clean' in snapshot(page)['state']['item']['repairsUsed']
                after_repair = snapshot(page)['state']['cash']
                disabled = [b for b in snapshot(page)['buttons'] if b['title'] == '仔细清洁'][0]
                rect = page.locator('canvas').bounding_box()
                page.touchscreen.tap(rect['x'] + disabled['x'] + disabled['w']/2, rect['y'] + disabled['y'] + disabled['h']/2)
                assert snapshot(page)['state']['cash'] == after_repair
                click(page, '摆上货架，出售')
                result = snapshot(page)['state']['lastResult']
                assert snapshot(page)['state']['cash'] == after_repair + result['salePrice'] - result['repaid']
                page.reload(); page.wait_for_timeout(300)
                assert snapshot(page)['screen'] == 'result'
                click(page, '迎接下一位顾客')
                assert snapshot(page)['screen'] == 'customer' and snapshot(page)['state']['served'] == 1
                report['regression'].append({'viewport': [width, viewport_height], 'checks': ['tabs', 'close', 'inspect', 'save-reload', 'counter-purchase', 'repair-once', 'sale-cash', 'continue', 'ads-hidden']})
                page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures['summary-poor']])
                page.reload(); page.wait_for_timeout(300)
                click(page, '借周转金 +¥400')
                assert snapshot(page)['state']['cash'] == 400 and snapshot(page)['state']['totalDebt'] == 400
                click(page, '开始新一天')
                assert snapshot(page)['state']['day'] == 2
                page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures['summary-upgrade']])
                page.reload(); page.wait_for_timeout(300)
                click(page, '升级二手小店', partial=True)
                assert snapshot(page)['state']['shopLevel'] == 1 and snapshot(page)['state']['cash'] == 11100
                page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures['collection-complete']])
                page.reload(); page.wait_for_timeout(300)
                click(page, '藏品'); click(page, '3种', partial=True)
                assert snapshot(page)['state']['cash'] == 1750
                click(page, '委托'); click(page, '领取委托奖励')
                assert snapshot(page)['state']['cash'] == 1930
                click(page, '接取下一份委托')
                assert snapshot(page)['state']['order']['sequence'] == 1
                report['regression'][-1]['checks'] += ['advance-debt', 'new-day', 'upgrade-cost', 'collection-reward', 'order-reward', 'next-order']
            context.close()
        if not before:
            context = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, has_touch=True)
            context.route('**/assets/ui/shop-scene.png', lambda route: route.abort())
            page = context.new_page(); page.goto(URL); page.wait_for_timeout(500)
            assert snapshot(page)['sceneAssetStatus'] == 'fallback'
            page.screenshot(path=str(directory / '390x844-shop-asset-fallback.png'))
            report['fallback'] = 'rendered, interactive'
            context.close()
            context = browser.new_context(viewport={'width': 375, 'height': 667}, device_scale_factor=1, has_touch=True)
            context.add_init_script(NATIVE_SAFE_AREA)
            context.add_init_script(INSTRUMENT)
            page = context.new_page(); page.goto(URL)
            report['safeArea'] = []
            for name in ['customer', 'repair', 'result', 'summary', 'growth', 'growth-skills', 'orders', 'collection', 'collection-page2']:
                fixture_name = name if name in fixtures else 'customer'
                page.evaluate('([key, state]) => localStorage.setItem(key, JSON.stringify(state))', [SAVE_KEY, fixtures[fixture_name]])
                page.reload(); page.wait_for_timeout(350)
                if name.startswith('growth'):
                    click(page, '经营')
                    if name == 'growth-skills': click(page, '经营技能')
                elif name == 'orders': click(page, '经营'); click(page, '委托')
                elif name.startswith('collection'):
                    click(page, '藏品')
                    if name == 'collection-page2': click(page, '下页')
                snap = snapshot(page)
                assert all(b['y'] >= 42 and b['y'] + b['h'] <= 632.1 for b in snap['buttons']), snap['buttons']
                filename = directory / f'375x667-safe-shop-{name}.png'
                page.screenshot(path=str(filename))
                report['safeArea'].append({'screen': name, 'path': str(filename), 'top': 42, 'bottom': 35})
            context.close()
        browser.close()
    (directory / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'screens': len(report['screens']), 'regressionViewports': len(report['regression']), 'output': str(directory)}, ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('round', choices=['before', 'round1', 'round2', 'final'])
    run(parser.parse_args().round)
