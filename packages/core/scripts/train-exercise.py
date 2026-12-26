"""Train the small exercise classifier on body-point windows, split by person.

Input: the CSV from export-exercise-features.ts. Output: a JSON model (feature means/scales,
logistic-regression weights, classes, the "not sure" threshold) and a results report.

- Test people are fixed before training: every 4th MV7-FIT subject (sorted) and MyDeadlift S04 and
  S07 (that dataset's own test split). They are used once, at the end.
- On the other people: 5-fold cross-validation grouped by person (stratified by class) picks the regularisation strength
  and the confidence threshold below which the app says "not sure" (the lowest threshold at which
  out-of-fold accuracy on confident windows reaches 95%).

Usage: python -I train-exercise.py <features.csv> <model.json> <report.txt> [--no-hinge] [--cv-only]
"""
import sys, json, csv
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.preprocessing import StandardScaler

src, model_out, report_out = sys.argv[1:4]
use_hinge = "--no-hinge" not in sys.argv
rows = list(csv.DictReader(open(src, encoding="utf-8")))
feat = [k for k in rows[0] if k not in ("dataset", "person", "label", "quality", "view", "clip")]
if not use_hinge:
    rows = [r for r in rows if r["label"] != "hinge"]
X = np.array([[float(r[k]) for k in feat] for r in rows])
y = np.array([r["label"] for r in rows])
person = np.array([r["person"] for r in rows])
view = np.array([r["view"] for r in rows])
clip = np.array([r["clip"] for r in rows])
classes = sorted(str(c) for c in set(y))

mv7 = sorted({str(p) for p in person if p.startswith("mv7-")})
test_people = set(mv7[3::4]) | {"dl-S04", "dl-S07"}
is_test = np.array([p in test_people for p in person])
lines = []
say = lambda s="": (print(s), lines.append(s))
say(f"windows {len(y)}; classes {classes}")
say(f"test people ({len(test_people)}): {sorted(test_people)}")
for c in classes:
    say(f"  {c}: train windows {int(((y == c) & ~is_test).sum())}, test windows {int(((y == c) & is_test).sum())}, "
        f"train people {len(set(person[(y == c) & ~is_test]))}, test people {len(set(person[(y == c) & is_test]))}")

Xtr, ytr, gtr = X[~is_test], y[~is_test], person[~is_test]

def fit(Xa, ya, C):
    sc = StandardScaler().fit(Xa)
    m = LogisticRegression(C=C, max_iter=5000, class_weight="balanced").fit(sc.transform(Xa), ya)
    return sc, m

def bal_acc(yt, yp):
    return float(np.mean([np.mean(yp[yt == c] == c) for c in set(yt)]))

# Stratified by class so every fold's training part has every class (the hinge has only 5 people).
gkf = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=0)
best = None
for C in (0.01, 0.03, 0.1, 0.3, 1.0, 3.0):
    oof = np.empty((len(ytr), len(classes)))
    for a, b in gkf.split(Xtr, ytr, gtr):
        sc, m = fit(Xtr[a], ytr[a], C)
        p = m.predict_proba(sc.transform(Xtr[b]))
        cl = list(m.classes_)
        oof[b] = np.stack([p[:, cl.index(c)] if c in cl else np.zeros(len(b)) for c in classes], 1)
    pred = np.array(classes)[oof.argmax(1)]
    ba = bal_acc(ytr, pred)
    say(f"cv C={C}: balanced accuracy {ba:.3f}")
    if best is None or ba > best[1]:
        best = (C, ba, oof)
C, cv_ba, oof = best
conf = oof.max(1)
pred = np.array(classes)[oof.argmax(1)]
thr = 1.0
for t in np.arange(0.30, 1.0, 0.01):
    keep = conf >= t
    if keep.sum() and np.mean(pred[keep] == ytr[keep]) >= 0.95:
        thr = float(round(t, 2))
        break
keep = conf >= thr
say(f"chosen C={C} (cv balanced accuracy {cv_ba:.3f}); 'not sure' below {thr}: "
    f"cv coverage {keep.mean():.3f}, cv accuracy when sure {np.mean(pred[keep] == ytr[keep]):.3f}")

if "--cv-only" in sys.argv:  # smoke run: never look at the test people
    sys.exit(0)
sc, m = fit(Xtr, ytr, C)
Xte, yte = X[is_test], y[is_test]
p = m.predict_proba(sc.transform(Xte))
order = [list(m.classes_).index(c) for c in classes]
p = p[:, order]
pt_ = np.array(classes)[p.argmax(1)]
sure = p.max(1) >= thr
say("")
say("HELD-OUT TEST PEOPLE (used once):")
say(f"  windows {len(yte)}; accuracy (always guessing) {np.mean(pt_ == yte):.3f}; balanced {bal_acc(yte, pt_):.3f}")
say(f"  says 'not sure' on {1 - sure.mean():.3f} of windows; accuracy when sure {np.mean(pt_[sure] == yte[sure]):.3f}")
say("  per class (when sure): " + "; ".join(
    f"{c} {int(((yte == c) & sure & (pt_ == c)).sum())}/{int(((yte == c) & sure).sum())} right, not sure on {int(((yte == c) & ~sure).sum())}/{int((yte == c).sum())}"
    for c in classes))
say("  confusion (rows true, cols predicted, all windows): " + ", ".join(classes))
for c in classes:
    say(f"    {c:7s} " + " ".join(f"{int(((yte == c) & (pt_ == d)).sum()):5d}" for d in classes))
for v in ("front", "side", "diagonal"):
    k = view[is_test] == v
    if k.any():
        say(f"  view {v}: windows {int(k.sum())}, accuracy {np.mean(pt_[k] == yte[k]):.3f}, sure {sure[k].mean():.3f}, accuracy when sure {np.mean(pt_[k & sure] == yte[k & sure]):.3f}")
say("  per person (accuracy when sure / share sure):")
for q in sorted(test_people):
    k = person[is_test] == q
    if k.any():
        say(f"    {q}: {np.mean(pt_[k & sure] == yte[k & sure]) if (k & sure).any() else float('nan'):.3f} / {sure[k].mean():.3f} ({int(k.sum())} windows)")

json.dump({
    "classes": classes, "features": feat, "mean": sc.mean_.round(6).tolist(), "scale": sc.scale_.round(6).tolist(),
    "coef": m.coef_[order].round(6).tolist(), "intercept": m.intercept_[order].round(6).tolist(),
    "notSureBelow": thr, "C": C, "testPeople": sorted(test_people),
}, open(model_out, "w"), indent=1)
open(report_out, "w").write("\n".join(lines) + "\n")
