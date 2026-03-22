import React from "react";
import { Text, Button } from "react-native";
import { Group } from "./Group";
import { TimeInput } from "./TimeInput";
import { DaySelector } from "./DaySelector";
import { AlarmConfigForm } from "./AlarmConfigForm";
import { formatRepeatDays } from "../constants";
import { styles } from "../styles";
import type { Time } from "../types";

interface ScheduleAlarmSectionProps {
  time: Time;
  onChangeTime: (t: Time) => void;
  selectedDays: number[];
  onToggleDay: (dayId: number) => void;
  alarmConfig: {
    title: string;
    stopButtonText: string;
    textColor: string;
    tintColor: string;
    subtitle: string;
  };
  onChangeConfig: (c: ScheduleAlarmSectionProps["alarmConfig"]) => void;
  onSchedule: () => void;
}

export function ScheduleAlarmSection({
  time,
  onChangeTime,
  selectedDays,
  onToggleDay,
  alarmConfig,
  onChangeConfig,
  onSchedule,
}: ScheduleAlarmSectionProps) {
  return (
    <Group name="Schedule Alarm">
      <Text style={styles.label}>Time:</Text>
      <TimeInput time={time} onChangeTime={onChangeTime} />

      <Text style={styles.label}>Repeat on:</Text>
      <DaySelector selectedDays={selectedDays} onToggleDay={onToggleDay} />

      <Text style={[styles.label, { marginTop: 0 }]}>Alarm Appearance:</Text>
      <AlarmConfigForm config={alarmConfig} onChangeConfig={onChangeConfig} />

      <Text style={styles.hint}>{formatRepeatDays(selectedDays)}</Text>
      <Button title="Schedule Alarm" onPress={onSchedule} />
    </Group>
  );
}
