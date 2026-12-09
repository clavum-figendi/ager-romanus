"""Re-render the four original civic sprites from game geometry with Playwright Chromium."""
import argparse
import base64
from pathlib import Path
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--chromium', help='optional path to a local Chromium executable')
args = parser.parse_args()
with tempfile.TemporaryDirectory() as directory:
    build = Path(directory) / 'sprite-studio.html'
    subprocess.run([sys.executable, str(root/'tools/build.py'), '--out', str(build)], check=True)
    page_source = build.read_text(encoding='utf-8')
studio = (root/'tools/render-civic-sprites.js').read_text(encoding='utf-8')
marker = 'Object.defineProperty(window, "__AGER__",'
if page_source.count(marker) != 1:
    raise ValueError('Expected the game bootstrap once')
page_source = page_source.replace(marker, studio+'\nwindow.renderCivicSprites = renderCivicSprites;\n'+marker)
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=args.chromium, args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    url = 'http://127.0.0.1/civic-sprite-studio'
    page.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=page_source))
    page.goto(url)
    for role, encoded in page.evaluate('renderCivicSprites()').items():
        target = root/'assets/art'/('civic-'+role+'.webp')
        target.write_bytes(base64.b64decode(encoded, validate=True))
        print(target.name)
    browser.close()
