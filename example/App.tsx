import ReactNativeAlarmkit from "rn-alarm-kit";
import {
  Alert,
  Button,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect, use } from "react";

const WEEKDAYS = [
  { id: 1, name: "Sun", fullName: "Sunday" },
  { id: 2, name: "Mon", fullName: "Monday" },
  { id: 3, name: "Tue", fullName: "Tuesday" },
  { id: 4, name: "Wed", fullName: "Wednesday" },
  { id: 5, name: "Thu", fullName: "Thursday" },
  { id: 6, name: "Fri", fullName: "Friday" },
  { id: 7, name: "Sat", fullName: "Saturday" },
];

export default function App() {
  const [time, setTime] = useState({ hour: "", minute: "" });
  const [alarms, setAlarms] = useState<{}[]>([]);
  const [alarmIdToCancel, setAlarmIdToCancel] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [updateAlarmId, setUpdateAlarmId] = useState("");
  const [updateTime, setUpdateTime] = useState({ hour: "", minute: "" });
  const [updateSelectedDays, setUpdateSelectedDays] = useState<number[]>([]);
  const [dismissedAlarmId, setDismissedAlarmId] = useState<string | null>(null);
  const [alarmConfig, setAlarmConfig] = useState({
    title: "Wake Up!",
    stopButtonText: "Dismiss",
    textColor: "#FFFFFF",
    tintColor: "#FF0000",
    subtitle: "Morning Alarm",
  });

  useEffect(() => {
    const subscription = ReactNativeAlarmkit.addListener(
      "onAlarmDismissed",
      (event) => {
        console.log("Alarm dismissed:", event.alarmId);
        setDismissedAlarmId(event.alarmId);
        Alert.alert(
          "Alarm Dismissed",
          `Alarm ${event.alarmId} was dismissed. The app was launched!`,
        );
      },
    );

    const onAlarmFiredSubscription = ReactNativeAlarmkit.addListener(
      "onAlarmFired",
      (event) => {
        console.log("Alarm fired:", event.alarmId);
        Alert.alert("Alarm Fired", `Alarm ${event.alarmId} is firing now!`);
      },
    );

    return () => {
      subscription.remove();
      onAlarmFiredSubscription.remove();
    };
  }, []);

  useEffect(() => {
    listAlarms();
  }, [alarmIdToCancel]);

  const requestAuthorization = async () => {
    try {
      const granted = await ReactNativeAlarmkit.requestAuthorization();
      console.log("Authorization result:", granted);
      if (granted) console.log("Authorization granted");
    } catch (error) {
      console.error("Authorization denied", error);
    }
  };

  const scheduleAlarm = async () => {
    try {
      const alarmId = await ReactNativeAlarmkit.scheduleAlarm(
        parseInt(time.hour),
        parseInt(time.minute),
        selectedDays,
        alarmConfig,
      );
      console.log("Alarm scheduled with ID:", alarmId);
      setTime({ hour: "", minute: "" });
      setSelectedDays([]);
      listAlarms();
    } catch (error) {
      console.error("Failed to schedule alarm", error);
    }
  };

  const listAlarms = async () => {
    const scheduledAlarms = await ReactNativeAlarmkit.listAlarms();
    setAlarms(scheduledAlarms);
  };

  const handleClearAlarms = async () => {
    await ReactNativeAlarmkit.cancelAllAlarms();
    setAlarms([]);
  };

  const handleClearAlarm = async () => {
    try {
      await ReactNativeAlarmkit.cancelAlarm(alarmIdToCancel);
      setAlarms((prev) =>
        prev.filter((alarm: any) => alarm.id !== alarmIdToCancel),
      );
      setAlarmIdToCancel("");
      console.log(`Alarm ${alarmIdToCancel} cancelled`);
    } catch (error) {
      console.error("Failed to cancel alarm", error);
    }
  };

  const toggleDay = (dayId: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((id) => id !== dayId)
        : [...prev, dayId],
    );
  };

  const toggleUpdateDay = (dayId: number) => {
    setUpdateSelectedDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((id) => id !== dayId)
        : [...prev, dayId],
    );
  };

  const handleUpdateAlarm = async () => {
    try {
      const updatedId = await ReactNativeAlarmkit.updateAlarm(
        updateAlarmId,
        parseInt(updateTime.hour),
        parseInt(updateTime.minute),
        updateSelectedDays,
      );
      console.log("Alarm updated:", updatedId);
      setUpdateAlarmId("");
      setUpdateTime({ hour: "", minute: "" });
      setUpdateSelectedDays([]);
      listAlarms();
    } catch (error) {
      console.error("Failed to update alarm", error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView style={styles.container}>
          <Text style={styles.header}>
            ReactNativeAlarmkit Module API Example
          </Text>

          <Group name="Request Authorization">
            <Button
              title="Request Authorization"
              onPress={requestAuthorization}
            />
          </Group>

          <Group name="Schedule Alarm">
            <Text
              style={{ marginTop: 10, marginBottom: 10, fontWeight: "bold" }}
            >
              Time:
            </Text>
            <TextInput
              placeholder="Hour (0-23)"
              keyboardType="numeric"
              style={styles.input}
              value={time.hour}
              onChangeText={(text) => setTime({ ...time, hour: text })}
            />
            <TextInput
              placeholder="Minute (0-59)"
              keyboardType="numeric"
              style={styles.input}
              value={time.minute}
              onChangeText={(text) => setTime({ ...time, minute: text })}
            />

            <Text
              style={{ marginTop: 10, marginBottom: 10, fontWeight: "bold" }}
            >
              Repeat on:
            </Text>
            <View style={styles.daysContainer}>
              {WEEKDAYS.map((day) => (
                <TouchableOpacity
                  key={day.id}
                  style={[
                    styles.dayButton,
                    selectedDays.includes(day.id) && styles.dayButtonSelected,
                  ]}
                  onPress={() => toggleDay(day.id)}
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
            <Text style={{ marginBottom: 10, fontWeight: "bold" }}>
              Alarm Appearance:
            </Text>
            <TextInput
              placeholder="Title"
              style={styles.input}
              value={alarmConfig.title}
              onChangeText={(text) =>
                setAlarmConfig({ ...alarmConfig, title: text })
              }
            />
            <TextInput
              placeholder="Subtitle (optional, for Dynamic Island)"
              style={styles.input}
              value={alarmConfig.subtitle}
              onChangeText={(text) =>
                setAlarmConfig({ ...alarmConfig, subtitle: text })
              }
            />
            <TextInput
              placeholder="Stop Button Text"
              style={styles.input}
              value={alarmConfig.stopButtonText}
              onChangeText={(text) =>
                setAlarmConfig({ ...alarmConfig, stopButtonText: text })
              }
            />
            <TextInput
              placeholder="Text Color (e.g., #FFFFFF)"
              style={styles.input}
              value={alarmConfig.textColor}
              onChangeText={(text) =>
                setAlarmConfig({ ...alarmConfig, textColor: text })
              }
            />
            <TextInput
              placeholder="Tint Color (e.g., #FF0000)"
              style={styles.input}
              value={alarmConfig.tintColor}
              onChangeText={(text) =>
                setAlarmConfig({ ...alarmConfig, tintColor: text })
              }
            />
            <Text style={{ fontSize: 12, color: "#666", marginBottom: 10 }}>
              {selectedDays.length === 0
                ? "No repeat (one-time alarm)"
                : `Repeats: ${WEEKDAYS.filter((d) =>
                    selectedDays.includes(d.id),
                  )
                    .map((d) => d.fullName)
                    .join(", ")}`}
            </Text>
            <Button title="Schedule Alarm" onPress={scheduleAlarm} />
          </Group>

          <Group name="List Alarms">
            <Text selectable>{JSON.stringify(alarms, null, 2)}</Text>
          </Group>

          <Group name="Update Alarm">
            <TextInput
              placeholder="Alarm UUID"
              style={styles.input}
              value={updateAlarmId}
              onChangeText={setUpdateAlarmId}
            />
            <Text
              style={{ marginTop: 10, marginBottom: 10, fontWeight: "bold" }}
            >
              New Time:
            </Text>
            <TextInput
              placeholder="Hour (0-23)"
              keyboardType="numeric"
              style={styles.input}
              value={updateTime.hour}
              onChangeText={(text) =>
                setUpdateTime({ ...updateTime, hour: text })
              }
            />
            <TextInput
              placeholder="Minute (0-59)"
              keyboardType="numeric"
              style={styles.input}
              value={updateTime.minute}
              onChangeText={(text) =>
                setUpdateTime({ ...updateTime, minute: text })
              }
            />
            <Text
              style={{ marginTop: 10, marginBottom: 10, fontWeight: "bold" }}
            >
              New Repeat Days:
            </Text>
            <View style={styles.daysContainer}>
              {WEEKDAYS.map((day) => (
                <TouchableOpacity
                  key={day.id}
                  style={[
                    styles.dayButton,
                    updateSelectedDays.includes(day.id) &&
                      styles.dayButtonSelected,
                  ]}
                  onPress={() => toggleUpdateDay(day.id)}
                >
                  <Text
                    style={[
                      styles.dayText,
                      updateSelectedDays.includes(day.id) &&
                        styles.dayTextSelected,
                    ]}
                  >
                    {day.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontSize: 12, color: "#666", marginBottom: 10 }}>
              {updateSelectedDays.length === 0
                ? "No repeat (one-time alarm)"
                : `Repeats: ${WEEKDAYS.filter((d) =>
                    updateSelectedDays.includes(d.id),
                  )
                    .map((d) => d.fullName)
                    .join(", ")}`}
            </Text>
            <Button title="Update Alarm" onPress={handleUpdateAlarm} />
          </Group>

          <Group name="Cancel an Alarm">
            <TextInput
              placeholder="Alarm ID to Cancel"
              keyboardType="numeric"
              style={styles.input}
              onChangeText={setAlarmIdToCancel}
              value={alarmIdToCancel}
            />
            <Button title="Cancel Alarm" onPress={handleClearAlarm} />
          </Group>

          <Group name="Cancel All Alarms">
            <Button title="Cancel All Alarms" onPress={handleClearAlarms} />
          </Group>

          {dismissedAlarmId && (
            <Group name="Last Dismissed Alarm">
              <Text>Alarm ID: {dismissedAlarmId}</Text>
              <Text style={{ fontSize: 12, color: "#666", marginTop: 5 }}>
                The app was launched when this alarm was dismissed!
              </Text>
            </Group>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Group(props: { name: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupHeader}>{props.name}</Text>
      {props.children}
    </View>
  );
}

const styles = {
  header: {
    fontSize: 30,
    margin: 20,
  },
  groupHeader: {
    fontSize: 20,
    marginBottom: 20,
  },
  group: {
    margin: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
  },
  container: {
    flex: 1,
    backgroundColor: "#eee",
  },
  view: {
    flex: 1,
    height: 200,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  daysContainer: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
    marginBottom: 10,
  },
  dayButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    backgroundColor: "#fff",
  },
  dayButtonSelected: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  dayText: {
    color: "#333",
    fontWeight: "500" as const,
  },
  dayTextSelected: {
    color: "#fff",
  },
};
