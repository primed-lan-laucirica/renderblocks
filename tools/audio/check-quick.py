#!/usr/bin/env python3
"""Check offline Powers and Cube Raining speech after MP3 encoding.

Run python3 tools/audio/check-quick.py with ffmpeg on PATH. The ElevenLabs
narrator takes target -21 LUFS, with a little silence at both ends. Measure
true peaks after decoding and pad short words for the 400 ms loudness gate.
Listen to new takes too. Meters cannot catch a misread digit or lost syllable.
"""
import re
import subprocess
from pathlib import Path

BANK = Path(__file__).resolve().parents[2] / "packages/app/public/games/shared/quick"


def expected():
    names = set("""
        zero one two three four five six seven eight nine ten eleven twelve
        thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty
        thirty forty fifty sixty seventy eighty ninety hundred thousand million
        billion trillion quadrillion quintillion sextillion septillion octillion
        nonillion decillion point plus minus times dividedBy equals
    """.split())
    for n in range(1, 101):
        names.update((f"n{n**2}", f"n{n**3}"))
    names.update(f"n{2**e}" for e in range(10, 37))
    for base, largest in [(2, 9), (10, 4)]:
        for e in range(1, largest + 1):
            names.add("d" + f"{1/base**e:.{e}f}".split(".")[1])
    for word in 'minus and zero one two three four five six seven eight nine ten eleven twelve'.split():
        names.add('fractions/' + word)
    for d in range(2, 13):
        names.update(f'fractions/{n}of{d}' for n in range(1, d))
    return names


def measure(path):
    result = subprocess.run([
        "ffmpeg", "-nostdin", "-hide_banner", "-xerror", "-i", str(path),
        "-af", "apad=pad_dur=0.4,ebur128=peak=true", "-f", "null", "-"
    ], capture_output=True, text=True, check=True)
    summary = result.stderr.split("Summary:")[-1]
    loudness = float(re.search(r"I:\s+([-0-9.]+) LUFS", summary)[1])
    peak = float(re.search(r"Peak:\s+([-0-9.]+) dBFS", summary)[1])
    return loudness, peak


if __name__ == "__main__":
    files = sorted(BANK.rglob("*.mp3"))
    missing = expected() - {path.relative_to(BANK).with_suffix('').as_posix() for path in files}
    if missing:
        raise SystemExit(f"Missing recordings: {sorted(missing)}")
    levels = []
    peaks = []
    failed = False
    for path in files:
        level, peak = measure(path)
        levels.append(level)
        peaks.append(peak)
        if abs(level + 21) > 2 or peak > -1.5:
            failed = True
            print(f"{path.name}  {level} LUFS  {peak} dBTP")
    print(f"{len(files)} clips, {min(levels)} to {max(levels)} LUFS, max {max(peaks)} dBTP")
    raise SystemExit(int(failed))
