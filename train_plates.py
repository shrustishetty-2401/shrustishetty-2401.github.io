"""Train the small network that reads single characters for plates.html.

usage: train_plates.py <output json> <practice json>...
Each practice file holds characters that plate-reader.js cut out of plates it drew, darkened, blurred and tilted.
"""
import base64, json, sys
import numpy as np
from sklearn.neural_network import MLPClassifier

ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
rows = [r for f in sys.argv[2:] for r in json.load(open(f))["rows"]]
y = np.array([ABC.index(r[0]) for r in rows])
X = np.array([[ord(c) - 35 for c in r[1:]] for r in rows], dtype=np.float32) / 80
rng = np.random.default_rng(3)
order = rng.permutation(len(X))
cut = int(len(X) * 0.9)
tr, va = order[:cut], order[cut:]


def shifted(a):  # move each character by up to a pixel, so small cutting errors don't matter
    img = a.reshape(-1, 24, 16)
    out = np.zeros_like(img)
    for i, (dy, dx) in enumerate(rng.integers(-1, 2, (len(img), 2))):
        out[i] = np.roll(img[i], (dy, dx), (0, 1))
    return out.reshape(len(a), -1)


Xa = np.vstack([X[tr]] + [shifted(X[tr]) for _ in range(2)])
ya = np.tile(y[tr], 3)
m = MLPClassifier((72,), alpha=3e-3, batch_size=256, learning_rate_init=2e-3, max_iter=16, random_state=3).fit(Xa, ya)
print("characters", len(X), "held-out accuracy", round(m.score(X[va], y[va]), 4))
bad = {}
for a, b in zip(y[va], m.predict(X[va])):
    if a != b:
        bad[ABC[a] + ">" + ABC[b]] = bad.get(ABC[a] + ">" + ABC[b], 0) + 1
print("common mix-ups", sorted(bad.items(), key=lambda t: -t[1])[:10])


def pack(w):
    s = float(np.abs(w).max() / 127)
    return base64.b64encode(np.round(w / s).astype(np.int8).tobytes()).decode(), s


w1, s1 = pack(m.coefs_[0])
w2, s2 = pack(m.coefs_[1])
json.dump(dict(hidden=72, w1=w1, s1=s1, b1=[round(float(v), 4) for v in m.intercepts_[0]], w2=w2, s2=s2, b2=[round(float(v), 4) for v in m.intercepts_[1]]), open(sys.argv[1], "w"), separators=(",", ":"))
