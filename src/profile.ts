const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Zurich",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function profileAt(date: Date) {
  const [year, month, day] = localDate.format(date).split("-").map(Number);
  const age = year - 2007 - Number(month < 3 || (month === 3 && day < 18));
  const key = year * 10000 + month * 100 + day;
  return { age, intern: key >= 20261109 && key <= 20270731 };
}
