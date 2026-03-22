export const WEEKDAYS = [
  { id: 1, name: "Sun", fullName: "Sunday" },
  { id: 2, name: "Mon", fullName: "Monday" },
  { id: 3, name: "Tue", fullName: "Tuesday" },
  { id: 4, name: "Wed", fullName: "Wednesday" },
  { id: 5, name: "Thu", fullName: "Thursday" },
  { id: 6, name: "Fri", fullName: "Friday" },
  { id: 7, name: "Sat", fullName: "Saturday" },
];

export const DEFAULT_ALARM_CONFIG = {
  title: "Wake Up!",
  stopButtonText: "Dismiss",
  textColor: "#FFFFFF",
  tintColor: "#FF0000",
  subtitle: "Morning Alarm",
};

export function formatRepeatDays(selectedDays: number[]): string {
  if (selectedDays.length === 0) return "No repeat (one-time alarm)";
  return `Repeats: ${WEEKDAYS.filter((d) => selectedDays.includes(d.id))
    .map((d) => d.fullName)
    .join(", ")}`;
}
