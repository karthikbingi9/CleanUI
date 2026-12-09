export function count(value, label) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 1e9)
    throw new RangeError(label + ' must be a whole number from 0 to 1 billion.');
  return value;
}

export function calculate({ conducted, attended, target = 75 } = {}) {
  count(conducted, 'Conducted classes');
  count(attended, 'Attended classes');
  if (attended > conducted) throw new RangeError('Attended classes cannot exceed conducted classes.');
  if (!Number.isFinite(target) || target <= 0 || target > 100 || Math.round(target * 100) / 100 !== target)
    throw new RangeError('Enter a target above 0 and up to 100, with at most two decimal places.');
  const threshold = Math.round(target * 100);
  const balance = attended * 10000 - conducted * threshold;
  const percent = conducted ? attended * 100 / conducted : null;
  return { conducted, attended, target, missed: conducted - attended, percent,
    eligible: conducted ? balance >= 0 : null, margin: conducted ? balance / (conducted * 100) : null,
    needed: !conducted ? 1 : balance >= 0 ? 0 : threshold === 10000 ? null : Math.ceil(-balance / (10000 - threshold)),
    safeMisses: Math.max(0, Math.floor(balance / threshold)) };
}

export function simulate(input) {
  const base = calculate(input);
  const futureAttended = count(input.futureAttended, 'Future attended');
  const futureMissed = count(input.futureMissed, 'Future missed');
  return calculate({ ...base, conducted: base.conducted + futureAttended + futureMissed, attended: base.attended + futureAttended });
}

export function aggregate(subjects, target) {
  let conducted = 0, attended = 0;
  for (const subject of subjects) {
    calculate({ ...subject, target });
    conducted += subject.conducted;
    attended += subject.attended;
  }
  return calculate({ conducted, attended, target });
}
