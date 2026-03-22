import React from "react";
import { TextInput, Button } from "react-native";
import { Group } from "./Group";
import { styles } from "../styles";

interface CancelAlarmSectionProps {
  alarmId: string;
  onChangeAlarmId: (id: string) => void;
  onCancel: () => void;
}

export function CancelAlarmSection({
  alarmId,
  onChangeAlarmId,
  onCancel,
}: CancelAlarmSectionProps) {
  return (
    <Group name="Cancel an Alarm">
      <TextInput
        placeholder="Alarm ID to Cancel"
        style={styles.input}
        onChangeText={onChangeAlarmId}
        value={alarmId}
      />
      <Button title="Cancel Alarm" onPress={onCancel} />
    </Group>
  );
}
