import React from "react";
import { Text } from "react-native";
import { Group } from "./Group";
import { styles } from "../styles";

interface DismissedAlarmSectionProps {
  alarmId: string | null;
}

export function DismissedAlarmSection({
  alarmId,
}: DismissedAlarmSectionProps) {
  if (!alarmId) return null;

  return (
    <Group name="Last Dismissed Alarm">
      <Text>Alarm ID: {alarmId}</Text>
      <Text style={[styles.hint, { marginTop: 5 }]}>
        The app was launched when this alarm was dismissed!
      </Text>
    </Group>
  );
}
