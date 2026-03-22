import React from "react";
import { TextInput } from "react-native";
import { styles } from "../styles";

interface AlarmConfigFormProps {
  config: {
    title: string;
    stopButtonText: string;
    textColor: string;
    tintColor: string;
    subtitle: string;
  };
  onChangeConfig: (config: AlarmConfigFormProps["config"]) => void;
}

export function AlarmConfigForm({
  config,
  onChangeConfig,
}: AlarmConfigFormProps) {
  return (
    <>
      <TextInput
        placeholder="Title"
        style={styles.input}
        value={config.title}
        onChangeText={(text) => onChangeConfig({ ...config, title: text })}
      />
      <TextInput
        placeholder="Subtitle (optional, for Dynamic Island)"
        style={styles.input}
        value={config.subtitle}
        onChangeText={(text) => onChangeConfig({ ...config, subtitle: text })}
      />
      <TextInput
        placeholder="Stop Button Text"
        style={styles.input}
        value={config.stopButtonText}
        onChangeText={(text) =>
          onChangeConfig({ ...config, stopButtonText: text })
        }
      />
      <TextInput
        placeholder="Text Color (e.g., #FFFFFF)"
        style={styles.input}
        value={config.textColor}
        onChangeText={(text) => onChangeConfig({ ...config, textColor: text })}
      />
      <TextInput
        placeholder="Tint Color (e.g., #FF0000)"
        style={styles.input}
        value={config.tintColor}
        onChangeText={(text) => onChangeConfig({ ...config, tintColor: text })}
      />
    </>
  );
}
