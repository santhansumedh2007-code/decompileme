// Short follow-up operations for prediction and tracing. Each reference
// calculation is checked against the final runnable snippet in verify:catalog.
const total = a => a.reduce((s, n) => s + n, 0);
const sorted = a => [...a].sort((x,y) => x-y);
const summary = (title, rule, js, py, result) => ({ title, rule, js, py, result });
export const summaries = [
  summary('Grand total', 'add all the results', 'values.reduce((a,b) => a+b, 0)', 'sum(values)', total),
  summary('High point', 'take the largest result', 'Math.max(...values)', 'max(values)', a => Math.max(...a)),
  summary('Low point', 'take the smallest result', 'Math.min(...values)', 'min(values)', a => Math.min(...a)),
  summary('Net change', 'subtract the first result from the last', 'values.at(-1) - values[0]', 'values[-1] - values[0]', a => a.at(-1) - a[0]),
  summary('Range', 'subtract the minimum from the maximum', 'Math.max(...values) - Math.min(...values)', 'max(values) - min(values)', a => Math.max(...a) - Math.min(...a)),
  summary('Bookends', 'add the first and last results', 'values[0] + values.at(-1)', 'values[0] + values[-1]', a => a[0]+a.at(-1)),
  summary('After the first', 'add everything except the first result', 'values.slice(1).reduce((a,b) => a+b, 0)', 'sum(values[1:])', a => total(a.slice(1))),
  summary('Early finish', 'sum everything before the last result', 'values.slice(0,-1).reduce((a,b) => a+b, 0)', 'sum(values[:-1])', a => total(a.slice(0,-1))),
  summary('Rounded down', 'round the arithmetic mean down to a whole number', 'Math.floor(values.reduce((a,b) => a+b) / values.length)', 'sum(values) // len(values)', a => Math.floor(total(a)/a.length)),
  summary('Above the baseline', 'count results strictly above the first one', 'values.filter(v => v > values[0]).length', 'sum(v > values[0] for v in values)', a => a.filter(n => n>a[0]).length),
  summary('Distinct results', 'count distinct results', 'new Set(values).size', 'len(set(values))', a => new Set(a).size),
  summary('Position of the peak', 'find the zero-based index of the first maximum', 'values.indexOf(Math.max(...values))', 'values.index(max(values))', a => a.indexOf(Math.max(...a))),
  summary('Second in line', 'take the second smallest result, counting ties', 'values.slice().sort((a,b) => a-b)[1]', 'sorted(values)[1]', a => sorted(a)[1]),
  summary('Even results', 'count even results, including zero', 'values.filter(v => v % 2 === 0).length', 'sum(v % 2 == 0 for v in values)', a => a.filter(n => n%2===0).length),
  summary('Distance apart', 'find the absolute difference between the first and last results', 'Math.abs(values[0] - values.at(-1))', 'abs(values[0] - values[-1])', a => Math.abs(a[0]-a.at(-1))),
  summary('Skipping a position', 'add the results at indices zero and two', 'values[0] + values[2]', 'values[0] + values[2]', a => a[0]+a[2]),
  summary('Rising values', 'count strict increases between adjacent results', 'values.filter((v,i) => i && v > values[i-1]).length', 'sum(a < b for a,b in zip(values, values[1:]))', a => a.slice(1).filter((v,i) => v > a[i]).length),
  summary('Top pair', 'add the two largest results, counting ties', 'values.sort((a,b) => b-a)[0] + values[1]', 'sum(sorted(values)[-2:])', a => total(sorted(a).slice(-2)))
];

const fold = (title, start, rule, js, py, advance) => ({ title, start, rule, js, py, advance });
export const folds = [
  fold('Running total', 0, 'add the next value', 'state + value', 'state + value', (s,v) => s+v),
  fold('Remaining budget', 20, 'subtract the next value', 'state - value', 'state - value', (s,v) => s-v),
  fold('Running peak', 0, 'keep the larger of the running value and the new reading', 'Math.max(state, value)', 'max(state, value)', Math.max),
  fold('An offset', 3, 'add one more than the new reading', 'state + value + 1', 'state + value + 1', (s,v) => s+v+1),
  fold('Changing signs', 0, 'subtract the previous state from the new reading', 'value - state', 'value - state', (s,v) => v-s),
  fold('Double carry', 1, 'double the previous state before adding the new value', '2*state + value', '2*state + value', (s,v) => 2*s+v),
  fold('Absolute gaps', 4, 'keep the distance between the old state and the new reading', 'Math.abs(state - value)', 'abs(state - value)', (s,v) => Math.abs(s-v)),
  fold('Moving average', 0, 'average the last state and current reading, rounding down', 'Math.floor((state + value) / 2)', '(state + value) // 2', (s,v) => Math.floor((s+v)/2)),
  fold('Cost per turn', 5, 'add the reading, subtract two and clamp to zero', 'Math.max(0, state + value - 2)', 'max(0, state + value - 2)', (s,v) => Math.max(0,s+v-2)),
  fold('A ceiling', 2, 'add the reading and limit the result to twelve', 'Math.min(12, state + value)', 'min(12, state + value)', (s,v) => Math.min(12,s+v)),
  fold('Odd readings', 0, 'increase the counter only for odd values', 'state + (value % 2 ? 1 : 0)', 'state + value % 2', (s,v) => s+Math.abs(v%2)),
  fold('Rolling digit', 7, 'retain only the units digit of the sum of the old state and the absolute reading', '(state + Math.abs(value)) % 10', '(state + abs(value)) % 10', (s,v) => (s+Math.abs(v))%10)
];
