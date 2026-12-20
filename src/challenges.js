// Each step pairs a source line with what the learner should notice there.
globalThis.DeComplieMe = {
  modes: {
    predict: { title: 'Predict output', description: 'What will the code print?' },
    debug:   { title: 'Spot the bug', description: 'Find the hidden mistake.' },
    trace:   { title: 'Trace logic', description: 'Follow each value as it changes.' },
    explain: { title: 'Explain code', description: 'Describe it in your own words.' }
  },
  challenges: [
    {
      id: 'discount', title: 'The missing discount', mode: 'predict', language: 'JavaScript', difficulty: 'Easy',
      code: `function finalPrice(price, discount) {
  discount = discount || 10;
  return price - price * discount / 100;
}

console.log(finalPrice(100, 0));`,
      prompt: 'A customer has a 0% discount. What price does the checkout print?',
      choices: ['100', '90', '0', 'NaN'], answer: 1,
      hint: 'Which numbers are falsy in JavaScript? Think about what || returns when its left side is falsy.',
      solution: 'The price is 90. The fallback treats 0 as missing and silently applies a 10% discount. Use discount ?? 10 to preserve zero and default only for null or undefined.',
      steps: [[6, 'The call passes 100 for price and 0 for discount.'], [2, 'The left side of || is 0, so the right side supplies 10.'], [3, 'Subtract 100 × 10 / 100 from 100. The result is 90.']]
    },
    {
      id: 'weekend', title: 'Weekend deliveries', mode: 'debug', language: 'Python', difficulty: 'Easy',
      code: `def can_ship(day):
    if day != "Sat" or day != "Sun":
        return True
    return False

print(can_ship("Sat"))`,
      prompt: 'Deliveries should go out on weekdays only. Which change fixes the check?',
      choices: ['Change or to and', 'Change both != to ==', 'Swap True and False', 'Only test day != "Sat"'], answer: 0,
      hint: 'Evaluate each comparison separately for Saturday. How many of them need to be true for or?',
      solution: 'Use and. The day must be different from both Saturday and Sunday. With or, at least one comparison is always true, so the function ships orders every day.',
      steps: [[6, 'The input is "Sat".'], [2, 'The first comparison is False, but "Sat" != "Sun" is True.'], [3, 'False or True lets the Saturday order through. With and, this branch would be skipped.']]
    },
    {
      id: 'inventory', title: 'Inventory check', mode: 'trace', language: 'Python', difficulty: 'Easy',
      code: `stock = 4
history = []
for change in [3, -9, 2]:
    stock = max(0, stock + change)
    history.append(stock)
print(history)`,
      prompt: 'Which sequence of stock levels ends up in history?',
      choices: ['[7, -2, 0]', '[4, 7, 0, 2]', '[7, 0, 2]', '[7, 7, 9]'], answer: 2,
      hint: 'The next iteration uses the value saved by max, even if the previous change was larger than the stock.',
      solution: 'The stock never drops below zero. After the second change, the next delivery starts from 0 and brings the stock up to 2.',
      steps: [[1, 'Start with 4 units. The initial value is not logged.'], [4, 'The first change gives max(0, 4 + 3) = 7.'], [4, 'The next change gives max(0, 7 − 9) = 0.'], [5, 'Add 2 to 0 and append the result. History now holds [7, 0, 2].']]
    },
    {
      id: 'labels', title: 'Cleaning up labels', mode: 'explain', language: 'JavaScript', difficulty: 'Easy',
      code: `function tags(labels) {
  return labels
    .map(label => label.trim().toLowerCase())
    .filter(Boolean);
}

tags([" JS ", "", "js", " CSS"]);`,
      prompt: 'Explain what tags returns to a teammate. What happens to blank labels and duplicates?',
      hint: 'Try the transformation on each item before considering which values the filter keeps.',
      solution: 'It returns ["js", "js", "css"]. Each label loses surrounding whitespace and becomes lowercase. The filter removes empty strings. Repeated labels remain in their original order.',
      checklist: ['I explained the trimming and lowercase conversion.', 'I described how blanks disappear and duplicates remain.'],
      steps: [[7, 'The input contains a blank label and two versions of js.'], [3, 'After map, the new array is ["js", "", "js", "css"].'], [4, 'The filter drops the empty string. Both copies of "js" survive.']]
    },
    {
      id: 'playlist', title: 'The shared playlist', mode: 'predict', language: 'Python', difficulty: 'Easy',
      code: `queue = ["Rain", "Wind"]
preview = queue
preview.pop(0)
preview.append("Sky")
print(queue)`,
      prompt: 'A preview is edited. What does the original queue now contain?',
      choices: ["['Rain', 'Wind']", "['Wind']", "['Rain', 'Wind', 'Sky']", "['Wind', 'Sky']"], answer: 3,
      hint: 'Does assigning a list to another variable make a separate list?',
      solution: 'Both names point to one list, so edits through preview are visible through queue. Start with queue.copy() if the preview should be independent.',
      steps: [[2, 'preview and queue refer to the same list.'], [3, 'pop(0) removes "Rain", leaving ["Wind"].'], [4, 'append adds "Sky" to that list.']]
    },
    {
      id: 'cart', title: 'The last item', mode: 'debug', language: 'JavaScript', difficulty: 'Easy',
      code: `const prices = [6, 4, 8];
let total = 0;
for (let i = 0; i <= prices.length; i++) {
  total += prices[i];
}
console.log(total);`,
      prompt: 'The checkout total is NaN. Which loop condition adds every price exactly once?',
      choices: ['i < prices.length - 1', 'i <= prices.length + 1', 'i < prices.length', 'i === prices.length'], answer: 2,
      hint: 'Write down the valid indices for three prices. Does the length itself index an item?',
      solution: 'The last valid index is 2. A strict less-than check stops before index 3, keeping undefined out of the addition. The fixed total is 18.',
      steps: [[1, 'The array has length 3 and valid indices 0, 1 and 2.'], [4, 'The first three iterations build totals of 6, 10 and 18.'], [3, 'The condition 3 <= 3 allows an extra iteration.'], [4, 'prices[3] is undefined. Adding it to a number gives NaN.']]
    },
    {
      id: 'checkpoints', title: 'Skipping checkpoints', mode: 'trace', language: 'JavaScript', difficulty: 'Medium',
      code: `let score = 1;
const log = [];
for (const n of [2, 3, 4, 5]) {
  if (n % 2) continue;
  score *= n;
  log.push(score);
}
console.log(log);`,
      prompt: 'Which values reach the log after the loop skips odd checkpoints?',
      choices: ['[2, 8]', '[2, 6, 24, 120]', '[3, 15]', '[2, 4]'], answer: 0,
      hint: 'continue skips the rest of the current iteration. The score persists between iterations.',
      solution: 'Only 2 and 4 reach the multiplication. The second one multiplies the score already earned, so the log contains 2 and then 8.',
      steps: [[5, 'For 2, the score changes from 1 to 2.'], [4, '3 % 2 is 1, so continue skips the update and log.'], [6, 'For 4, the score is 2 × 4 = 8. Append it after 2.'], [4, '5 is odd, so the loop ends without another entry.']]
    },
    {
      id: 'counts', title: 'Counting visits', mode: 'explain', language: 'Python', difficulty: 'Easy',
      code: `def visits(pages):
    totals = {}
    for page in pages:
        totals[page] = totals.get(page, 0) + 1
    return totals

visits(["home", "shop", "home"])`,
      prompt: 'What question does this function answer? Explain why the first visit to a page works.',
      hint: 'What value would get return for a page missing from the dictionary?',
      solution: 'It counts visits per page. A new page starts with a count of zero and the function adds one for every visit. The result is {"home": 2, "shop": 1}.',
      checklist: ['I described a separate count for each page.', 'I explained the default of zero for an unseen page.'],
      steps: [[2, 'Start with an empty dictionary.'], [4, 'The first home and shop lookups each default to 0. Both counts become 1.'], [4, 'The second home lookup finds 1, so the count becomes 2.']]
    },
    {
      id: 'rank', title: 'Sorting the leaderboard', mode: 'predict', language: 'JavaScript', difficulty: 'Medium',
      code: `const scores = [9, 80, 12, 3];
const ranked = scores.sort();
console.log(ranked[0], scores[3]);`,
      prompt: 'Which two values appear in the console?',
      choices: ['3 80', '12 3', '12 9', '9 3'], answer: 2,
      hint: 'Check the default ordering of sort() and whether it returns a separate array.',
      solution: 'With no comparator, sort compares string representations. It also changes the original array in place. Both names refer to [12, 3, 80, 9]. For numeric order, use (a, b) => a - b.',
      steps: [[2, 'The first characters of the strings are 9, 8, 1 and 3.'], [2, 'Sorting in place produces [12, 3, 80, 9].'], [3, 'Read the first and last elements of that same array.']]
    },
    {
      id: 'notes', title: 'Notes from yesterday', mode: 'debug', language: 'Python', difficulty: 'Medium',
      code: `def take_note(text, notes=[]):
    notes.append(text)
    return notes

take_note("plan")
print(take_note("review"))`,
      prompt: 'Each call without a notes list should start fresh. Why does “plan” appear in the second result?',
      choices: ['append copies the earlier list', 'The default list is created only once', 'print merges the two calls', 'return caches the last value'], answer: 1,
      hint: 'Think about when Python evaluates a default argument, and whether append mutates it.',
      solution: 'Python creates the default list when it defines the function. Both calls mutate that same list. Use notes=None and create a new list inside the function when notes is None.',
      steps: [[1, 'A single empty list becomes the default value.'], [5, 'The first call appends "plan" to the default list.'], [6, 'The next call reuses the list and appends "review".']]
    },
    {
      id: 'buffer', title: 'A moving window', mode: 'trace', language: 'Python', difficulty: 'Medium',
      code: `window = []
totals = []
for n in [3, 1, 5, 2]:
    window.append(n)
    window = window[-2:]
    totals.append(sum(window))
print(totals)`,
      prompt: 'What is the sequence of totals in this rolling report?',
      choices: ['[4, 6, 7]', '[3, 4, 9, 11]', '[3, 1, 5, 2]', '[3, 4, 6, 7]'], answer: 3,
      hint: 'The slice keeps at most two elements. A single-element list can also be sliced.',
      solution: 'The first window has just one item. Each later entry sums the current and previous items, dropping older values from the window.',
      steps: [[5, 'The first slice retains [3].'], [6, 'The next window is [3, 1], whose sum is 4.'], [5, 'Appending 5 then slicing keeps [1, 5], giving 6.'], [6, 'The final window [5, 2] contributes 7.']]
    },
    {
      id: 'cache', title: 'Remembering a result', mode: 'explain', language: 'JavaScript', difficulty: 'Medium',
      code: `function once(fn) {
  let done = false;
  let value;
  return () => {
    if (!done) {
      value = fn();
      done = true;
    }
    return value;
  };
}`,
      prompt: 'A teammate calls the same returned function three times. Explain when fn runs and how the result survives between calls. Assume fn succeeds.',
      hint: 'Which variables are created by once, and which lines run each time the returned function is called?',
      solution: 'The wrapper calls fn only on the first call. Its closure retains done and value, so later calls to that wrapper return the stored result. A new call to once creates independent state.',
      checklist: ['I distinguished creating the wrapper from calling it.', 'I explained why later calls reuse the first result.'],
      steps: [[2, 'Calling once initializes a flag and a place for the result.'], [6, 'The first call to the returned function runs fn.'], [7, 'The closure keeps the flag set to true.'], [9, 'Every call returns the saved value.']]
    },
    {
      id: 'late-binding', title: 'Deferred calculations', mode: 'predict', language: 'Python', difficulty: 'Hard',
      code: `def build():
    jobs = []
    for n in range(3):
        jobs.append(lambda: n * 2)
    return jobs

print([job() for job in build()])`,
      prompt: 'What list is printed after all three jobs have been created?',
      choices: ['[4, 4, 4]', '[0, 2, 4]', '[6, 6, 6]', '[0, 0, 0]'], answer: 0,
      hint: 'The multiplication happens when the function runs. Which binding for n does each function see?',
      solution: 'The lambdas share the same binding for n and look it up after the loop ends at 2. Each job returns 4. A default argument such as lambda n=n: n * 2 captures each iteration’s value.',
      steps: [[3, 'The loop assigns 0, then 1, then 2 to n.'], [4, 'Each job closes over n without computing a number yet.'], [7, 'All three lookups read the final 2 and multiply it by 2.']]
    },
    {
      id: 'snapshot', title: 'An unreliable snapshot', mode: 'debug', language: 'JavaScript', difficulty: 'Hard',
      code: `const state = { theme: { dark: true } };
const copy = { ...state };
copy.theme.dark = false;
console.log(state.theme.dark);`,
      prompt: 'Which replacement for line 2 preserves the original theme when line 3 runs?',
      choices: ['const copy = state;', 'const copy = { ...state, theme: state.theme };', 'const copy = Object.assign({}, state);', 'const copy = { ...state, theme: { ...state.theme } };'], answer: 3,
      hint: 'A separate outer object can still share objects nested inside it.',
      solution: 'Clone the theme object too. The original spread copies the reference to theme, so editing the nested property changes what both objects see.',
      steps: [[1, 'One object holds a reference to a second object, theme.'], [2, 'Spreading state copies the outer properties, including the same theme reference.'], [3, 'The mutation reaches the shared theme unless it has also been copied.']]
    },
    {
      id: 'pipeline', title: 'The event pipeline', mode: 'trace', language: 'JavaScript', difficulty: 'Hard',
      code: `const log = [];
Promise.resolve()
  .then(() => log.push("A"))
  .then(() => log.push("B"));
queueMicrotask(() => log.push("C"));
log.push("D");
setTimeout(() => console.log(log.join("")), 0);`,
      prompt: 'In a browser, which event order does the timer print?',
      choices: ['ABCD', 'DACB', 'DABC', 'DCAB'], answer: 1,
      hint: 'The second then waits for the first handler. Work already in the microtask queue stays ahead of newly queued work.',
      solution: 'D runs synchronously. A and C are already queued in that order. Finishing A queues B behind C. The timer sees DACB after those microtasks finish.',
      steps: [[3, 'The resolved promise queues A. B is waiting on A.'], [5, 'C joins the queue after A.'], [6, 'D is written before the current script ends.'], [4, 'A runs and queues B after C. The queue drains in that order.'], [7, 'The timer prints DACB.']]
    },
    {
      id: 'dedupe', title: 'One row per customer', mode: 'explain', language: 'Python', difficulty: 'Hard',
      code: `def unique(rows):
    seen = set()
    for row in rows:
        key = row["id"]
        if key in seen:
            continue
        seen.add(key)
        yield row`,
      prompt: 'Explain which rows the caller will see, in what order, and when the work happens.',
      hint: 'Think about what continue skips and when a generator advances past yield.',
      solution: 'The generator yields the first row for each distinct ID in input order. It remembers IDs in a set and skips later duplicates. It reads rows on demand as the caller iterates, pausing after each yield.',
      checklist: ['I explained which duplicate survives and the order of the results.', 'I described how yield produces results on demand.'],
      steps: [[2, 'A new iteration starts with an empty set.'], [5, 'An ID already seen sends execution straight to the next row.'], [7, 'A new ID goes into the set before the row is returned.'], [8, 'The generator pauses until the caller asks for the next row.']]
    }
  ]
};
