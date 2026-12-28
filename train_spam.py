"""Train a small spam checker that can run in a web page.

usage: train_spam.py <spam csv> <output json>
Duplicates are removed before splitting, so no test message was seen in training.
"""
import csv, json, re, sys
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split

TOK = re.compile(r"(https?://\S+|www\.\S+)|([£$€]\s?\d[\d.,]*)|(\d{5,})|(\d+)|([a-z]+(?:'[a-z]+)*)")
NAMES = ["#link", "#money", "#longnumber", "#number"]


def tokens(text):
    text = text.lower().replace("\u2019", "'")
    out = []
    for m in TOK.finditer(text):
        i = m.lastindex
        if i == 5:
            if len(m.group()) > 1:
                out.append(m.group())
        else:
            out.append(NAMES[i - 1])
    return out


rows = list(csv.reader(open(sys.argv[1], encoding="utf-8", newline="")))[1:]
seen, X, y = set(), [], []
for label, msg in rows:
    key = " ".join(tokens(msg))
    if key in seen:
        continue
    seen.add(key)
    X.append(msg)
    y.append(int(label == "spam"))
y = np.array(y)
print("rows", len(rows), "distinct", len(X), "spam", int(y.sum()))
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=7)
vec = CountVectorizer(analyzer=tokens, binary=True, min_df=3)
A = vec.fit_transform(Xtr)
best = None
for C in (0.3, 1, 3, 10):  # chosen by cross-validation on the training part only
    m = LogisticRegression(C=C, max_iter=3000)
    p = cross_val_predict(m, A, ytr, cv=StratifiedKFold(5, shuffle=True, random_state=1))
    tn, fp, fn, tp = confusion_matrix(ytr, p).ravel()
    f1 = 2 * tp / (2 * tp + fp + fn)
    print("C", C, "cv f1", round(f1, 4))
    if best is None or f1 > best[0]:
        best = (f1, C)
model = LogisticRegression(C=best[1], max_iter=3000).fit(A, ytr)
w, b = model.coef_[0], float(model.intercept_[0])
keep = {t: round(float(w[i]), 2) for t, i in vec.vocabulary_.items() if abs(w[i]) >= 0.05}
b = round(b, 2)


def score(t):  # the same sum the web page computes
    return b + sum(keep.get(k, 0) for k in set(tokens(t)))


pred = np.array([score(t) > 0 for t in Xte]).astype(int)
tn, fp, fn, tp = map(int, confusion_matrix(yte, pred).ravel())
res = dict(test=len(yte), spam=tp + fn, ham=tn + fp, caught=tp, missed=fn, false_alarms=fp, accuracy=round((tp + tn) / len(yte), 4))
print(res, "weights", len(keep))
top = sorted(keep.items(), key=lambda kv: -kv[1])
print("spam:", top[:22])
print("ham:", top[-14:])
json.dump(dict(bias=b, weights=dict(sorted(keep.items()))), open(sys.argv[2], "w"), separators=(",", ":"), ensure_ascii=False)
json.dump([[t, round(score(t), 4)] for t in Xte], open(sys.argv[2] + ".check.json", "w"))
for t in ["Congratulations! You have won a free prize. Call 09061234567 now to claim your £500 cash.",
          "hey are you still coming over for dinner tonight? mum made too much rice",
          "Your parcel is held. Pay a small fee at www.parcel-fee.example to release it",
          "Can you send me the notes from class? I'll call you at 5", "Dear team, the meeting has moved to Tuesday at 10."]:
    print(round(score(t), 2), t)
