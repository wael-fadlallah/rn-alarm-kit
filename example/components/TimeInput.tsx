import React from "react";
import { TextInput } from "react-native";
import { styles } from "../styles";
import type { Time } from "../types";

interface TimeInputProps {
  time: Time;
  onChangeTime: (time: Time) => void;
}

export function TimeInput({ time, onChangeTime }: TimeInputProps) {
  return (
    <>
      <TextInput
        placeholder="Hour (0-23)"
        keyboardType="numeric"
        style={styles.input}
        value={time.hour}
        onChangeText={(text) => onChangeTime({ ...time, hour: text })}
      />
      <TextInput
        placeholder="Minute (0-59)"
        keyboardType="numeric"
        style={styles.input}
        value={time.minute}
        onChangeText={(text) => onChangeTime({ ...time, minute: text })}
      />
    </>
  );
}
