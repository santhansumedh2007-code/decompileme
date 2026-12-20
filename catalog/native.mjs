// C, C++ and Java share the integer algorithms here. @ marks the repair site.
// Array cases carry their length in n. The emitter supplies each language's
// declarations, headers, call syntax, helpers and output formatting.
import { scriptRepairs } from './paired-repairs.mjs';
const rule = (body, ...repairs) => ({ body, repairs });
const expression = (...repairs) => rule('return @;', ...repairs);
const reuse = (key, lang = 'js') => scriptRepairs(key, lang).map(s =>
  s.replaceAll('===', '==').replaceAll('!==', '!=').replaceAll('Math.', ''));
const loop = (body, start = '0') => `for (int i = ${start}; i < n; i++) {\n  int v = x[i];\n  ${body}\n}`;
const sum = (body, ...choices) => rule('int s = 0;\n' + loop(body) + '\nreturn s;', ...choices);
const scan = (test, ...choices) => sum(`if (${test}) s++;`, ...choices);
const digits = "v >= '0' && v <= '9'";
const lower = "int v = x[i];\n  if (v >= 'A' && v <= 'Z') v += 'a'-'A';";
const histogram = 'int freq[11] = {0};\nfor (int i = 0; i < n; i++) freq[x[i]]++;\n';
const tally = (line, ...choices) => rule(histogram + 'int s = 0;\nfor (int i = 0; i < 10; i++) {\n  int f = freq[i];\n  ' + line + '\n}\nreturn s;', ...choices);
const ordered = (body, ...choices) => rule('int a[5] = {0};\nfor (int i = 0; i < n; i++) a[i] = x[i];\nSORT\n' + body, ...choices);
const entry = (body, ...choices) => rule('int a = x[0], b = x[1], c = x[2];\n' + body, ...choices);
const fields = (...choices) => entry('return @;', ...choices);
const helper = (fn, body, ...choices) => ({ ...rule(body, ...choices), helper: fn });

