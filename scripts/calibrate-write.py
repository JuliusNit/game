# Schreibt die Ausgabe von calibrate.mjs als CAL-Tabelle in src/cars.js
# Aufruf: node scripts/calibrate.mjs > /tmp/cal.json && python3 scripts/calibrate-write.py /tmp/cal.json
import json, re, sys
cal = json.load(open(sys.argv[1]))
p = 'src/cars.js'; s = open(p).read()
body = ",\n".join(f"  {k}: {{ eff: {v['eff']}, cd: {v['cd']} }}" for k, v in cal.items())
s = re.sub(r"export const CAL = \{[^;]*\};", "export const CAL = {\n" + body + ",\n};", s, flags=re.S)
open(p, 'w').write(s)
