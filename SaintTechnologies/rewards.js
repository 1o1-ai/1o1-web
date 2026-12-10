const key = "saint-salon-demo-rewards-v1";
const demoMembers = {
  "SAINT-101": { name: "Asha", points: 1250, activity: ["Opening demo balance: 1,250 points"] },
  "SAINT-202": { name: "Rohan", points: 600, activity: ["Opening demo balance: 600 points"] }
};
const $ = id => document.getElementById(id);
let signedIn = null;

function readMembers() {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : structuredClone(demoMembers);
}

function showAccount(members) {
  $("signin").hidden = Boolean(signedIn);
  $("account").hidden = !signedIn;
  if (!signedIn) return;
  const member = members[signedIn];
  $("who").textContent = "Welcome, " + member.name;
  $("points").textContent = member.points.toLocaleString("en-IN");
  $("member-id").textContent = "Member ID " + signedIn;
  $("amount").max = member.points;
  $("recipient").replaceChildren(...Object.entries(members)
    .filter(([id]) => id !== signedIn)
    .map(([id, recipient]) => new Option(recipient.name + " · " + id, id)));
  $("activity").replaceChildren(...member.activity.map(entry => {
    const item = document.createElement("li");
    item.textContent = entry;
    return item;
  }));
}

function report(message) {
  $("status").textContent = message;
}

$("login-form").addEventListener("submit", event => {
  event.preventDefault();
  const { member, pin } = Object.fromEntries(new FormData(event.currentTarget));
  if (!Object.hasOwn(demoMembers, member) || pin !== "2468") {
    report("Check the demo member and PIN.");
    return;
  }
  try {
    const members = readMembers();
    signedIn = member;
    showAccount(members);
    event.currentTarget.reset();
    report("Signed in as " + members[member].name + ".");
    $("signout").focus();
  } catch {
    report("Demo storage is unavailable in this browser.");
  }
});

$("signout").addEventListener("click", () => {
  signedIn = null;
  showAccount();
  report("Signed out.");
  $("member").focus();
});

async function changePoints(update) {
  function commit() {
    if (!signedIn) return;
    const members = readMembers();
    const result = update(members, members[signedIn]);
    if (result.changed) localStorage.setItem(key, JSON.stringify(members));
    showAccount(members);
    report(result.message);
  }
  try {
    if (navigator.locks) await navigator.locks.request(key, commit);
    else commit();
  } catch {
    report("The demo update could not be saved.");
  }
}

$("redeem-form").addEventListener("submit", event => {
  event.preventDefault();
  const points = Number($("reward").value);
  if (![250, 500].includes(points)) return;
  changePoints((members, member) => {
    if (member.points < points) return { message: "You need more points for this reward." };
    member.points -= points;
    const reference = "DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    member.activity.unshift("Redeemed " + points + " points for a sample ₹" + points + " voucher · " + reference);
    return { changed: true, message: "Sample voucher created. Reference " + reference + "." };
  });
});

$("transfer-form").addEventListener("submit", event => {
  event.preventDefault();
  const recipient = $("recipient").value;
  const points = Number($("amount").value);
  changePoints((members, member) => {
    if (recipient === signedIn || !Object.hasOwn(members, recipient)) return { message: "Choose another demo member." };
    if (!Number.isSafeInteger(points) || points < 1 || points > member.points) return { message: "Enter a whole number within your available balance." };
    member.points -= points;
    members[recipient].points += points;
    member.activity.unshift("Sent " + points + " points to " + recipient);
    members[recipient].activity.unshift("Received " + points + " points from " + signedIn);
    $("amount").value = "";
    return { changed: true, message: "Transferred " + points + " points to " + members[recipient].name + "." };
  });
});

window.addEventListener("storage", event => {
  if (signedIn && event.key === key) showAccount(readMembers());
});
