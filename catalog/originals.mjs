// Handwritten ports of the first sixteen challenges. Keep the original versions
// untouched. Some language-specific traps need a different example or answer.
import '../src/challenges.js';
import { program } from './compiled.mjs';

function translate(original, lang) {
  const py = lang === 'py', js = lang === 'js' || lang === 'ts', ts = lang === 'ts';
  const java = lang === 'java', cpp = lang === 'cpp';
  const typed = ts ? ': number[]' : '';
  const ints = (name, values) => java ? `int[] ${name} = {${values}};` : `int ${name}[] = {${values}};`;
  const output = (expr, kind = 'd') => java ? `System.out.println(${expr});` :
    cpp ? `cout << ${expr} << "\\n";` : `printf("%${kind}\\n", ${expr});`;
  const show = (...args) => java ? `System.out.println("[" + ${args.join(' + ", " + ')} + "]");` :
    cpp ? `cout << "[" << ${args.join(' << ", " << ')} << "]\\n";` :
    `printf("[${args.map(()=>'%d').join(', ')}]\\n", ${args.join(', ')});`;
  let code, expected, trace, details = {};
  switch (original.id) {
    case 'discount':
      code = py ? `def final_price(price, discount):
    discount = discount or 10
    return price - price * discount // 100

print(final_price(100, 0))` :
        ts ? original.code.replace('price, discount)', 'price: number, discount: number): number') :
        program(lang, 'int finalPrice(int price, int discount) {\n  if (discount == 0) discount = 10;\n  return price - price * discount / 100;\n}', output('finalPrice(100, 0)'));
      expected = '90';
      details = {
        hint: 'What happens to the zero before the calculation?',
        solution: 'The default replaces a legitimate 0% discount with 10%. The calculation subtracts 10 from 100 and prints 90.'
      };
      trace = [['100, 0','The call supplies zero as the discount.'], ['10' + (py ? '' : ';'),'The fallback replaces zero with ten.'],['return price','Subtract 10% of 100 from 100.']];
      break;
    case 'weekend':
      code = js ? `function canShip(day${ts ? ': number' : ''}) {
  const sat${ts?': number':''} = 6, sun${ts?': number':''} = 7;
  return day !== sat || day !== sun;
}
console.log(canShip(6));` :
        program(lang, 'int canShip(int day) {\n  int sat = 6, sun = 7;\n  if (day != sat || day != sun) return 1;\n  return 0;\n}', output('canShip(6)'));
      expected = js ? 'true' : '1';
      details = {
        choices: ['Replace || with &&', 'Swap sat and sun', 'Check only for Saturday', 'Replace both inequalities with equality checks'],
        hint: 'For day 6, evaluate each side of || separately.',
        solution: 'Use &&. A weekday has to differ from both 6 and 7. One of the inequalities is always true, so || permits both weekend days.',
        topic: 'Which tests would exercise both sides of the weekend check?'
      };
      trace = [['canShip(6)','Six represents Saturday.'], ['day !=','Six differs from seven, so the second condition passes.'],['||','Requiring both conditions rejects Saturday and Sunday.']];
      break;
    case 'inventory':
      code = js ? `let stock = 4;
const history${typed} = [];
for (const change of [3, -9, 2]) {
  stock = Math.max(0, stock + change);
  history.push(stock);
}
console.log(history);` :
        program(lang, '', `int stock = 4;
${ints('changes', '3, -9, 2')}
${ints('history', '0, 0, 0')}
for (int i = 0; i < 3; i++) {
  stock = max(0, stock + changes[i]);
  history[i] = stock;
}
${show('history[0]', 'history[1]', 'history[2]')}`);
      expected = '[7, 0, 2]';
      trace = [['stock = 4','Stock starts at four.'], ['max(', 'After adding three the stored value is seven.'], ['max(', 'The next update clamps −2 to zero.'], [js?'history.push':'history[i]', 'The last addition starts at zero and records two.']];
      break;
    case 'labels':
      code = py ? `def tags(labels):
    clean = [s.strip().lower() for s in labels]
    return [s for s in clean if s]

print(tags([" JS ", "", "js", " CSS"]))` :
        ts ? original.code.replace('tags(labels)', 'tags(labels: string[]): string[]').replace('tags([', 'console.log(tags([').replace(']);', ']));') :
        java ? program(lang, '', `String[] labels = {" JS ", "", "js", " CSS"};
String result = "";
for (String raw : labels) {
  String tag = raw.trim().toLowerCase();
  if (!tag.isEmpty()) result += tag + " ";
}
System.out.println(result.trim());`) :
        program(lang,'', `const char *labels[] = {" JS ", "", "js", " CSS"};
for (int i = 0; i < 4; i++) {
  const char *p = labels[i];
  while (*p == ' ') p++;
  if (*p == '\\0') continue;
  while (*p && *p != ' ') {
    int ch = *p++;
    if (ch >= 'A' && ch <= 'Z') ch += 'a'-'A';
    ${cpp?'cout << (char)ch;':'putchar(ch);'}
  }
  ${cpp?'cout << " ";':"putchar(' ');"}
}
${cpp?'cout << "\\n";':"putchar('\\n');"}`);
      expected = py ? "['js', 'js', 'css']" : ts ? '[js, js, css]' : 'js js css';
      details = {
        prompt: 'Explain the cleanup of these labels. What happens to the blank and the duplicate?',
        solution: 'The cleaned labels are js, js and css in order. The blank drops out, and both copies of js survive. ' +
          (py || java || ts ? 'The code trims surrounding whitespace and converts letters to lowercase.' : 'Each single-word label is read from its first non-space character up to the next space or the end. Uppercase ASCII letters become lowercase.'),
        hint: 'Follow the first and third labels separately.'
      };
      trace = py ? [['strip()', 'Clean each string.'],['if s','Only the empty string is removed.']] :
        ts ? [['.map','Trim and lowercase.'],['.filter','Both copies of js pass the filter.']] :
        java ? [['trim().','Each string is trimmed and lowercased.'],['isEmpty','A blank contributes nothing.']] :
        [['while (*p ==','Skip leading spaces.'],['continue','Skip a label with no characters left.'],["ch >=", 'Convert uppercase letters before printing.']];
      break;
    case 'playlist':
      code = js ? `const queue${ts?': string[]':''} = ["Rain", "Wind"];
const preview = queue;
preview.shift();
preview.push("Sky");
console.log(queue);` :
        program(lang,'', java ? `String[] queue = {"Rain", "Wind"};
String[] preview = queue;
preview[0] = preview[1];
preview[1] = "Sky";
System.out.println(queue[0] + " " + queue[1]);` :
          `const char *queue[] = {"Rain", "Wind"};
const char **preview = queue;
preview[0] = preview[1];
preview[1] = "Sky";
${cpp?'cout << queue[0] << " " << queue[1] << "\\n";':'printf("%s %s\\n", queue[0], queue[1]);'}`);
      expected = js ? '[Wind, Sky]' : 'Wind Sky';
      details = {
        hint: 'Does preview hold an independent copy of the two entries?',
        solution: 'The preview shares the original storage. The first entry becomes Wind and the second becomes Sky, so the queue also shows Wind followed by Sky.',
        topic: 'How would you let someone edit the preview without changing the queue?'
      };
      trace = [['preview = queue','Both names access the original entries.'], [js?'shift()':'preview[0]', 'Wind moves to the front.'],['"Sky"', 'Sky occupies the second slot.']];
      break;
    case 'cart':
      code = py ? `prices = [6, 4, 8]
total = 0
for i in range(len(prices) - 1):
    total += prices[i]
print(total)` :
        ts ? original.code.replace('const prices =','const prices: number[] =') :
        program(lang, '', `${ints('prices','6, 4, 8')}
int total = 0;
for (int i = 0; i < 3 - 1; i++) {
  total += prices[i];
}
${output('total')}`);
      if (ts) {
        expected = 'NaN';
        trace = original.steps;
        break;
      }
      expected = '10';
      details = {
        prompt: 'The total misses the final price. Which replacement includes every price exactly once?',
        choices: py ? ['range(1, len(prices))','range(len(prices) + 1)','range(len(prices))','range(2)'] :
          ['i < 1','i <= 1','i < 3','i == 0'],
        solution: 'The current loop stops before index two. Visit indices 0, 1 and 2 to get 6 + 4 + 8 = 18.',
        hint: 'The stop value is excluded. Which last index do we need?'
      };
      trace = [['for ', 'The upper bound is two.'], ['total +=','The loop sees only the first two prices.'],['for ','Use an exclusive bound of three to include the eight.']];
      break;
    case 'checkpoints':
      code = py ? `score = 1
log = []
for n in [2, 3, 4, 5]:
    if n % 2:
        continue
    score *= n
    log.append(score)
print(log)` :
        ts ? original.code.replace('const log =', 'const log: number[] =') :
        program(lang, '', `int score = 1, k = 0;
${ints('log','0, 0')}
for (int n = 2; n <= 5; n++) {
  if (n % 2 == 1) continue;
  score *= n;
  log[k++] = score;
}
${show('log[0]','log[1]')}`);
      expected = '[2, 8]';
      trace = [['score *=','Two doubles the initial score.'], ['continue','Three and five skip multiplication and logging.'],['score *=','Four multiplies the existing two, producing eight.']];
      break;
    case 'counts':
      code = js ? `function visits(pages${ts?': string[]':''}) {
  const totals${ts?': Record<string, number>':''} = {};
  for (const page of pages) {
    totals[page] = (totals[page] ?? 0) + 1;
  }
  return totals;
}
console.log(JSON.stringify(visits(["home", "shop", "home"])));` :
        program(lang, '', `// Home is 0 and shop is 1.
${ints('pages','0, 1, 0')}
${ints('totals','0, 0')}
for (int i = 0; i < 3; i++) {
  totals[pages[i]]++;
}
${show('totals[0]','totals[1]')}`);
      expected = js ? '{"home":2,"shop":1}' : '[2, 1]';
      details = { prompt:'How are visits counted? Explain what happens the first time each page appears.',
        hint:'Look at the starting value for a page with no visits.',
        solution:'Each page has its own count starting at zero. The order home, shop, home leaves two visits for home and one for shop.' };
      trace = [[js?'??':'totals','Each new page has a count of zero.'], [js?'totals[page]':'totals[pages[i]]','Increment only the current page. Home changes twice.']];
      break;

    case 'rank':
      code = py ? `scores = [9, 80, 12, 3]
ranked = scores
ranked.sort(key=str)
print(ranked[0], scores[3])` :
        ts ? original.code.replace('scores =', 'scores: number[] =').replace('ranked[0], scores[3]', 'ranked[0] + " " + scores[3]') :
        java ? program(lang,'',`String[] scores = {"9", "80", "12", "3"};
String[] ranked = scores;
Arrays.sort(ranked);
System.out.println(ranked[0] + " " + scores[3]);`) :
        program(lang,'', `const char *scores[] = {"9", "80", "12", "3"};
const char **ranked = scores;
for (int i = 0; i < 4; i++) {
  for (int j = i+1; j < 4; j++) {
    if (ranked[j][0] < ranked[i][0]) {
      const char *t = ranked[i];
      ranked[i] = ranked[j];
      ranked[j] = t;
    }
  }
}
${cpp?'cout << ranked[0] << " " << scores[3] << "\\n";':'printf("%s %s\\n", ranked[0], scores[3]);'}`);
      expected = '12 9';
      details = {
        hint:'Compare the first character of each score. Which names share the sorted data?',
        solution:'The first characters are all distinct, so ordering by text gives 12, 3, 80, 9. Both names see the same reordered entries and the output is 12 9.'
      };
      trace = [['ranked = scores','Both names share the scores.'],[py?'.sort':js?'.sort':java?'Arrays.sort':'if (ranked','The text beginning with 1 comes first and 9 comes last.']];
      break;
    case 'notes':
      code = js ? `const shared${ts?': string[]':''} = [];
function takeNote(text${ts?': string':''}, notes = shared) {
  notes.push(text);
  return notes;
}
takeNote("plan");
console.log(takeNote("review"));` :
        java ? `class Main {
  static String notes = "";
  static void takeNote(String text) {
    notes += text + " ";
  }
  public static void main(String[] args) {
    takeNote("plan");
    takeNote("review");
    System.out.println(notes.trim());
  }
}` : program(lang, `void takeNote(const char *text) {
  static const char *notes[2];
  static int count = 0;
  notes[count++] = text;
  if (count == 2) {
    ${cpp?'cout << notes[0] << " " << notes[1] << "\\n";':'printf("%s %s\\n", notes[0], notes[1]);'}
  }
}`, 'takeNote("plan");\ntakeNote("review");');
      expected = js ? '[plan, review]' : 'plan review';
      details = { prompt:'Why does the second call still have access to “plan”?',
        choices:['Each call creates a fresh collection', 'Both calls update the same stored notes', 'The second argument contains both strings', 'The print operation caches earlier calls'],
        hint: 'Find the storage that lives beyond a single call.',
        solution:'Both calls update the same storage. To isolate the calls, start with fresh local storage inside the function.',
        topic:'How could callers choose explicitly between a new set of notes and a shared one?' };
      trace = [[js?'const shared':'static ', 'This storage survives between calls.'],['"plan"','The first call saves plan.'],['"review"','The second adds review without clearing plan.']];
      break;
    case 'buffer':
      code = js ? `let recent${typed} = [];
const totals${typed} = [];
for (const n of [3, 1, 5, 2]) {
  recent.push(n);
  recent = recent.slice(-2);
  totals.push(recent.reduce((a,b) => a+b));
}
console.log(totals);` :
        program(lang,'', `${ints('values','3, 1, 5, 2')}
${ints('totals','0, 0, 0, 0')}
int previous = 0;
for (int i = 0; i < 4; i++) {
  totals[i] = previous + values[i];
  previous = values[i];
}
${show('totals[0]','totals[1]','totals[2]','totals[3]')}`);
      expected = '[3, 4, 6, 7]';
      details = { hint: 'For each reading, include only that reading and its immediate predecessor if there is one.' };
      trace = [[js?'slice': 'previous = 0','The first total contains only three.'], [js?'totals.push':'totals[i]', 'The next pairs give 3+1, 1+5 and 5+2.']];
      break;
    case 'cache':
      code = py ? `def once(fn):
    done, value = False, None
    def get():
        nonlocal done, value
        if not done:
            value = fn()
            done = True
        return value
    return get

read = once(lambda: 7)
print(read(), read(), read())` :
        ts ? original.code.replace('once(fn)', 'once(fn: () => number)').replace('let value;', 'let value = 0;') +
          '\nconst read = once(() => 7);\nconsole.log([read(), read(), read()]);' :
        java ? `class Main {
  static int value;
  static boolean done = false;
  static int get(int input) {
    if (!done) {
      value = input * 2;
      done = true;
    }
    return value;
  }
  public static void main(String[] args) {
    System.out.println(get(3)+" "+get(5)+" "+get(7));
  }
}` : program(lang, `int get(int input) {
  static int done = 0, value = 0;
  if (!done) {
    value = input * 2;
    done = 1;
  }
  return value;
}`, 'int a = get(3);\nint b = get(5);\nint c = get(7);\n' + (cpp?'cout << a << " " << b << " " << c << "\\n";':'printf("%d %d %d\\n", a, b, c);'));
      expected = py ? '7 7 7' : ts ? '[7, 7, 7]' : '6 6 6';
      if (!py && !ts) details = {
        prompt:'How many times is the multiplication performed? Explain what later calls return and why.',
        hint:'Check how long done and value live.',
        solution:'The first call stores six and sets the flag. Both values persist across calls. Later calls skip the multiplication, so all three results are six.',
        checklist:['I explained why only the first input is doubled.', 'I explained how the saved value is reused.'],
        topic:'What would need to change to cache a separate result for each distinct input?'
      };
      trace = [['done', 'The flag starts clear.'],['value = ' + (py||ts?'fn()':'input'), 'Only the first call computes a value.'],['return value','Every call returns the cached result.']];
      break;
    case 'late-binding':
      code = js ? `const jobs${ts?': (() => number)[]':''} = [];
for (var n = 0; n < 3; n++) {
  jobs.push(() => n * 2);
}
console.log(jobs.map(job => job()));` :
        java ? program(lang,'',`int[] cell = {0};
java.util.List<java.util.function.IntSupplier> jobs =
    new java.util.ArrayList<>();
for (int n = 0; n < 3; n++) {
  cell[0] = n;
  jobs.add(() -> cell[0] * 2);
}
${show('jobs.get(0).getAsInt()', 'jobs.get(1).getAsInt()', 'jobs.get(2).getAsInt()')}`) :
        program(lang,'', `int cell = 0;
int *jobs[3];
for (int n = 0; n < 3; n++) {
  cell = n;
  jobs[n] = &cell;
}
${show('*jobs[0]*2','*jobs[1]*2','*jobs[2]*2')}`);
      expected = js ? '[6, 6, 6]' : '[4, 4, 4]';
      details = {
        answer: js ? 2 : 0,
        hint: 'Count how many separate storage locations are read after the loop.',
        solution: js ? 'All three functions read the same var binding. The final increment leaves n at three, so all three jobs return six. A let loop variable would create a separate binding per iteration.' :
          'All three jobs refer to the same cell. The last assignment stores two, so reading and doubling it three times produces three fours.',
        topic:'What would each job need to store to give three different answers?'
      };
      trace = [[js?'var n':java?'int[] cell':'int cell', 'There is just one shared variable.'], [js?'jobs.push':java?'jobs.add':'&cell', 'The job waits to read its value.'], [js?'jobs.map':java?'getAsInt()':'*jobs[0]', js?'The shared variable is now three.':'The last stored value is two.']];
      break;
    case 'snapshot':
      code = py ? `state = {"theme": {"dark": True}}
copy = state.copy()
copy["theme"]["dark"] = False
print(state["theme"]["dark"])` :
        ts ? original.code.replace('const state =','const state: {theme: {dark: boolean}} =') :
        program(lang,'',java ? `int[] theme = {1};
int[] copy = theme;
copy[0] = 0;
System.out.println(theme[0]);` :
          `int theme[] = {1};
int *copy = theme;
copy[0] = 0;
${output('theme[0]')}`);
      expected = py ? 'False' : ts ? 'false' : '0';
      if (!ts) details = {
        prompt:'Which change makes the copy independent so that the original theme stays unchanged?',
        choices:py ? ['copy = state','copy = dict(state)','copy = {**state}','copy = {"theme": state["theme"].copy()}'] :
          java ? ['int[] copy = theme;', 'int[] copy = (theme);', 'int[] copy = theme.clone(); copy = theme;', 'int[] copy = theme.clone();'] :
          ['int *copy = &theme[0];','int *copy = theme;','int *copy = theme + 0;', 'int copy[] = {theme[0]};'],
        hint:'Which choice creates separate storage for the value being edited?',
        solution:'The original and the copy share the theme data. An independent copy of that data keeps an edit to the copy from reaching the original.',
        topic:'Which pieces of the theme would have to be copied if it held a collection of settings?'
      };
      trace = [[py?'copy = state':ts?'const copy':'copy = theme', 'The copy shares the theme data.'], [py?'= False':ts?'= false':'copy[0]', 'The edit reaches the original through that shared reference.']];
      break;
    case 'pipeline':
      code = py ? `queue = ["A", "C"]
log = ["D"]
while queue:
    task = queue.pop(0)
    log.append(task)
    if task == "A":
        queue.append("B")
print("".join(log))` :
        ts ? `const queue: string[] = ["A", "C"];
const log: string[] = ["D"];
while (queue.length) {
  const task = queue.shift()!;
  log.push(task);
  if (task === "A") queue.push("B");
}
console.log(log.join(""));` :
        program(lang,'', `${java?"char[] queue = {'A','C',' '};":"char queue[3] = {'A','C'};"}
int head = 0, tail = 2;
${java?'String log = "D";':'char log[5] = "D";'}
while (head < tail) {
  char task = queue[head++];
  ${java?'log += task;':'log[head] = task;'}
  if (task == 'A') queue[tail++] = 'B';
}
${output('log','s')}`);
      expected = 'DACB';
      details = { prompt:'A task can enqueue another task while the queue drains. Which order is printed?',
        hint:'D is logged before the loop. Where does the new task go relative to C?',
        solution:'D is already in the log. Processing A adds B behind C. The remaining tasks run in order, giving DACB.',
        topic:'What would happen if A added B to the front of the queue?' };
      trace = [['"D"','The log begins with D.'],['while','The queue initially holds A followed by C.'],[py?'append("B")':ts?'push("B")':'tail++]', 'B joins after C.']];
      break;
    case 'dedupe':
      code = js ? `function* unique(rows${ts?': number[]':''}) {
  const seen = new Set${ts?'<number>':''}();
  for (const id of rows) {
    if (seen.has(id)) continue;
    seen.add(id);
    yield id;
  }
}
console.log([...unique([2, 1, 2, 3, 1])]);` :
        program(lang, '', `${ints('ids','2, 1, 2, 3, 1')}
${ints('seen','0, 0, 0, 0')}
${ints('kept','0, 0, 0, 0, 0')}
int k = 0;
for (int i = 0; i < 5; i++) {
  int id = ids[i];
  if (seen[id] == 1) continue;
  seen[id] = 1;
  kept[k++] = id;
}
${show('kept[0]','kept[1]','kept[2]')}`);
      expected = '[2, 1, 3]';
      details = {
        prompt: 'Which customer IDs survive, and in what order? Explain how the code handles duplicates.',
        hint:'Check the state of seen when an ID appears again.',
        solution:'The first occurrence of each ID survives in input order. The code remembers 2, then 1, skips the repeated 2, keeps 3 and skips the last 1.' + (js?' The generator pauses at each yield.':''),
        checklist:['I explained how repeated IDs are detected.', 'I identified the retained order as 2, 1, 3.'],
        topic:'What would you change if customer IDs were very large?'
      };
      trace = [['seen', 'The record of previous IDs starts empty.'], ['continue','Skip an ID that was already recorded.'], [js?'yield':'kept[k','Keep only first occurrences.']];
      break;
  }
  const lines = code.split('\n');
  const steps = trace.map(([needle, text]) => [
    typeof needle === 'number' ? needle : lines.findIndex(s => s.includes(needle)) + 1, text
  ]);
  if (steps.some(([n]) => !n)) throw new Error(original.id + ' ' + lang + ' invalid step');
  return { code, steps, ...details, expected };
}

export function adaptOriginals(addVersions, checks, languages) {
  for (const original of globalThis.DeComplieMe.challenges) {
    const versions = {};
    for (const [lang, language] of Object.entries(languages)) {
      if (language === original.language) continue;
      const { expected, ...variant } = translate(original, lang);
      versions[language] = variant;
      checks.push({ id: original.id + '-' + lang, lang, code: variant.code, expected, matches: true });
    }
    addVersions(original, versions);
  }
}