export const native = {
  boxes: expression('x / 6', 'x % 6', 'x / 5', '(x + 5) / 6', '6 * x'),
  clock: expression(...reuse('clock')),
  page: expression('x / 8 + 1', '(x + 1) / 8', 'x / 8', 'x % 8 + 1', 'x / 9'),
  round: expression('(x + 3) / 4', 'x / 4', '(x + 2) / 4', '(x + 2) / 3', 'x % 4'),
  mirror: expression(...reuse('mirror')),
  units: rule('return @ + x / 10;', '(x % 10) * 10', 'x % 10', 'x / 10 * 10', 'x * 10', '(x % 10) + 10'),
  cap: expression(...reuse('cap')),
  stairs: expression(...reuse('stairs')),
  flags: expression(...reuse('flags')),
  toggle: expression(...reuse('toggle')),
  lowbit: expression(...reuse('lowbit')),

  trim: rule("int l = 0, r = n;\nwhile (l < n && x[l] == ' ') l++;\nwhile (r > l && x[r-1] == ' ') r--;\nreturn @;", 'r - l', 'n', 'n - l', 'r', 'n - r'),
  hyphen: rule("int parts = @;\nfor (int i = 0; i < n; i++) {\n  if (x[i] == '-') parts++;\n}\nreturn parts;", '1', '0', 'n', '2', '-1'),
  first: rule("for (int i = 0; i < n; i++) {\n  if (@) return i;\n}\nreturn -1;", "x[i] == 'a'", "x[i] == 'A'", "x[i] != 'a'", "x[i] == 'a' || x[i] == 'A'", "x[i] == ' '"),
  last: rule("int pos = -1;\nfor (int i = 0; i < n; i++) {\n  if (@) pos = i;\n}\nreturn pos;", "x[i] == '-'", "x[i] == '-' && pos < 0", "x[i] != '-'", "x[i] == ' '", "x[i] == '-' && pos >= 0"),
  words: scan("v != ' ' && (@)", "i == 0 || x[i-1] == ' '", "i > 0 && x[i-1] == ' '", "i == 0", "i > 0 && x[i-1] != ' '", "i >= 0"),
  letters: scan('@', "v == 'a' || v == 'A'", "v == 'a'", "v == 'A'", "v == 'a' && v == 'A'", "v != 'a'"),
  digits: scan('@', digits, "v < '0' || v > '9'", "v > '0' && v <= '9'", "v >= 'a' && v <= 'z'", "v >= '0'"),
  vowels: rule("int count = 0;\nfor (int i = 0; i < n; i++) {\n  " + lower + "\n  if (v=='a' || v=='e' || v=='i' ||\n      v=='o' || v=='u') count += @;\n}\nreturn count;", '1', 'i', '2', '0', 'i+1'),
  suffix: rule("int last = -1;\nfor (int i = 0; i < n; i++) {\n  if (x[i] == '-') last = i;\n}\nreturn @;", 'n - last - 1', 'n - last', 'last', 'n', 'last + 1'),
  checksum: sum(`if (${digits}) s += @;`, "v - '0'", '1', 'v', "v - '1'", '10*v'),
  ordinal: rule("int i = 0;\nwhile (i < n && x[i] == ' ') i++;\nreturn (@) % 10;", 'x[i]', 'x[0]', 'n', 'i', 'x[n-1]'),

  edge: expression('x[0] + x[n-1]', 'x[0] + x[1]', 'x[1] + x[n-1]', 'x[0] + x[n-2]', 'x[n-1]'),
  second: expression('x[n-2]', 'x[n-1]', 'x[1]', 'x[2]', 'x[0]'),
  mid: rule('return x[@];', 'n / 2', '(n-1) / 2', 'n/2 - 1', 'n-1', '0'),
  tails: expression('max(x[n-2], x[n-1])', 'min(x[n-2], x[n-1])', 'max(x[0], x[1])', 'x[n-1]', 'x[n-2]'),
  inner: rule('int total = 0;\nfor (int i = 1; @; i++) total += x[i];\nreturn total;', 'i < n-1', 'i < n', 'i < n-2', 'i <= 1', 'i < 1'),
  stride: sum('if (@) s += v;', 'i % 2 == 0', 'i % 2 == 1', 'v % 2 == 0', 'i % 3 == 0', 'v % 2 == 1'),
  rotate: rule('int rotated[5] = {0};\nfor (int i = 0; i < n; i++) {\n  rotated[i] = x[@];\n}\nreturn rotated[1];', '(i+1) % n', '(i+n-1) % n', 'i', '(i+2) % n', 'n-1-i'),
  'mirror-pair': rule('return abs(@);', 'x[1] - x[n-2]', 'x[0] - x[n-1]', 'x[1] - x[n-1]', 'x[0] - x[n-2]', 'x[1] + x[n-2]'),
  indirect: rule('return x[@];', 'x[0] % n', 'x[0] % (n-1)', 'x[n-1] % n', 'x[1] % n', '0'),
  splice: rule('int copy[5] = {0};\nint j = 0;\nfor (int i = 0; i < n; i++) {\n  if (@) continue;\n  copy[j++] = x[i];\n}\nreturn copy[0] + copy[1];', 'i == 1','i == 0','i == 2','i == n-1','i == n'),
  windows: rule('int best = 0;\nfor (int i = 1; i < n; i++) {\n  best = max(best, @);\n}\nreturn best;', 'x[i-1] + x[i]', 'x[i] + x[i]', 'x[i-1] + x[0]', 'x[i] + x[0]', 'x[i] - x[i-1]'),

  fallback: expression('x[0] != 0 ? x[0] : x[1]', 'x[0] >= 0 ? x[0] : x[1]', 'x[0] == 0 ? x[0] : x[1]', 'x[1] != 0 ? x[1] : x[0]', 'x[0] + x[1]'),
  gate: expression('x[0] != 0 ? x[1] : 0', 'x[0] != 0 ? x[0] : x[1]', 'x[1] != 0 ? x[0] : 0', 'x[1]', 'x[0] * x[1]'),
  larger: rule('return @ ? x[0] : x[1];', ...reuse('larger')),
  shortage: expression(...reuse('shortage').slice(0,4), 'min(x[0],x[1])'),
  bonus: rule('return x[0] * (@ ? 2 : 1);', ...reuse('bonus')),
  limited: rule('return @ ? x[0]+x[1] : 10;', ...reuse('limited')),
  divider: rule('if (x[1] == 0) return -1;\nreturn @;', 'x[0] / x[1]', '(x[0]+x[1]-1) / x[1]', '(x[0] + x[1]/2) / x[1]', 'x[0] % x[1]', 'x[0] / (x[1]+1)'),
  matches: rule('return @ ? x[0]+x[1] : 1;', ...reuse('matches')),
  parity: rule('return @ ? x[0]+x[1] : 0;', ...reuse('parity')),
  bracket: rule('return x[0] * (@ ? 3 : 2) + x[1];', ...reuse('bracket')),
  tie: rule('if (@) return 10;\nif (x[0] < x[1]) return -1;\nreturn x[0] - x[1];', ...reuse('tie')),

  stop: sum('if (@) break;\n  s += v;', ...reuse('stop')),
  skip: sum('if (@) continue;\n  s += v;', ...reuse('skip')),
  goal: rule('int i = 0, s = 0;\nwhile (i < n && @) {\n  s += x[i];\n  i++;\n}\nreturn i;', ...reuse('goal')),
  swing: rule('int s = 0, sign = 1;\n' + loop('s += sign * v;\n  @;') + '\nreturn s;', ...reuse('swing')),
  reset: sum('s = @ ? 0 : s + v;', ...reuse('reset')),
  rises: rule('int count = 0;\nfor (int i = 1; i < n; i++) {\n  if (@) count++;\n}\nreturn count;', ...reuse('rises')),
  records: rule('int high = -1, hits = 0;\n' + loop('if (@) continue;\n  high = v;\n  hits++;') + '\nreturn hits;', ...reuse('records')),
  'digits-loop': sum('s = @;', ...reuse('digits-loop').map(v=>v.replaceAll('n','s'))),
  streak: rule('int run = 0;\n' + loop('run = @;') + '\nreturn run;', ...reuse('streak')),
  inversions: rule('int count = 0;\nfor (int i = 0; i < n; i++) {\n  for (int j = i+1; j < n; j++) {\n    if (@) count++;\n  }\n}\nreturn count;', ...reuse('inversions')),
  'best-run': rule('int best = 0, run = 0;\n' + loop('run = @;\n  best = max(best, run);') + '\nreturn best;', ...reuse('best-run')),

  missing: fields('a >= 0 ? a : 5', 'a > 0 ? a : 5', 'b >= 0 ? b : 5', 'max(0,a)', 'a >= 0 ? a : max(0,b)'),
  truthy: fields('a > 0 ? a : max(0,b)', 'a >= 0 ? a : max(0,b)', 'b > 0 ? b : max(0,a)', 'max(a,0)', 'max(0,a)+max(0,b)'),
  'key-count': scan('@', 'v >= 0', 'v > 0', 'v < 0', 'v == 0', 'i == 0'),
  merge: entry('int first = a < 0 ? 2 : a;\nint second = b < 0 ? 3 : b;\nreturn @;', 'first + second', '2 + 3', 'max(0,a)+max(0,b)', 'first + 3', 'second + 2'),
  'delete-key': sum('if (@) s += max(0, v);', 'i != 1', 'i != 0', 'i != 2', 'i == 1', 'i >= 0'),
  presence: fields('b >= 0 ? b : a', 'b > 0 ? b : a', 'a >= 0 ? a : b', 'max(a,b)', 'b'),
  'field-max': fields('max(0,max(a,max(b,c)))', 'min(0,min(a,min(b,c)))', 'max(0,max(a,b))', 'max(1,max(a,max(b,c)))', 'max(a,max(b,c))'),
  'dedup-values': sum('if (v < 0) continue;\n  int j = 0;\n  while (j < i && x[j] != v) j++;\n  if (@) s++;', 'j == i', 'j <= i', 'j < i', 'v != 0 && j == i', 'j == 0'),
  'key-select': entry('int value = @ ? c : b;\nreturn max(0, value);', 'a >= 0', 'a > 0', 'c > 0', 'b >= 0', 'a < 0'),
  update: entry('int base = max(0,a);\nreturn base + (@);', 'b >= 0 ? b : 1', 'max(0,b)', 'b > 0 ? b : 1', 'c >= 0 ? c : 1', '1'),
  weights: sum('if (v >= 0) s += @;', '(i+1)*v', 'i+1+v', 'v', 'i+1', 'i*v'),

  cardinality: tally('if (@) s++;', 'f > 0', 'f == 1', 'f > 1', 'f >= 0', 'f > 0 && i > 0'),
  surplus: tally('if (f > 0) s += @;', 'f - 1', '1', 'f', '1 - f', 'f / 2'),
  'unique-total': tally('if (f > 0) s += @;', 'i', 'i*f', '1', 'f', 'i+1'),
  'first-repeat': rule('int seen[11] = {0};\n' + loop('if (@) return v;\n  seen[v]++;') + '\nreturn -1;', 'seen[v] > 0', 'seen[v] == 0', 'seen[v+1] > 0', 'i > 1', 'v == 0'),
  union: tally('if (@) s++;', 'f > 0 || i == 2 || i == 4', 'f > 0 && (i == 2 || i == 4)', 'f > 0 && i != 2 && i != 4', 'f > 0', 'i == 2 || i == 4'),
  overlap: tally('if (i == 1 || i == 3 || i == 5) s += @;', 'min(1,f)', 'f', '1', 'f % 2', 'max(0,f-1)'),
  outside: tally('if (@) s++;', 'f > 0 && i != 2 && i != 3', 'f == 0 && (i == 2 || i == 3)', 'f > 0 && (i == 2 || i == 3)', 'f > 0 || i == 2 || i == 3', 'f > 0'),
  frequency: tally('s = @;', 'max(s,f)', 'min(s,f)', 'max(s,i)', 'freq[x[0]]', 's + f'),
  singles: tally('if (@) s++;', 'f == 1', 'f > 1', 'f == 2', 'i == 1', 'f > 0'),
  pairs: tally('s += @;', 'f / 2', '(f+1)/2', 'f % 2', 'min(1,f/2)', 'max(0,f-1)'),
  gap: rule(histogram + 'int i = @;\nwhile (freq[i] > 0) i++;\nreturn i;', '1', '0', '2', 'x[0]', 'n'),

  'default-arg': helper('int scale(int v, int k) {\n  return v * k;\n}', 'int defaultFactor = 3;\nreturn @;', 'scale(x, defaultFactor)', 'scale(x, 1)', 'scale(3, 1)', 'scale(x, x)', 'scale(x, 0)'),
  chain: helper('int square(int n) { return n*n; }\nint add(int n) { return n+2; }', 'return @;', ...reuse('chain')),
  early: rule('if (@) return x;\nreturn x - 5;', ...reuse('early')),
  shadow: helper('int twice(int x) { return x*2; }', 'return @;', ...reuse('shadow')),
  capture: helper('int offset(int n, int x) { return @; }', 'return offset(7, x);', ...reuse('capture')),
  apply: helper('int f(int v) { return v*2 + 1; }\nint twice(int n) { return @; }', 'return twice(x);', ...reuse('apply')),
  binding: helper('int readValue(int x) { return x; }', 'x *= 3;\nreturn @;', 'readValue(x) + 1', 'readValue(x)*3 + 1', 'readValue(x) + 3', 'readValue(x)', 'x + readValue(x)'),
  arguments: helper('int debit(int start, int a, int b) {\n  return @;\n}', 'return debit(x, 2, x % 3);', 'start - a - b', 'start - a', 'a + b - start', 'start - 2', 'start + a + b'),
  counter: rule('int first = ++x;\nint second = ++x;\nreturn @;', 'first + second', 'first * 2', 'first + 1', 'second * 2', 'second - first'),
  freeze: rule('int saved = x;\nx += 3;\nreturn @;', 'saved*2 + x', 'x*2 + x', 'saved*2 + 3', 'x*2 + saved', 'saved*3'),
  dispatch: helper('int apply(int op, int n) {\n  return op == 0 ? n+1 : n/2;\n}', 'return apply(@, x);', 'x % 2', '1 - x % 2', '0', '1', 'x > 10 ? 1 : 0'),

  runner: ordered('return @;', 'a[n-2]', 'a[1]', 'a[n-1]', 'x[1]', 'a[n-3]'),
  'min-index': rule('int k = 0;\nfor (int i = 1; i < n; i++) {\n  if (@) k = i;\n}\nreturn k;', 'x[i] < x[k]', 'x[i] <= x[k]', 'x[i] > x[k]', 'x[i] < x[0]', 'x[i] == x[k]'),
  'reverse-search': rule('int k = 0;\nfor (int i = 1; i < n; i++) {\n  if (@) k = i;\n}\nreturn k;', 'x[i] >= x[k]', 'x[i] > x[k]', 'x[i] < x[k]', 'x[i] > x[0]', 'x[i] == x[k]'),
  median: ordered('return a[@];', '(n-1) / 2', 'n / 2', 'n/2 - 1', '1', 'n-1'),
  nearest: rule('int best = x[0];\n' + loop('if (@) best = v;', '1') + '\nreturn best;', 'abs(v-5) < abs(best-5)', 'v < best', 'v > best', 'abs(v-4) < abs(best-4)', 'abs(v-6) < abs(best-6)'),
  qualify: rule(loop('if (@) return i;') + '\nreturn -1;', ...reuse('qualify','py')),
  spread: ordered('return @;', 'a[n-2] - a[1]', 'a[n-1] - a[0]', 'a[n-2] - a[0]', 'a[n-1] - a[1]', 'a[1] - a[n-2]'),
  'parity-order': rule(loop('if (@) return v;') + '\nreturn x[0];', 'v % 2 == 0', 'v % 2 == 1', 'v == 0', 'i % 2 == 0', 'i % 2 == 1'),
  moved: ordered('int count = 0;\nfor (int i = 0; i < n; i++) {\n  if (@) count++;\n}\nreturn count;', 'a[i] != x[i]', 'a[i] == x[i]', 'a[i] > x[i]', 'a[i] < x[i]', 'abs(a[i]-x[i]) > 1'),
  insert: ordered('int lo = 0, hi = n;\nwhile (lo < hi) {\n  int m = (lo+hi)/2;\n  if (@) lo = m+1;\n  else hi = m;\n}\nreturn lo;', ...reuse('insert')),
  'two-pointers': ordered('int i = 0, j = n-1, count = 0;\nwhile (i < j) {\n  if (@) { count++; i++; }\n  j--;\n}\nreturn count;', ...reuse('two-pointers')),

  countdown: rule('if (x <= 0) return 0;\nreturn 1 + measure(@);', ...reuse('countdown')),
  halve: rule('if (x == 0) return 0;\nreturn @;', '1 + measure(x/2)', '1 + measure((x-1)/2)', '1 + measure(x/3)', 'x + measure(x/2)', 'measure(x/2)'),
  'skip-sum': rule('if (x < 1) return 0;\nreturn @;', ...reuse('skip-sum')),
  bits: rule('if (x == 0) return 0;\nreturn @ + measure(x >> 1);', ...reuse('bits')),
  'digits-base': rule('if (x < 3) return x;\nreturn @ + measure(x/3);', ...reuse('digits-base')),
  unwind: rule('if (x == 0) return 0;\nreturn @;', ...reuse('unwind')),
  common: helper('int gcd(int a, int b) {\n  return b == 0 ? a : @;\n}', 'return gcd(x, 12);', ...reuse('common')),
  leaves: rule('if (x <= 3) return 1;\nint h = x/2;\nreturn @;', ...reuse('leaves')),
  twos: rule('if (x % 2 == 1) return x;\nreturn @;', ...reuse('twos')),
  ways: helper('int ways(int n) {\n  if (n < 2) return 1;\n  return @;\n}', 'return ways(x % 10);', ...reuse('ways')),
  tail: helper('int go(int n, int acc) {\n  if (n == 0) return acc;\n  return go(n/10, @);\n}', 'return go(x, 0);', 'acc*10 + n%10', 'acc + n%10', 'acc*10 + n', 'n%10', 'acc*10 + n/10'),

  'even-sum': sum('if (@) s += v;', ...reuse('even-sum')),
  squares: sum('s += @;', 'v*v', 'v*2', 'v^2', 'v+2', 'v*v*v'),
  mark: scan('@', '2*v > 10', '2*v >= 10', 'v > 10', '2*v < 10', 'v*v > 10'),
  product: rule('int p = 1;\n' + loop('if (@) p *= v;') + '\nreturn p;', 'v != 0', 'v >= 0', 'v > 2', 'v % 2 != 0', 'i > 0 && v > 0'),
  rebate: sum('s += @;', ...reuse('rebate')),
  reindex: rule('int s = 0, k = 0;\n' + loop('if (v <= 2) continue;\n  k++;\n  s += @;') + '\nreturn s;', 'k*v', '(k-1)*v', 'v', 'k+v', '(k+1)*v'),
  'top-two': rule('int high = 0, second = 0;\n' + loop('if (v >= 8) continue;\n  if (v >= high) {\n    second = high;\n    high = v;\n  } else second = max(second, v);') + '\nreturn @;', 'high + second', 'high', 'second', 'high * 2', 'high - second'),
  expansion: rule('int seen[11] = {0};\n' + loop('seen[v]++;\n  seen[v+1]++;') + '\nint count = 0;\nfor (int j = 0; j < 11; j++) {\n  if (@) count++;\n}\nreturn count;', 'seen[j] > 0', 'seen[j] == 1', 'seen[j] >= 0', 'seen[j] > 1', 'seen[j] == 0'),
  'zip-total': rule('int s = 0;\n' + loop('s += @;', '1') + '\nreturn s;', 'abs(v-x[i-1])', 'x[i-1]-v', 'v+x[i-1]', 'max(v,x[i-1])', 'v-x[i-1]'),
  'running-high': rule('int high = 0, s = 0;\n' + loop('high = @;\n  s += high;') + '\nreturn s;', 'max(high,v)', 'v', 'min(high,v)', 'high + v', 'max(high, v-1)'),
  'right-fold': rule('int s = 0;\nfor (int i = n-1; i >= 0; i--) {\n  s = @;\n}\nreturn s;', 'x[i] - s', 's - x[i]', 'x[n-1-i] - s', 'x[i] + s', 's*x[i]')
};
