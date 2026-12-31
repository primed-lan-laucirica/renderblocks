"""Expand the ground-state shells in a tab-delimited NIST ASD export.

Use a saved copy of the report. The app and the build stay offline.
https://physics.nist.gov/cgi-bin/ASD/ie.pl?spectra=H-Og&units=1&format=3&order=0&at_num_out=on&ion_charge_out=on&shells_out=on
"""

import csv
import json
from pathlib import Path
import re
import sys


def shells(text, cores):
    for symbol, config in cores.items():
        text = text.replace(symbol, config)
    counts = {}
    for item in text.split("."):
        match = re.fullmatch(r"(\d)[spdfgh](\d*)", item)
        if not match:
            raise ValueError(f"Unrecognized subshell {item} in {text}")
        n = int(match[1])
        counts[n] = counts.get(n, 0) + int(match[2] or "1")
    return [counts[i] for i in range(1, max(counts) + 1)]


def generate(source):
    text = source.read_text(encoding="utf-8-sig")
    cores = dict(re.findall(r"(\[[a-zA-Z]+\]) = ([\w.]+)", text))
    data = {}
    for row in csv.reader(text.splitlines(), delimiter="\t"):
        if not row or not row[0].isdigit():
            continue
        z, charge = map(int, row[:2])
        if not charge:  # The main table already includes neutral atoms.
            continue
        population = shells(row[2], cores)
        assert sum(population) == z - charge
        assert all(0 < k <= 2*n*n for n, k in enumerate(population, 1))
        ions = data.setdefault(z, {})
        assert charge not in ions
        ions[charge] = population

    rows = [
        "// Generated from NIST Atomic Spectra Database ground shells by tools/periodic/ions.py.",
        "// https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html",
        "// Index by Z minus one then positive charge minus one. Missing entries have no shell diagram.",
        "export const positiveIons:(number[]|null)[][]=[",
    ]
    for z in range(1, max(data) + 1):
        ions = data.get(z, {})
        line = [ions.get(q) for q in range(1, z)]
        rows.append(f"  {json.dumps(line, separators=(',', ':'))}, // {z}")
    rows.append("]")
    dest = Path(__file__).resolve().parents[2] / "packages/games/periodic/src/ionData.ts"
    dest.write_bytes(("\n".join(rows) + "\n").encode())
    print(f"Wrote {sum(len(ions) for ions in data.values())} positive ion configurations")


if __name__ == "__main__":
    generate(Path(sys.argv[1]))
