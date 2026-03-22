import React from "react";
import { Text, TextInput, Button } from "react-native";
import { Group } from "./Group";
import { TimeInput } from "./TimeInput";
import { DaySelector } from "./DaySelector";
import { formatRepeatDays } from "../constants";
import { styles } from "../styles";
import type { Time } from "../types";

interface UpdateAlarmSectionProps {
  alarmId: string;
  onChangeAlarmId: (id: string) => void;
  time: Time;
  onChangeTime: (t: Time) => void;
  selectedDays: number[];
  onToggleDay: (dayId: number) => void;
  onUpdate: () => void;
}

export function UpdateAlarmSection({
  alarmId,
  onChangeAlarmId,
  time,
  onChangeTime,
  selectedDays,
  onToggleDay,
  onUpdate,
}: UpdateAlarmSectionProps) {
  return (
    <Group name="Update Alarm">
      <TextInput
        placeholder="Alarm UUID"
        style={styles.input}
        value={alarmId}
        onChangeText={onChangeAlarmId}
      />

      <Text style={styles.label}>New Time:</Text>
      <TimeInput time={time} onChangeTime={onChangeTime} />

      <Text style={styles.label}>New Repeat Days:</Text>
      <DaySelector selectedDays={selectedDays} onToggleDay={onToggleDay} />

      <Text style={styles.hint}>{formatRepeatDays(selectedDays)}</Text>
      <Button title="Update Alarm" onPress={onUpdate} />
    </Group>
  );
}
