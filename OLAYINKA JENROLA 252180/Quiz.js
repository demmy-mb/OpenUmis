function getMonthName(num) {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  if (num < 1 || num > 12) {
    return "Invalid Month";
  }

  return months[num - 1];
}

module.exports = getMonthName;

console.log(getMonthName(1));   // January
console.log(getMonthName(12));  // December
console.log(getMonthName(5));   // May
console.log(getMonthName(0));   // Invalid Month
