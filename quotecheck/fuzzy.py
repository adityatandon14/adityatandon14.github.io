"""Fuzzy matching, the common shortcut: the best score of a quote against any same-length stretch of the document, out of 100."""
import re


def flat(t): return re.sub(r"\s+", " ", t).casefold().strip()


def _common(where, size, text):
    """Length of the longest common subsequence, one bit per letter of the quote."""
    full = row = (1 << size) - 1
    for c in text:
        hit = row & where.get(c, 0); row = ((row + hit) | (row - hit)) & full
    return size - row.bit_count()


def score(quote, document):
    q, d = flat(quote), flat(document)
    if not q or not d: return 0.0
    if q in d: return 100.0
    where = {}
    for i, c in enumerate(q): where[c] = where.get(c, 0) | 1 << i
    n = len(q); starts = range(-n + 1, len(d)) if len(d) < 3000 else [m.end() for m in re.finditer(r"^|\s", d)]
    best = 0.0
    for s in starts:
        piece = d[max(0, s):s + n]
        best = max(best, 200 * _common(where, n, piece) / (n + len(piece)))
    return best
