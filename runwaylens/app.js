import {parse, sample, model, runway} from './finance.js';
const byId = id => document.getElementById(id);
let rows = parse(sample);
let source = 'Sample company';
let sampleData = true;
let summary = '';
let activeQuestion = '';
const money = amount => new Intl.NumberFormat('en', {style:'currency',currency:byId('currency').value,maximumFractionDigits:0}).format(amount);
const duration = months => Number.isFinite(months) ? months.toFixed(1) + ' months' : 'No depletion at this rate';
const controls = ['growth','cost','once','horizon'].map(byId);

function chart(id, points) {
  const max = Math.max(1, ...points.map(point => Math.abs(point.amount)));
  byId(id).innerHTML = points.map(({label, amount}) => '<div class="row"><span>' + label + '</span><span class="track" aria-hidden="true"><b class="' + (amount < 0 ? 'negative' : '') + '" style="width:' + Math.abs(amount) / max * 100 + '%"></b></span><output>' + money(amount) + '</output></div>').join('');
}

function forecast() {
  if (controls.some(input => !input.validity.valid || !Number.isFinite(input.valueAsNumber))) return null;
  return model(rows.at(-1), ...controls.map(input => input.valueAsNumber));
}

function scenario() {
  const projection = forecast();
  byId('scenario').textContent = projection ? 'Projected closing cash: ' + money(projection.balances.at(-1)) + '\nEstimated runway: ' + duration(projection.runway) : 'Enter valid values in all four fields.';
  const points = projection?.balances.map((amount,i) => ({label:'Month ' + (i+1),amount})) ?? [];
  chart('forecast', points.length > 6 ? [...points.slice(0,5), points.at(-1)] : points);
}

function answer(question) {
  const q = question.toLowerCase();
  const latest = rows.at(-1);
  const prior = rows.at(-2);
  const difference = metric => prior ? money(latest[metric] - prior[metric]) + ' change from ' + prior.month + ' to ' + latest.month + '.' : 'Import another month to compare.';
  if (/what.if|hir(e|ing)|scenario|forecast/.test(q)) {
    const projected = forecast();
    return projected ? 'Using your current What-if planner inputs, monthly operating change is ' + money(projected.monthly) + ', closing cash at the selected horizon is ' + money(projected.balances.at(-1)) + ', and estimated runway is ' + duration(projected.runway) + '. Set added monthly costs to reflect a planned hire.' : 'Enter valid values in the What-if planner to calculate this.';
  }
  if (/runway|burn/.test(q)) return 'At ' + latest.month + ', closing cash was ' + money(latest.cash) + ' and estimated monthly operating burn was ' + money(Math.max(0, latest.expenses - latest.revenue)) + '. Estimated runway: ' + duration(runway(latest.cash, latest.expenses - latest.revenue)) + '.';
  if (/revenue|sales/.test(q)) return 'Revenue was ' + money(latest.revenue) + ' in ' + latest.month + '. ' + difference('revenue');
  if (/cost|expens/.test(q)) return 'Expenses were ' + money(latest.expenses) + ' in ' + latest.month + '. ' + difference('expenses');
  if (/cash/.test(q)) return 'Closing cash was ' + money(latest.cash) + ' in ' + latest.month + '. ' + difference('cash');
  if (/summary|report|performance/.test(q)) return summary;
  return 'Try asking about revenue, expenses, closing cash, runway or your current scenario.';
}

function render() {
  const latest = rows.at(-1);
  const prior = rows.at(-2);
  const burn = latest.expenses - latest.revenue;
  const cards = [['Closing cash',money(latest.cash)],['Revenue',money(latest.revenue)],['Expenses',money(latest.expenses)],['Operating burn estimate',money(Math.max(0,burn))],['Estimated runway',duration(runway(latest.cash,burn))]];
  byId('source').textContent = source + ' · Latest month ' + latest.month;
  byId('metrics').innerHTML = cards.map(([label,value]) => '<article class="metric"><span>' + label + '</span><strong>' + value + '</strong></article>').join('');
  chart('chart',rows.slice(-8).map(({month,cash}) => ({label:month,amount:cash})));
  const change = prior ? latest.cash - prior.cash : 0;
  const trend = prior ? 'Closing cash ' + (change > 0 ? 'rose by ' + money(change) : change < 0 ? 'fell by ' + money(-change) : 'held steady') + ' between ' + prior.month + ' and ' + latest.month + '.' : 'Import another month to see a trend.';
  byId('trend').textContent = trend;
  byId('ledger').innerHTML = rows.slice().reverse().map(({month,revenue,expenses,cash}) => '<tr><th scope="row">' + month + '</th>' + [revenue,expenses,revenue-expenses,cash].map(value => '<td>' + money(value) + '</td>').join('') + '</tr>').join('');
  summary = latest.month + ' · ' + source + '\n' + cards.map(([label,value]) => label + ': ' + value).join('\n') + '\n' + trend + '\nRunway uses closing cash divided by the latest monthly operating deficit. It assumes steady revenue and expenses and excludes financing, timing differences and non-operating cash flows.';
  scenario();
  if (activeQuestion) byId('answer').textContent = answer(activeQuestion);
}

function setQuestion(value) {
  activeQuestion = value;
  byId('question').value = value;
  byId('answer').textContent = answer(value);
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let importSequence = 0;
byId('import').addEventListener('change', async event => {
  const sequence = ++importSequence;
  const [file] = event.target.files;
  if (!file) return;
  const status = byId('fileStatus');
  try {
    if (file.size > 250000) throw new Error('Choose a CSV smaller than 250 KB.');
    const parsed = parse(await file.text());
    if (sequence !== importSequence) return;
    rows = parsed;
    source = file.name;
    sampleData = false;
    status.className = '';
    status.textContent = 'Imported ' + rows.length + ' months.';
    render();
    document.dispatchEvent(new Event('runwaylens:monthly-data'));
  } catch (error) {
    if (sequence !== importSequence) return;
    status.className = 'error';
    status.textContent = error.message;
  } finally {
    if (sequence === importSequence) event.target.value = '';
  }
});
byId('reset').onclick = () => {
  importSequence++;
  byId('import').value = '';
  rows = parse(sample);
  source = 'Sample company';
  sampleData = true;
  byId('fileStatus').textContent = '';
  render();
  document.dispatchEvent(new Event('runwaylens:monthly-data'));
};
byId('currency').onchange = render;
byId('template').onclick = () => download('runwaylens-sample.csv',sample,'text/csv');
byId('export').onclick = () => download('runwaylens-summary.txt',summary+'\n\nScenario\n'+byId('scenario').textContent+'\n','text/plain');
byId('ask').onsubmit = event => {event.preventDefault();setQuestion(byId('question').value.trim());};
byId('prompts').onclick = event => {if (event.target.matches('button')) setQuestion(event.target.textContent);};
controls.forEach(input => input.addEventListener('input', () => {
  scenario();
  if (activeQuestion) byId('answer').textContent = answer(activeQuestion);
}));
render();

export function snapshot() {
  return {rows:rows.slice(), source, sampleData, summary, projection:forecast()};
}
export {money, duration, download, answer};
