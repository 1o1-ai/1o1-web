export const header = 'month,revenue,expenses,closing_cash';
export const sample = header + '\n2026-06,63000,85000,303000\n2026-07,68000,92000,279000\n2026-08,74000,94000,259000\n2026-09,79000,100000,238000\n2026-10,87000,109000,216000\n2026-11,94000,118000,192000\n';

export function parse(source) {
  const [rawHeader, ...lines] = source.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const fields = rawHeader.split(',').map(field => field.trim());
  const required = header.split(',');
  if (fields.length !== 4 || required.some(field => !fields.includes(field)) || !lines.length) {
    throw new Error('Use the four columns in the sample CSV and include at least one month.');
  }
  if (lines.length > 600) throw new Error('Import up to 600 months.');
  const months = new Set();
  return lines.map((line, index) => {
    const values = line.split(',').map(value => value.trim());
    const [month, ...amounts] = required.map(field => values[fields.indexOf(field)]);
    const row = index + 2;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || months.has(month)) {
      throw new Error('Row ' + row + ' needs a unique month in YYYY-MM format.');
    }
    if (values.length !== 4 || amounts.some(value => !/^-?\d+(\.\d{1,2})?$/.test(value) || Math.abs(Number(value)) > 1e12)) {
      throw new Error('Row ' + row + ' needs plain numeric amounts with up to two decimal places.');
    }
    const [revenue, expenses, cash] = amounts.map(Number);
    if (revenue < 0 || expenses < 0) throw new Error('Row ' + row + ' needs nonnegative revenue and expenses.');
    months.add(month);
    return {month, revenue, expenses, cash};
  }).sort((a, b) => a.month.localeCompare(b.month));
}

export function runway(cash, burn) {
  return cash <= 0 ? 0 : burn > 0 ? cash / burn : Infinity;
}

export function model(latest, growth, cost, once, horizon) {
  const revenue = latest.revenue * (1 + growth / 100);
  const expenses = latest.expenses + cost;
  const monthly = revenue - expenses;
  const opening = latest.cash - once;
  const balances = Array.from({length:horizon}, (_, index) => opening + monthly * (index + 1));
  return {revenue, expenses, monthly, opening, balances, runway:runway(opening, -monthly)};
}
