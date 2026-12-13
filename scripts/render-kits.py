"""Build Studio's mono PCM banks. Run with Python, ffmpeg and the ZIPs in docs/sounds.md."""
from array import array
from pathlib import Path
import hashlib
import json
import math
import subprocess
import sys
import wave
import zipfile

ROOT = Path(__file__).resolve().parents[1] / 'public'
OUT = ROOT / 'audio'
archives = {}
for key, digest in {
    'room': 'f27eea5295e25bd9ae0bd5895b71514902cd0ba6294f6066951614380705253d',
    'soul': '6f2c91582c3697235ccf8538e744cbaff0a0a4c0b1ab4d005294f03d04af7af9',
    'club': '01511f2f9669b2a2dce0fa92122c66185c10d5948d291d24d1455e053e489d45',
}.items():
    path = Path(sys.argv[1]) / (key + '.zip')
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError('Unexpected archive: ' + str(path))
    archives[key] = zipfile.ZipFile(path)


def read(bank, name):
    archive = archives[bank]
    return archive.read(next(p for p in archive.namelist() if Path(p).name == name))


def voice(source, name, velocity, pad):
    prefix = {'soul': 'Gogodze Seventies - ', 'room': 'Big Rusty - ', 'club': ''}[source]
    suffix = ' (' + velocity + ')' if prefix else ''
    audio = read(source, prefix + name + suffix + '.wav')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ar', '44100',
                          '-ac', '1', '-f', 'f32le', 'pipe:1'], input=audio,
                         check=True, capture_output=True).stdout
    values = array('f', raw)
    peak = max(map(abs, values))
    start = next(i for i, x in enumerate(values) if abs(x) > peak * 0.012)
    values = values[max(0, start - 45):]
    # Keep the transient and decay, trimming silence and fading long tails.
    limit = [1, .9, .25, 1.2, 1.45, 1.2, 1, .6, .6, .35, .55, .5, 1.65, .35, 1.8, 2.8][pad]
    end = len(values) - next(i for i, x in enumerate(reversed(values)) if abs(x) > peak * 0.002)
    values = values[:min(end + 220, round(44100 * limit))]
    rms = math.sqrt(sum(x*x for x in values[:4410]) / min(len(values), 4410))
    goal = [.29,.23,.08,.09,.23,.22,.21,.17,.15,.09,.13,.1,.29,.14,.11,.11][pad]
    gain = min(.94 / peak, goal / rms) * (0.72 if velocity == 'medium' else 1)
    fade = min(4800, len(values) // 4)
    return array('h', (round(32767 * gain * x * min(1, i/12, (len(values)-1-i)/fade))
                       for i, x in enumerate(values)))


electronic = ['Kick 08 - Trap', 'Snare 05 - Trap', 'Hat 08 - Closed Trap', 'Open Hat 01 - Open',
              'Tom Low', 'Tom Mid', 'Tom High', 'Rim', 'Clap 01 - Classic', 'Shaker', 'Cowbell',
              'Tambourine', '808 - C2', 'Clave', 'Ride', 'Crash']
for kit in archives:
    license_text = read(kit, 'LICENSE.txt').decode('utf-8-sig')
    (ROOT / 'licenses' / (kit + '.txt')).write_text('\n'.join(line.rstrip() for line in license_text.splitlines()).strip() + '\n')
    acoustic = ['Kick', 'Snare', 'Closed Hat', 'Open Hat'] + (
        ['Low Tom', 'Mid Tom', 'High Tom', 'Side Stick'] if kit == 'soul' else
        ['Floor Tom 22', 'Tom 18', 'Tom 14', 'Rimshot'])
    payload = array('h')
    offsets = []
    for i, name in enumerate(electronic):
        source = 'club'
        if kit != 'club':
            if i < 8:
                source, name = kit, acoustic[i]
            elif i >= 14:
                source = 'room'
            elif i == 8:
                name = 'Clap 03 - Wide' if kit == 'room' else 'Clap 02 - Tight'
        offsets.append([len(payload)])
        payload.extend(voice(source, name, 'hard', i))
        if i < 8 and kit != 'club':
            offsets[-1].append(len(payload))
            payload.extend(voice(source, name, 'medium', i))
        offsets[-1].append(len(payload))
    with wave.open(str(OUT / (kit + '.wav')), 'wb') as wav:
        wav.setparams((1, 2, 44100, 0, 'NONE', ''))
        wav.writeframes(payload.tobytes())
    (OUT / (kit + '.json')).write_text(json.dumps(offsets) + '\n')
