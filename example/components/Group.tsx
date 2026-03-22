import React from "react";
import { View, Text } from "react-native";
import { styles } from "../styles";

export function Group(props: { name: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupHeader}>{props.name}</Text>
      {props.children}
    </View>
  );
}
