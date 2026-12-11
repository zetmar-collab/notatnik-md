from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1] / 'icons'
root.mkdir(exist_ok=True)
for name, size in [('icon-192.png', 192), ('icon-512.png', 512), ('maskable-512.png', 512), ('apple-touch-icon.png', 180)]:
    im = Image.new('RGB', (size, size), '#214e43')
    draw = ImageDraw.Draw(im)
    s = size / 512
    draw.rounded_rectangle(tuple(int(v*s) for v in (126, 92, 386, 420)), radius=int(25*s), fill='#f4f3e8')
    draw.rounded_rectangle(tuple(int(v*s) for v in (157, 132, 294, 145)), radius=int(5*s), fill='#9cab8b')
    draw.rounded_rectangle(tuple(int(v*s) for v in (157, 161, 352, 174)), radius=int(5*s), fill='#c5ccba')
    font = ImageFont.truetype('C:/Windows/Fonts/consolab.ttf', int(104*s))
    draw.text((int(145*s), int(211*s)), 'md', font=font, fill='#214e43')
    draw.line([(int(316*s), int(269*s)), (int(316*s), int(353*s))], fill='#214e43', width=max(2,int(12*s)))
    draw.line([(int(292*s), int(329*s)), (int(316*s), int(353*s)), (int(340*s), int(329*s))], fill='#214e43', width=max(2,int(12*s)))
    im.save(root/name)
