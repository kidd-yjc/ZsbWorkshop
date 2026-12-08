# -*- coding: utf-8 -*-
import zipfile, io, sys

apk = r"dist\升本工坊-v3.6.0.apk"
z = zipfile.ZipFile(apk)
d = z.read("assets/js/diary.js").decode("utf-8", "ignore")

q = chr(34)
print("type=%stext%s 出现 %d 次" % (q, q, d.count("type=" + q + "text" + q)))
print("autocomplete 出现 %d 次" % d.count("autocomplete"))

i = d.find("dg-stuck")
print("---- dg-stuck 附近 ----")
print(d[max(0, i - 300):i + 160])
