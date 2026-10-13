import sys
from pathlib import Path
from PIL import Image, ImageDraw


directory = Path(__file__).resolve().parents[2] / 'artifacts' / 'ui-review' / sys.argv[1]
paths = sorted(directory.glob('*-shop-*.png'))
for start in range(0, len(paths), 4):
    group = paths[start:start + 4]
    images = [Image.open(path).convert('RGB') for path in group]
    width = sum(image.width for image in images)
    height = max(image.height for image in images) + 26
    sheet = Image.new('RGB', (width, height), '#dfeae4')
    draw = ImageDraw.Draw(sheet)
    x = 0
    for path, image in zip(group, images):
        draw.text((x + 8, 7), path.stem, fill='#283b34')
        sheet.paste(image, (x, 26))
        x += image.width
    sheet.save(directory / f'contact-{start // 4 + 1:02}.png')
print(f'Created {(len(paths) + 3) // 4} contact sheets from {len(paths)} images')
