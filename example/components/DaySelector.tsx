import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { WEEKDAYS } from "../constants";
import { styles } from "../styles";

interface DaySelectorProps {
  selectedDays: number[];
  onToggleDay: (dayId: number) => void;
}

export function DaySelector({ selectedDays, onToggleDay }: DaySelectorProps) {
  return (
    <View style={styles.daysContainer}>
      {WEEKDAYS.map((day) => (
        <TouchableOpacity
          key={day.id}
          style={[
            styles.dayButton,
            selectedDays.includes(day.id) && styles.dayButtonSelected,
          ]}
          onPress={() => onToggleDay(day.id)}
        >
          <Text
            style={[
              styles.dayText,
              selectedDays.includes(day.id) && styles.dayTextSelected,
            ]}
          >
            {day.name}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
