import React from "react";
import { Text } from "react-native";
import { Group } from "./Group";
import type { AlarmInfo } from "rn-alarm-kit";

interface AlarmListSectionProps {
  alarms: AlarmInfo[];
}

export function AlarmListSection({ alarms }: AlarmListSectionProps) {
  return (
    <Group name="List Alarms">
      <Text selectable>{JSON.stringify(alarms, null, 2)}</Text>
    </Group>
  );
}
