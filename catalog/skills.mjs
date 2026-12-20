// Each lesson is a small, runnable transformation in both languages.
// Keep its key stable. Published challenge IDs and existing progress depend on it.
const lesson = (key, name, title, depth, purpose, hint, js, py) =>
  ({ key, name, title, depth, purpose, hint, js, py });

const integers = [8, 17, 3, 25, 11, 0, 6, 13, 29, 10, 31, 48, 19, 5, 54, 2, 42, 16, 9, 1, 4];
const lists = [
  [3,7,3,1], [9,2,6], [4,4,4], [2,5,9,8], [6,3,6,3,6], [8,1,4,9,3],
  [0,2,2,7], [5,1,1,5], [1,2,3], [7,2,9,1,8], [3,6,9,6], [5,5,1,3,4],
  [6,4,2], [3,1,4,1,5], [0,0,0], [8,4,8,4], [1,1,2,2,3], [9,8,4,2],
  [2,7,1,8], [2,3,4,5,6], [1,9,1], [7,7,2,4], [5,5,5,5]
];

export const skills = [
  {
    key: 'numbers', title: 'Numbers & operators', subject: 'counts', samples: integers,
    lessons: [
      lesson('boxes', 'full_boxes', 'Packing boxes', 1, 'count the full boxes of six', 'A partial box contributes nothing to the count of full boxes.', 'Math.floor(x / 6)', 'x // 6'),
      lesson('clock', 'advance_clock', 'Clock arithmetic', 1, 'move five hours ahead on a 24-hour clock', 'Apply the remainder after adding five. A whole day wraps back to zero.', '(x + 5) % 24', '(x + 5) % 24'),
      lesson('page', 'page_for', 'Page numbers', 1, 'convert a zero-based row index to a one-based page of eight rows', 'Rows 0 through 7 all belong on page 1.', 'Math.floor(x / 8) + 1', 'x // 8 + 1'),
      lesson('round', 'bundles_needed', 'Delivery bundles', 1, 'count the bundles needed to hold up to four items each', 'Even a single leftover item needs its own bundle.', 'Math.ceil(x / 4)', '(x + 3) // 4'),
      lesson('mirror', 'distance_to_target', 'Target distance', 1, 'measure the distance from a target of 12', 'Absolute value discards the direction of the difference.', 'Math.abs(12 - x)', 'abs(12 - x)'),
      lesson('units', 'flip_display', 'Two-digit swaps', 2, 'reverse the digits of a two-digit display, treating a single digit as zero-padded', 'The remainder gives the units digit. Move it to the tens place.', '(x % 10) * 10 + Math.floor(x / 10)', '(x % 10) * 10 + x // 10'),
      lesson('cap', 'bonus_points', 'A capped bonus', 1, 'double each count and cap the bonus at 30', 'Compare the doubled amount with the cap before returning.', 'Math.min(30, 2 * x)', 'min(30, 2 * x)'),
      lesson('stairs', 'tile_count', 'Staircase tiles', 2, 'count all the tiles in rows of lengths 1 through x', 'The first and last row lengths add to x + 1. Pairing rows explains the division by two.', 'x * (x + 1) / 2', 'x * (x + 1) // 2'),
      lesson('flags', 'low_bits', 'Low bits', 2, 'keep only the three lowest binary digits', 'The binary mask 111 keeps the contributions of 1, 2 and 4.', 'x & 7', 'x & 7'),
      lesson('toggle', 'flip_switch', 'Flipping a switch', 2, 'toggle just the bit with place value four', 'XOR with 4 adds four if that bit was clear and subtracts four if it was set.', 'x ^ 4', 'x ^ 4'),
      lesson('lowbit', 'lowest_bit', 'Binary alignment', 3, 'isolate the lowest set bit as a number, using zero for zero', 'Representing a negative number flips the bits and adds one. The first shared set bit survives AND.', 'x & -x', 'x & -x')
    ]
  },
  {
    key: 'strings', title: 'Strings & parsing', subject: 'labels',
    samples: [' A-19 ', 'code', 'A A 2', '  api-5', 'Go7', 'A-12-0', 'paper', 'beta-31', '  AAA ', '1234', 'yellow', 'v2-7', 'a', 'ReAD it', '  lab 42  ', 'Aba-A', 'a--9', 'team one two', 'xyz', 'a1b2c3', 'two  words', 'red-red', 'banana', 'trail   ', 'AAaAa'],
    lessons: [
      lesson('trim', 'trimmed_length', 'Visible characters', 1, 'count characters after trimming the ends', 'Spaces inside a label survive trimming.', 'x.trim().length', 'len(x.strip())'),
      lesson('hyphen', 'sections', 'Section breaks', 1, 'count sections separated by hyphens, including empty sections', 'Two consecutive hyphens leave an empty section between them.', 'x.split("-").length', 'len(x.split("-"))'),
      lesson('first', 'first_match', 'First matching letter', 1, 'find the first lowercase a, returning −1 if absent', 'Indexing starts at zero. An uppercase A is a different character.', 'x.indexOf("a")', 'x.find("a")'),
      lesson('last', 'last_dash', 'Last separator', 1, 'locate the final hyphen or return −1 when there is none', 'Search from the right while keeping indices measured from the left.', 'x.lastIndexOf("-")', 'x.rfind("-")'),
      lesson('words', 'word_count', 'Word boundaries', 2, 'count runs of non-space characters', 'Several adjacent spaces create no extra words here.', 'x.trim().split(/\\s+/).length', 'len(x.split())'),
      lesson('letters', 'count_a', 'Letter frequency', 2, 'count occurrences of a in either case', 'Converting to lowercase makes A and a comparable before counting.', 'x.toLowerCase().split("a").length - 1', 'x.lower().count("a")'),
      lesson('digits', 'digit_count', 'Embedded digits', 2, 'count individual digits in a label', 'The digit group 19 contributes two characters.', 'x.replace(/[^0-9]/g, "").length', 'sum(c.isdigit() for c in x)'),
      lesson('vowels', 'vowel_count', 'Vowel scan', 2, 'count vowels without distinguishing case', 'Only a, e, i, o and u count, including their uppercase versions.', '[...x.toLowerCase()].filter(c => "aeiou".includes(c)).length', 'sum(c in "aeiou" for c in x.lower())'),
      lesson('suffix', 'suffix_length', 'Suffix length', 2, 'count characters after the final hyphen, or the whole string if there is no hyphen', 'With no hyphen, the final segment is the entire label, including spaces.', 'x.split("-").at(-1).length', 'len(x.split("-")[-1])'),
      lesson('checksum', 'checksum', 'Digit checksum', 2, 'add the values of individual digit characters', 'Read each digit separately. The text 31 contributes four.', '[...x].reduce((s, c) => s + (Number(c) || 0), 0)', 'sum(int(c) for c in x if c.isdigit())'),
      lesson('ordinal', 'code_digit', 'Character codes', 3, 'take the character code of the first non-space character modulo ten', 'All examples use ASCII. The code for A is 65, a is 97 and 0 is 48.', 'x.trim().charCodeAt(0) % 10', 'ord(x.strip()[0]) % 10')
    ]
  },
  {
    key: 'arrays', title: 'Arrays & slicing', subject: 'rows', samples: lists,
    lessons: [
      lesson('edge', 'edge_total', 'Boundary values', 1, 'add the first and last entries of a row', 'An index of −1 from the end refers to the last element.', 'x[0] + x.at(-1)', 'x[0] + x[-1]'),
      lesson('second', 'backup', 'Backup selection', 1, 'take the second value from the end', 'The final element is one step from the end. Go one step farther.', 'x.at(-2)', 'x[-2]'),
      lesson('mid', 'middle_seat', 'Middle seat', 1, 'take the middle item, preferring the right one for even lengths', 'Integer division gives an index, starting at zero.', 'x[Math.floor(x.length / 2)]', 'x[len(x) // 2]'),
      lesson('tails', 'trailing_max', 'Trailing pair', 1, 'find the larger value among the last two entries', 'First make the two-element slice, then compare just those values.', 'Math.max(...x.slice(-2))', 'max(x[-2:])'),
      lesson('inner', 'interior_total', 'Trimmed samples', 2, 'total the entries strictly between the endpoints', 'The right boundary of a slice is excluded.', 'x.slice(1, -1).reduce((s, v) => s + v, 0)', 'sum(x[1:-1])'),
      lesson('stride', 'alternate_total', 'Alternating seats', 2, 'total the entries at even indices', 'Use the index parity, regardless of whether the value itself is even.', 'x.reduce((s, v, i) => s + (i % 2 ? 0 : v), 0)', 'sum(x[::2])'),
      lesson('rotate', 'next_seat', 'Rotating a queue', 2, 'move the first item to the back and read index one', 'After the rotation, the old second item is at index zero.', '[...x.slice(1), x[0]][1]', '(x[1:] + x[:1])[1]'),
      lesson('mirror-pair', 'seat_gap', 'Mirrored seats', 2, 'find the distance between the second and second-last values', 'On a row of three entries the two positions overlap.', 'Math.abs(x[1] - x.at(-2))', 'abs(x[1] - x[-2])'),
      lesson('indirect', 'lookup_index', 'A pointer in the data', 2, 'use the first value as a circular index into the same row', 'Take the remainder with the row length before looking up the item.', 'x[x[0] % x.length]', 'x[x[0] % len(x)]'),
      lesson('splice', 'remaining_pair', 'Removing the middle', 2, 'remove the second item from a copy and add the first two remaining items', 'Removing one item shifts later entries left. The original row stays intact.',
        'const copy = x.slice();\ncopy.splice(1, 1);\nreturn copy[0] + copy[1];', 'copy = x[:]\ncopy.pop(1)\nreturn copy[0] + copy[1]'),
      lesson('windows', 'best_pair', 'Overlapping pairs', 3, 'find the largest sum of two adjacent entries', 'Adjacent windows overlap, so the middle entries can participate in two pairs.', 'Math.max(...x.slice(1).map((v, i) => v + x[i]))', 'max(a + b for a, b in zip(x, x[1:]))')
    ]
  },
  {
    key: 'branches', title: 'Conditions & logic', subject: 'pairs',
    samples: [[3,5],[0,4],[9,2],[6,7],[3,3],[8,8],[5,0],[0,0],[0,9],[1,2],[4,3],[6,2],[7,7],[9,0],[0,5],[5,5],[8,4],[1,7],[2,6],[9,6]],
    lessons: [
      lesson('fallback', 'pick_amount', 'Fallback values', 1, 'choose the first nonzero number or return zero', 'A zero on the left sends evaluation to the right operand.', 'x[0] || x[1]', 'x[0] or x[1]'),
      lesson('gate', 'release_funds', 'Conditional release', 1, 'release the second amount only when the first is nonzero', 'Short-circuit evaluation returns an operand. The first zero can stop the check.', 'x[0] && x[1]', 'x[0] and x[1]'),
      lesson('larger', 'winning_bid', 'Choosing a bid', 1, 'take the higher of two bids', 'The conditional selects only one of its two branches.', 'x[0] > x[1] ? x[0] : x[1]', 'x[0] if x[0] > x[1] else x[1]'),
      lesson('shortage', 'unmet_demand', 'Supply shortage', 1, 'find unmet demand when demand is first and supply is second', 'There is no shortage if supply meets or exceeds demand.', 'x[0] > x[1] ? x[0] - x[1] : 0', 'x[0] - x[1] if x[0] > x[1] else 0'),
      lesson('bonus', 'team_bonus', 'Qualification bonus', 2, 'double the first score if either score reaches seven', 'Exactly seven qualifies. The score being doubled is always the first one.', 'x[0] * (x[0] >= 7 || x[1] >= 7 ? 2 : 1)', 'x[0] * (2 if x[0] >= 7 or x[1] >= 7 else 1)'),
      lesson('limited', 'capped_cost', 'An inclusive boundary', 2, 'add both amounts when the total is at most ten, otherwise charge ten', 'Follow the branch for sums exactly equal to the limit.', 'x[0] + x[1] <= 10 ? x[0] + x[1] : 10', 'sum(x) if sum(x) <= 10 else 10'),
      lesson('divider', 'group_count', 'Safe division', 2, 'divide the first amount into whole groups of the second size, using −1 when the size is zero', 'The division runs only if the denominator passes the guard.', 'x[1] ? Math.floor(x[0] / x[1]) : -1', 'x[0] // x[1] if x[1] else -1'),
      lesson('matches', 'pair_reward', 'A matching pair', 2, 'award the sum for a matching pair and a single point otherwise', 'Two zeros are equal even though neither is truthy.', 'x[0] === x[1] ? x[0] + x[1] : 1', 'sum(x) if x[0] == x[1] else 1'),
      lesson('parity', 'parity_score', 'Mixed pairs', 2, 'take the sum when the numbers have opposite parity and zero otherwise', 'The two remainders differ when exactly one entry is odd.', 'x[0] % 2 !== x[1] % 2 ? x[0] + x[1] : 0', 'sum(x) if x[0] % 2 != x[1] % 2 else 0'),
      lesson('bracket', 'invoice', 'Rate brackets', 2, 'price the first quantity at three per unit below five, and at two per unit otherwise, then add the second fee', 'Check whether the fixed fee is inside or outside the multiplication.', 'x[0] * (x[0] < 5 ? 3 : 2) + x[1]', 'x[0] * (3 if x[0] < 5 else 2) + x[1]'),
      lesson('tie', 'match_result', 'Priority rules', 3, 'award ten on a tie, the lead when the first wins, or minus one on a loss', 'The equality test returns early. The remaining test only sees unequal scores.',
        'if (x[0] === x[1]) return 10;\nif (x[0] < x[1]) return -1;\nreturn x[0] - x[1];', 'if x[0] == x[1]:\n    return 10\nif x[0] < x[1]:\n    return -1\nreturn x[0] - x[1]')
    ]
  },
  {
    key: 'loops', title: 'Loops & state', subject: 'runs', samples: lists,
    lessons: [
      lesson('stop', 'before_alert', 'Early exit', 1, 'add only the values before the first reading above six', 'The break happens before the large reading is added.',
        'let s = 0;\nfor (const v of x) {\n  if (v > 6) break;\n  s += v;\n}\nreturn s;', 's = 0\nfor v in x:\n    if v > 6:\n        break\n    s += v\nreturn s'),
      lesson('skip', 'reading_total', 'Skipped turns', 1, 'sum readings of at least four', 'Continue starts the next iteration immediately. It does not end the loop.',
        'let s = 0;\nfor (const v of x) {\n  if (v < 4) continue;\n  s += v;\n}\nreturn s;', 's = 0\nfor v in x:\n    if v < 4:\n        continue\n    s += v\nreturn s'),
      lesson('goal', 'goal_position', 'Crossing a goal', 2, 'count readings needed to reach ten, taking the full row if the total stays below ten', 'Check the total before taking another item.',
        'let i = 0, s = 0;\nwhile (i < x.length && s < 10) {\n  s += x[i];\n  i++;\n}\nreturn i;', 'i = s = 0\nwhile i < len(x) and s < 10:\n    s += x[i]\n    i += 1\nreturn i'),
      lesson('swing', 'swing_score', 'Changing direction', 2, 'alternate addition and subtraction starting with addition', 'The sign flips after using each value.',
        'let s = 0, sign = 1;\nfor (const v of x) {\n  s += sign * v;\n  sign *= -1;\n}\nreturn s;', 's, sign = 0, 1\nfor v in x:\n    s += sign * v\n    sign *= -1\nreturn s'),
      lesson('reset', 'after_reset', 'A reset signal', 2, 'total the readings after the last value below three', 'A small reading erases the running total without adding itself.',
        'let s = 0;\nfor (const v of x) {\n  s = v < 3 ? 0 : s + v;\n}\nreturn s;', 's = 0\nfor v in x:\n    s = 0 if v < 3 else s + v\nreturn s'),
      lesson('rises', 'climb_count', 'Counting climbs', 2, 'count strict increases between adjacent readings', 'There is one fewer comparison than readings. Ties do not count.',
        'let count = 0;\nfor (let i = 1; i < x.length; i++) {\n  if (x[i] > x[i-1]) count++;\n}\nreturn count;', 'count = 0\nfor i in range(1, len(x)):\n    if x[i] > x[i-1]:\n        count += 1\nreturn count'),
      lesson('records', 'high_count', 'Record breakers', 2, 'count new highs, including the first reading', 'A later occurrence of the current maximum does not break the record.',
        'let high = -1, hits = 0;\nfor (const v of x) {\n  if (v <= high) continue;\n  high = v;\n  hits++;\n}\nreturn hits;', 'high, hits = -1, 0\nfor v in x:\n    if v <= high:\n        continue\n    high = v\n    hits += 1\nreturn hits'),
      lesson('digits-loop', 'display_digits', 'Rolling display', 2, 'retain the last two digits as readings arrive', 'Multiplying by ten opens a slot for the next digit. Modulo 100 drops older digits.',
        'let n = 0;\nfor (const v of x) n = (n * 10 + v) % 100;\nreturn n;', 'n = 0\nfor v in x:\n    n = (n * 10 + v) % 100\nreturn n'),
      lesson('streak', 'final_streak', 'A streak at the finish', 2, 'count consecutive values above three at the end of the row', 'There is no separate maximum variable, so only the final streak survives.',
        'let run = 0;\nfor (const v of x) run = v > 3 ? run + 1 : 0;\nreturn run;', 'run = 0\nfor v in x:\n    run = run + 1 if v > 3 else 0\nreturn run'),
      lesson('inversions', 'count_inversions', 'Out-of-order pairs', 3, 'count pairs where an earlier value exceeds a later one', 'Only consider j greater than i. Equal values never add to the total.',
        'let n = 0;\nfor (let i = 0; i < x.length; i++) {\n  for (let j = i+1; j < x.length; j++) {\n    if (x[i] > x[j]) n++;\n  }\n}\nreturn n;', 'n = 0\nfor i in range(len(x)):\n    for j in range(i+1, len(x)):\n        if x[i] > x[j]:\n            n += 1\nreturn n'),
      lesson('best-run', 'best_gain', 'Best recovery', 3, 'find the largest gain across a contiguous run after subtracting four per turn, allowing an empty run', 'A negative running gain cannot improve a later run, so reset it to zero.',
        'let best = 0, run = 0;\nfor (const v of x) {\n  run = Math.max(0, run + v - 4);\n  best = Math.max(best, run);\n}\nreturn best;', 'best = run = 0\nfor v in x:\n    run = max(0, run + v - 4)\n    best = max(best, run)\nreturn best')
    ]
  },
  {
    key: 'objects', title: 'Objects & dictionaries', subject: 'records',
    samples: [{a:3,b:2},{b:4},{a:7},{},{a:0,b:6},{a:3,c:8},{a:4,b:2,c:6},{b:0},{c:7},{a:8,b:0},{b:9,c:3},{a:0,c:1},{a:6,b:6},{a:1,b:2,c:3},{a:2},{a:5,b:8},{a:9,c:3},{b:3,c:4},{a:0,b:0,c:0}],
    lessons: [
      lesson('missing', 'read_setting', 'Missing fields', 1, 'read a with a default of five for missing keys', 'An existing zero is different from a missing key.', 'x.a ?? 5', 'x.get("a", 5)'),
      lesson('truthy', 'pick_setting', 'A blank override', 1, 'use a when it is nonzero and fall back to b or zero', 'Unlike a missing-key check, a truth test rejects zero too.', 'x.a || x.b || 0', 'x.get("a") or x.get("b") or 0'),
      lesson('key-count', 'field_count', 'Profile completeness', 1, 'count the fields present', 'Count the keys even when their associated values are zero.', 'Object.keys(x).length', 'len(x)'),
      lesson('merge', 'merged_total', 'Overriding defaults', 2, 'add a and b after filling missing entries with two and three respectively', 'The right side of the merge overwrites values from the left.',
        'const row = {a: 2, b: 3, ...x};\nreturn row.a + row.b;', 'row = {"a": 2, "b": 3, **x}\nreturn row["a"] + row["b"]'),
      lesson('delete-key', 'remaining_total', 'Removing a field', 2, 'total the remaining values after excluding b', 'Only the copy changes. Removing an absent field leaves the others alone.',
        'const row = {...x};\ndelete row.b;\nreturn Object.values(row).reduce((s, n) => s + n, 0);', 'row = x.copy()\nrow.pop("b", None)\nreturn sum(row.values())'),
      lesson('presence', 'choose_field', 'An explicit override', 2, 'return b whenever present, otherwise use a or minus one', 'A membership test checks for the key itself.', '"b" in x ? x.b : (x.a ?? -1)', 'x["b"] if "b" in x else x.get("a", -1)'),
      lesson('field-max', 'highest_score', 'Largest field', 1, 'find the largest value with zero as a floor', 'The extra zero also covers an empty record.', 'Math.max(0, ...Object.values(x))', 'max([0, *x.values()])'),
      lesson('dedup-values', 'distinct_scores', 'Shared values', 2, 'count distinct field values', 'Different keys can contribute the same value only once.', 'new Set(Object.values(x)).size', 'len(set(x.values()))'),
      lesson('key-select', 'resolve_field', 'A computed key', 2, 'read c when a exists and b otherwise, defaulting to zero', 'Resolve the key choice before retrieving its value.',
        'const key = "a" in x ? "c" : "b";\nreturn x[key] ?? 0;', 'key = "c" if "a" in x else "b"\nreturn x.get(key, 0)'),
      lesson('update', 'updated_score', 'A field increment', 2, 'increment a by the value of b, using zero and one as their defaults', 'An explicit zero increment must remain zero.',
        'const row = {...x};\nrow.a = (row.a ?? 0) + (row.b ?? 1);\nreturn row.a;', 'row = dict(x)\nrow["a"] = row.get("a", 0) + row.get("b", 1)\nreturn row["a"]'),
      lesson('weights', 'weighted_score', 'Weighted fields', 3, 'weight a by one, b by two and c by three, then sum', 'Use each key to look up its own multiplier, independent of insertion order.',
        'const weights = {a: 1, b: 2, c: 3};\nlet total = 0;\nfor (const k of Object.keys(x)) total += weights[k] * x[k];\nreturn total;', 'weights = {"a": 1, "b": 2, "c": 3}\nreturn sum(weights[k] * v for k, v in x.items())')
    ]
  },
  {
    key: 'sets', title: 'Sets & duplicates', subject: 'groups', samples: [...lists, [2,2,2,2,2], [0,1,0,3], [7,7,7,9], [1,1,1,1], [5,5,5,1,1]],
    lessons: [
      lesson('cardinality', 'guest_count', 'Guest list size', 1, 'count distinct entries', 'A set remembers just one copy of each value.', 'new Set(x).size', 'len(set(x))'),
      lesson('surplus', 'extra_copies', 'Extra copies', 1, 'count copies beyond the first occurrence of each value', 'Subtract the number of unique entries from the number of slots.', 'x.length - new Set(x).size', 'len(x) - len(set(x))'),
      lesson('unique-total', 'unique_total', 'One vote each', 2, 'sum each distinct value once', 'Create the set before adding anything.', '[...new Set(x)].reduce((s, n) => s + n, 0)', 'sum(set(x))'),
      lesson('first-repeat', 'first_repeat', 'First duplicate', 2, 'return the first value encountered twice or minus one if none repeat', 'Check membership before inserting. The first value to repeat need not be the smallest.',
        'const seen = new Set();\nfor (const n of x) {\n  if (seen.has(n)) return n;\n  seen.add(n);\n}\nreturn -1;', 'seen = set()\nfor n in x:\n    if n in seen:\n        return n\n    seen.add(n)\nreturn -1'),
      lesson('union', 'shortlist_size', 'Combined shortlist', 2, 'count distinct entries after adding two and four', 'Neither new value increases the size if it was already there.', 'new Set([...x, 2, 4]).size', 'len(set(x) | {2, 4})'),
      lesson('overlap', 'matches_found', 'Shared membership', 2, 'count unique values also found in the shortlist of one, three and five', 'Only values in both collections survive the intersection.', '[...new Set(x)].filter(v => [1, 3, 5].includes(v)).length', 'len(set(x) & {1, 3, 5})'),
      lesson('outside', 'outsiders', 'Outside the group', 2, 'count unique entries other than two and three', 'Repeated values disappear before the two exclusions are applied.', '[...new Set(x)].filter(v => ![2, 3].includes(v)).length', 'len(set(x) - {2, 3})'),
      lesson('frequency', 'peak_frequency', 'Most frequent count', 2, 'find the frequency of the most common entry', 'The result is a count. Several values can share it.', 'Math.max(...x.map(v => x.filter(w => v === w).length))', 'max(x.count(v) for v in x)'),
      lesson('singles', 'single_visits', 'One-time visitors', 2, 'count entries that occur exactly once', 'Every copy of a repeated item fails the uniqueness test.', 'x.filter(v => x.indexOf(v) === x.lastIndexOf(v)).length', 'sum(x.count(v) == 1 for v in x)'),
      lesson('pairs', 'pair_count', 'Complete pairs', 3, 'count disjoint pairs of identical entries', 'Calculate the number of complete pairs independently for each distinct value.', '[...new Set(x)].reduce((s, v) => s + Math.floor(x.filter(w => w === v).length / 2), 0)', 'sum(x.count(v) // 2 for v in set(x))'),
      lesson('gap', 'free_slot', 'First free slot', 3, 'find the smallest missing positive integer', 'Start at one, move up while the slot is occupied and stop at the first gap.',
        'const used = new Set(x);\nlet i = 1;\nwhile (used.has(i)) i++;\nreturn i;', 'used = set(x)\ni = 1\nwhile i in used:\n    i += 1\nreturn i')
    ]
  },
  {
    key: 'functions', title: 'Functions & scope', subject: 'inputs', samples: integers,
    lessons: [
      lesson('default-arg', 'base_charge', 'A default multiplier', 1, 'multiply by the default factor of three', 'The second parameter takes its default only when omitted.',
        'const scale = (v, k = 3) => v * k;\nreturn scale(x);', 'def scale(v, k=3):\n    return v * k\nreturn scale(x)'),
      lesson('chain', 'transform', 'Order of calls', 1, 'square the result of adding two', 'Evaluate the inner call before passing its result to the outer call.',
        'const square = n => n * n;\nconst add = n => n + 2;\nreturn square(add(x));', 'def square(n):\n    return n * n\ndef add(n):\n    return n + 2\nreturn square(add(x))'),
      lesson('early', 'adjust_price', 'An early return', 1, 'subtract five unless the input is below five, in which case return it unchanged', 'A return leaves the function immediately. Only one return statement runs.',
        'if (x < 5) return x;\nreturn x - 5;', 'if x < 5:\n    return x\nreturn x - 5'),
      lesson('shadow', 'combined_score', 'A shadowed name', 2, 'combine the outer value with twice the remainder after division by five', 'The inner parameter named x temporarily hides the outer x.',
        'function twice(x) {\n  return x * 2;\n}\nreturn x + twice(x % 5);', 'def twice(x):\n    return x * 2\nreturn x + twice(x % 5)'),
      lesson('capture', 'apply_offset', 'Captured offset', 2, 'build an offset from the input and apply it to seven', 'The returned function continues to see the outer x after make returns.',
        'const make = () => n => n + x;\nconst offset = make();\nreturn offset(7);', 'def make():\n    return lambda n: n + x\noffset = make()\nreturn offset(7)'),
      lesson('apply', 'compound', 'A repeated callback', 2, 'apply the rule twice, each time doubling and adding one', 'The output of the first call is the input to the second.',
        'const applyTwice = (f, n) => f(f(n));\nreturn applyTwice(v => v * 2 + 1, x);', 'def twice(f, n):\n    return f(f(n))\nreturn twice(lambda v: v * 2 + 1, x)'),
      lesson('binding', 'read_later', 'A live binding', 2, 'read the input after it has been tripled and add one', 'The closure looks up x when called. It does not freeze the earlier value.',
        'const read = () => x;\nx *= 3;\nreturn read() + 1;', 'def read():\n    return x\nx *= 3\nreturn read() + 1'),
      lesson('arguments', 'balance', 'Rest arguments', 2, 'subtract the remaining arguments from the first one', 'Only arguments following the first enter the variable-length collection.',
        'function debit(start, ...costs) {\n  return costs.reduce((s, v) => s - v, start);\n}\nreturn debit(x, 2, x % 3);', 'def debit(start, *costs):\n    return start - sum(costs)\nreturn debit(x, 2, x % 3)'),
      lesson('counter', 'two_readings', 'Private counter', 3, 'sum the first two readings of a counter that starts at x and increases before each read', 'Both calls use the same captured variable. Record the first return before the second increment.',
        'function next() {\n  x += 1;\n  return x;\n}\nreturn next() + next();', 'def advance():\n    nonlocal x\n    x += 1\n    return x\nreturn advance() + advance()'),
      lesson('freeze', 'combine_snapshot', 'An earlier snapshot', 3, 'multiply the original value by two before adding the updated value', 'The saved argument is fixed before x increases, while the outer reference changes.',
        'const bind = v => () => v * 2;\nconst old = bind(x);\nx += 3;\nreturn old() + x;', 'def old(v=x):\n    return v * 2\nx += 3\nreturn old() + x'),
      lesson('dispatch', 'apply_rule', 'A function table', 3, 'increment even numbers and halve odd numbers with integer rounding down', 'The remainder selects the function before that function is called.',
        'const ops = [v => v + 1, v => Math.floor(v / 2)];\nreturn ops[x % 2](x);', 'ops = [lambda v: v + 1, lambda v: v // 2]\nreturn ops[x % 2](x)')
    ]
  },
  {
    key: 'ordering', title: 'Sorting & search', subject: 'batches', samples: lists,
    lessons: [
      lesson('runner', 'runner_up', 'Second place', 1, 'take the second value in descending order, counting ties', 'Equal entries occupy separate positions.', 'x.slice().sort((a, b) => b - a)[1]', 'sorted(x, reverse=True)[1]'),
      lesson('min-index', 'first_minimum', 'First minimum', 1, 'locate the first smallest value in the original row', 'Find the minimum first and then search the unsorted input for its index.', 'x.indexOf(Math.min(...x))', 'x.index(min(x))'),
      lesson('reverse-search', 'last_peak', 'The last peak', 2, 'locate the last occurrence of the largest value', 'When the maximum repeats, work from the right and convert back to a forward index.', 'x.lastIndexOf(Math.max(...x))', 'len(x) - 1 - x[::-1].index(max(x))'),
      lesson('median', 'lower_median', 'Lower median', 2, 'find the lower middle value after sorting', 'For an even number of values, choose the left of the two central items.', 'x.slice().sort((a, b) => a - b)[Math.floor((x.length - 1) / 2)]', 'sorted(x)[(len(x) - 1) // 2]'),
      lesson('nearest', 'closest_entry', 'Closest to five', 2, 'choose the entry nearest to five, keeping the earlier entry on ties', 'The comparison uses distance rather than the number itself. Equal distances retain input order.', 'x.slice().sort((a,b) => Math.abs(a-5) - Math.abs(b-5))[0]', 'min(x, key=lambda v: abs(v-5))'),
      lesson('qualify', 'first_qualifier', 'First qualifier', 1, 'find the index of the first entry above five or return minus one', 'Scan from the beginning and stop at the first match.', 'x.findIndex(v => v > 5)', 'next((i for i,v in enumerate(x) if v > 5), -1)'),
      lesson('spread', 'inner_spread', 'A trimmed spread', 2, 'compute the difference between the second largest and second smallest entries', 'After removing both endpoints of the sorted row, compare the new endpoints.',
        'const a = x.slice().sort((a, b) => a - b);\nreturn a.at(-2) - a[1];', 'a = sorted(x)\nreturn a[-2] - a[1]'),
      lesson('parity-order', 'first_priority', 'Stable grouping', 2, 'choose the first even value, falling back to the original first value', 'The sort key puts even entries first while keeping the order inside each group.', 'x.slice().sort((a,b) => a % 2 - b % 2)[0]', 'sorted(x, key=lambda n: n % 2)[0]'),
      lesson('moved', 'changed_positions', 'Changed positions', 3, 'count positions whose value differs after sorting', 'Compare values at corresponding indices. Exchanging identical values makes no difference.',
        'const a = x.slice().sort((a, b) => a - b);\nreturn a.filter((v, i) => x[i] !== v).length;', 'sum(a != b for a, b in zip(x, sorted(x)))'),
      lesson('insert', 'insert_at', 'Insertion point', 3, 'find the first sorted position where four could be inserted before ties', 'When the midpoint is already four, shrink the right boundary.',
        'const a = x.slice().sort((a, b) => a - b);\nlet lo = 0, hi = a.length;\nwhile (lo < hi) {\n  const m = Math.floor((lo + hi) / 2);\n  if (a[m] < 4) lo = m + 1;\n  else hi = m;\n}\nreturn lo;', 'a = sorted(x)\nlo, hi = 0, len(a)\nwhile lo < hi:\n    m = (lo + hi) // 2\n    if a[m] < 4:\n        lo = m + 1\n    else:\n        hi = m\nreturn lo'),
      lesson('two-pointers', 'shared_trips', 'Pairs under a limit', 3, 'count disjoint pairs that can share a capacity of ten using the lightest and heaviest remaining items', 'Always remove the heaviest item. Remove its partner only if both fit.',
        'const a = x.slice().sort((a,b) => a-b);\nlet i = 0, j = a.length-1, n = 0;\nwhile (i < j) {\n  if (a[i] + a[j] <= 10) { n++; i++; }\n  j--;\n}\nreturn n;', 'a = sorted(x)\ni, j, n = 0, len(a)-1, 0\nwhile i < j:\n    if a[i] + a[j] <= 10:\n        n += 1\n        i += 1\n    j -= 1\nreturn n')
    ]
  },
  {
    key: 'recursion', title: 'Recursion', subject: 'numbers',
    samples: [1, 2, 3, 5, 7, 8, 10, 12, 13, 17, 19, 21, 23, 4, 6, 11, 14, 16, 18, 15, 9],
    lessons: [
      lesson('countdown', 'steps_left', 'Skipping steps', 1, 'count how many subtractions of two reach zero or below', 'A positive odd value needs one more call after it reaches one.',
        'if (x <= 0) return 0;\nreturn 1 + measure(x - 2);', 'if x <= 0:\n    return 0\nreturn 1 + measure(x - 2)'),
      lesson('halve', 'halving_depth', 'Halving a stack', 2, 'count how many whole-number halvings it takes to reach zero', 'Count each positive argument once, even the last one.',
        'if (!x) return 0;\nreturn 1 + measure(Math.floor(x / 2));', 'if not x:\n    return 0\nreturn 1 + measure(x // 2)'),
      lesson('skip-sum', 'step_total', 'Every other step', 2, 'sum the positive terms starting at the input and stepping down by two', 'The values added on the way back have the same parity as the starting number.',
        'if (x < 1) return 0;\nreturn x + measure(x - 2);', 'if x < 1:\n    return 0\nreturn x + measure(x - 2)'),
      lesson('bits', 'lit_bits', 'Lit switches', 2, 'count the ones in the binary representation', 'The remainder by two tells you the last bit. Integer division removes that bit.',
        'if (x === 0) return 0;\nreturn x % 2 + measure(x >> 1);', 'if x == 0:\n    return 0\nreturn x % 2 + measure(x >> 1)'),
      lesson('digits-base', 'ternary_sum', 'Base-three digits', 2, 'sum the digits of the input written in base three', 'Follow the remainders as the argument shrinks by a factor of three.',
        'if (x < 3) return x;\nreturn x % 3 + measure(Math.floor(x / 3));', 'if x < 3:\n    return x\nreturn x % 3 + measure(x // 3)'),
      lesson('unwind', 'unwind', 'Subtraction on return', 2, 'subtract the result for one less from the current input until the base case of zero', 'Start at zero and work outward. Each subtraction uses the entire previous result.',
        'if (x === 0) return 0;\nreturn x - measure(x - 1);', 'if x == 0:\n    return 0\nreturn x - measure(x - 1)'),
      lesson('common', 'common_factor', 'A common divisor', 3, 'find the greatest common divisor of the input and twelve', 'Each pair becomes the divisor and the remainder. Stop when the second number is zero.',
        'function gcd(a, b) {\n  return b === 0 ? a : gcd(b, a % b);\n}\nreturn gcd(x, 12);', 'def gcd(a, b):\n    return a if b == 0 else gcd(b, a % b)\nreturn gcd(x, 12)'),
      lesson('leaves', 'batch_count', 'Splitting a batch', 3, 'count terminal batches when each batch above three splits into two near-equal halves', 'An odd batch splits into unequal sizes. Count leaves, excluding the internal calls.',
        'if (x <= 3) return 1;\nconst h = Math.floor(x / 2);\nreturn measure(h) + measure(x - h);', 'if x <= 3:\n    return 1\nh = x // 2\nreturn measure(h) + measure(x - h)'),
      lesson('twos', 'odd_factor', 'A factor of two', 2, 'remove every factor of two and return the remaining odd number', 'The first odd argument ends the chain. Multiplication never happens on return.',
        'if (x % 2) return x;\nreturn measure(x / 2);', 'if x % 2:\n    return x\nreturn measure(x // 2)'),
      lesson('ways', 'climb_paths', 'Ways up a staircase', 3, 'count one-step and two-step paths up a staircase whose height is the input’s last digit', 'There is one way to take zero steps. Partition other paths by the size of the final hop.',
        'function ways(n) {\n  if (n < 2) return 1;\n  return ways(n-1) + ways(n-2);\n}\nreturn ways(x % 10);', 'def ways(n):\n    if n < 2:\n        return 1\n    return ways(n-1) + ways(n-2)\nreturn ways(x % 10)'),
      lesson('tail', 'reverse_digits', 'An accumulator on the way down', 3, 'reverse the decimal digits of the input as an integer', 'The accumulator shifts left one decimal place each time a digit is removed.',
        'function go(n, acc) {\n  if (!n) return acc;\n  return go(Math.floor(n/10), acc*10 + n%10);\n}\nreturn go(x, 0);', 'def go(n, acc):\n    if not n:\n        return acc\n    return go(n // 10, acc*10 + n%10)\nreturn go(x, 0)')
    ]
  },
  {
    key: 'pipelines', title: 'Data pipelines', subject: 'rows', samples: lists,
    lessons: [
      lesson('even-sum', 'even_total', 'An even contribution', 1, 'add only the even entries', 'An empty selection leaves the initial sum at zero.',
        'x.filter(v => v % 2 === 0).reduce((s,v) => s + v, 0)', 'sum(v for v in x if v % 2 == 0)'),
      lesson('squares', 'sum_squares', 'Sum of squares', 1, 'square each entry and add the squares', 'The multiplication happens before accumulation.',
        'x.map(v => v * v).reduce((s,v) => s + v, 0)', 'sum(v*v for v in x)'),
      lesson('mark', 'high_count_scaled', 'A threshold after scaling', 1, 'double each entry and count how many results exceed ten', 'The limit applies to the transformed values. Exactly ten misses the cutoff.',
        'x.map(v => 2*v).filter(v => v > 10).length', 'sum(1 for v in x if 2*v > 10)'),
      lesson('product', 'factor_product', 'Nonzero factors', 2, 'multiply all nonzero entries with a starting value of one', 'Removing a zero before multiplication matters. An empty product equals one.',
        'x.filter(Boolean).reduce((p,v) => p*v, 1)', 'from math import prod\nreturn prod(v for v in x if v)'),
      lesson('rebate', 'payable', 'An allowance per entry', 2, 'subtract three from each entry, clamp individual results to zero and add them', 'Apply the allowance to each entry separately.',
        'const costs = x.map(v => Math.max(0, v - 3));\nreturn costs.reduce((s,v) => s + v, 0);', 'costs = [max(0, v - 3) for v in x]\nreturn sum(costs)'),
      lesson('reindex', 'weighted_total', 'A new order after filtering', 2, 'keep values over two and sum them with one-based position weights in the filtered row', 'Discarded entries do not occupy a position in the new row.',
        'const kept = x.filter(v => v > 2);\nreturn kept.reduce((s,v,i) => s + v*(i+1), 0);', 'kept = [v for v in x if v > 2]\nreturn sum(i*v for i, v in enumerate(kept, 1))'),
      lesson('top-two', 'top_scores', 'Two qualifying results', 2, 'sum the two highest entries below eight, or all qualifying entries if fewer remain', 'Filter before sorting and slicing. Equal values each take a slot.',
        'const low = x.filter(v => v < 8);\nlow.sort((a,b) => b - a);\nreturn low.slice(0, 2).reduce((s,v) => s + v, 0);', 'low = sorted((v for v in x if v < 8), reverse=True)\nreturn sum(low[:2])'),
      lesson('expansion', 'expanded_size', 'Expanding a row', 2, 'pair each entry with its successor and count the distinct numbers across all pairs', 'Two adjacent numbers can create overlapping pairs. Flatten before counting.',
        'const pairs = x.flatMap(v => [v, v+1]);\nreturn new Set(pairs).size;', 'pairs = [n for v in x for n in (v, v+1)]\nreturn len(set(pairs))'),
      lesson('zip-total', 'path_length', 'Distance traveled', 2, 'sum absolute differences between consecutive entries', 'Every interior point contributes to two adjacent differences.',
        'const gaps = x.slice(1).map((v,i) => Math.abs(v - x[i]));\nreturn gaps.reduce((s,v) => s + v, 0);', 'gaps = [abs(a-b) for a,b in zip(x, x[1:])]\nreturn sum(gaps)'),
      lesson('running-high', 'peak_total', 'Watching the prefix', 3, 'sum the largest value seen at each position so far', 'A high point can keep contributing even when the next few entries are smaller.',
        'let high = 0;\nconst peaks = x.map(v => high = Math.max(high,v));\nreturn peaks.reduce((s,v) => s + v, 0);', 'from itertools import accumulate\nreturn sum(accumulate(x, max))'),
      lesson('right-fold', 'fold_right', 'Reading from the right', 3, 'fold the row from right to left by subtracting the running result from each entry', 'Write out the nested subtractions with parentheses, starting at the right edge.',
        'x.reduceRight((s,v) => v - s, 0)', 'from functools import reduce\nreturn reduce(lambda s,v: v-s, reversed(x), 0)')
    ]
  }
];
