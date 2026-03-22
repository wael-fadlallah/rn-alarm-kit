import React from "react";
import { Button } from "react-native";
import { Group } from "./Group";

interface CancelAllAlarmsSectionProps {
  onCancelAll: () => void;
}

export function CancelAllAlarmsSection({
  onCancelAll,
}: CancelAllAlarmsSectionProps) {
  return (
    <Group name="Cancel All Alarms">
      <Button title="Cancel All Alarms" onPress={onCancelAll} />
    </Group>
  );
}
