from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SIZE = 512
image = Image.new('RGB', (SIZE, SIZE), '#254a48')
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((44, 76, 468, 462), radius=33, fill='#e6eddf')
draw.rectangle((44, 130, 468, 205), fill='#f6e5cb')
for index in range(8):
    x = 44 + index * 53
    draw.rectangle((x, 130, x + 53, 198), fill='#e9745b' if index % 2 == 0 else '#f7ead4')
    draw.ellipse((x, 179, x + 53, 219), fill='#e9745b' if index % 2 == 0 else '#f7ead4')
draw.rectangle((44, 213, 468, 232), fill='#d29d70')
draw.rounded_rectangle((70, 263, 442, 438), radius=12, fill='#dba879', outline='#ad7759', width=6)
draw.line((70, 316, 442, 316), fill='#bc845c', width=5)
draw.rounded_rectangle((175, 207, 337, 315), radius=17, fill='#29726d', outline='#1b4e4c', width=8)
draw.ellipse((232, 222, 280, 270), fill='#f7c677')
draw.ellipse((245, 233, 267, 255), fill='#f0e4c1')
draw.rounded_rectangle((198, 280, 316, 305), radius=8, fill='#f4dfb5')
try:
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 67)
except OSError:
    font = ImageFont.load_default()
draw.text((256, 11), '拾光小店', fill='#f5e4bc', font=font, anchor='mt')
Path('assets').mkdir(exist_ok=True)
image.save('assets/icon.png')
