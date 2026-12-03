export const ledgerHeader = 'id,date,due_date,direction,status,counterparty,category,amount';
export const ledgerSample = ledgerHeader + '\n' + [
  'INV-104,2026-11-08,2026-11-24,in,open,Northstar Studio,Services,22000',
  'INV-109,2026-11-21,2026-12-15,in,open,Juniper Labs,Subscriptions,18500',
  'BILL-42,2026-11-25,2026-12-08,out,open,Canvas Cloud,Infrastructure,9700',
  'PAY-88,2026-11-10,,in,paid,Redwood Works,Subscriptions,34000',
  'PAY-91,2026-11-15,,in,paid,Northstar Studio,Services,60000',
  'PAY-93,2026-11-23,,out,paid,Canvas Cloud,Infrastructure,21000',
  'PAY-95,2026-11-27,,out,paid,Team Payroll,Payroll,97000'
].join('\n') + '\n';

export function csvRows(source) {
  const data = source.replace(/^\uFEFF/, '').trim().replace(/\r\n?/g, '\n');
  const rows = [];
  let row = [], value = '', quoted = false, closed = false;
  for (let i = 0; i <= data.length; i++) {
    const char = data[i] ?? '\n';
    if (quoted) {
      if (char === '"' && data[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
      continue;
    }
    if (char === ',' || char === '\n') {
      row.push(value.trim());
      value = '';
      closed = false;
      if (char === '\n') { rows.push(row); row = []; }
    } else if (char === '"' && !value && !closed) {
      quoted = true;
    } else if (closed || char === '"') {
      throw new Error('Check the CSV quoting around row ' + (rows.length + 1) + '.');
    } else value += char;
  }
  if (quoted) throw new Error('An opening quote has no matching closing quote.');
  return rows;
}

export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

export function parseLedger(source) {
  const [columns, ...rows] = csvRows(source);
  const fields = ledgerHeader.split(',');
  if (columns.length !== fields.length || fields.some(field => !columns.includes(field)) || !rows.length) {
    throw new Error('Use the ledger template columns and include at least one row.');
  }
  if (rows.length > 10000) throw new Error('Import up to 10,000 ledger entries.');
  const ids = new Set();
  return rows.map((values, index) => {
    const [id,date,due,direction,status,counterparty,category,rawAmount] = fields.map(field => values[columns.indexOf(field)]);
    const amount = Number(rawAmount);
    if (values.length !== fields.length || !id || ids.has(id) || !validDate(date) ||
        !['in','out'].includes(direction) || !['open','paid'].includes(status) ||
        (due ? !validDate(due) || due < date : status === 'open') ||
        !counterparty || !category || !/^\d+(\.\d{1,2})?$/.test(rawAmount) || amount <= 0 || amount > 1e12) {
      throw new Error('Check ledger row ' + (index + 2) + ' for required fields, duplicate ID, dates, status and amount.');
    }
    ids.add(id);
    return {id,date,due,direction,status,counterparty,category,amount};
  });
}

export function analyzeLedger(rows, asOf, month = asOf.slice(0,7)) {
  const open = rows.filter(row => row.status === 'open' && row.date <= asOf);
  const receivable = open.filter(row => row.direction === 'in');
  const payable = open.filter(row => row.direction === 'out');
  const overdue = receivable.filter(row => row.due < asOf);
  const sum = list => list.reduce((total,row) => total + row.amount,0);
  const paid = rows.filter(row => row.status === 'paid' && row.date.startsWith(month) && row.date <= asOf);
  const groups = new Map();
  for (const row of paid) {
    const key = JSON.stringify([row.direction,row.category,row.counterparty]);
    const item = groups.get(key) ?? {...row,amount:0};
    item.amount += row.amount;
    groups.set(key,item);
  }
  return {
    receivable:sum(receivable), payable:sum(payable), overdue:sum(overdue), overdueCount:overdue.length,
    incoming:sum(paid.filter(row => row.direction === 'in')), outgoing:sum(paid.filter(row => row.direction === 'out')),
    groups:[...groups.values()].sort((a,b) => b.amount - a.amount),
    open:open.sort((a,b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id))
  };
}

export function scheduleCash(open, asOf, months, cash, recurringNet, deferredReceiptsDays = 0, immediate = 0) {
  const start = new Date(asOf + 'T00:00:00Z');
  const windows = Array.from({length:months}, (_,i) => {
    const date = new Date(start);
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + i + 1);
    return {month:date.toISOString().slice(0,7),incoming:0,outgoing:0};
  });
  const current = {month:asOf.slice(0,7), incoming:0, outgoing:0};
  const lookup = new Map([current,...windows].map(window => [window.month,window]));
  for (const row of open) {
    const due = new Date(Math.max(Date.parse(row.due), +start + 86400000));
    if (row.direction === 'in') due.setUTCDate(due.getUTCDate() + deferredReceiptsDays);
    const month = due.toISOString().slice(0,7);
    const window = lookup.get(month);
    if (window) window[row.direction === 'in' ? 'incoming' : 'outgoing'] += row.amount;
  }
  let balance = cash - immediate;
  if (current.incoming || current.outgoing) {
    balance += current.incoming - current.outgoing;
    current.closing = balance;
  }
  for (const window of windows) {
    balance += recurringNet + window.incoming - window.outgoing;
    window.closing = balance;
  }
  return current.closing === undefined ? windows : [current,...windows];
}
