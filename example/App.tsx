import {
  Button,
  SafeAreaView,
  ScrollView,
  Text,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useAlarms } from "./hooks/useAlarms";
import { styles } from "./styles";
import { Group } from "./components/Group";
import { ScheduleAlarmSection } from "./components/ScheduleAlarmSection";
import { AlarmListSection } from "./components/AlarmListSection";
import { UpdateAlarmSection } from "./components/UpdateAlarmSection";
import { CancelAlarmSection } from "./components/CancelAlarmSection";
import { CancelAllAlarmsSection } from "./components/CancelAllAlarmsSection";
import { DismissedAlarmSection } from "./components/DismissedAlarmSection";

export default function App() {
  const alarms = useAlarms();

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
              onPress={alarms.requestAuthorization}
            />
          </Group>

          <ScheduleAlarmSection
            time={alarms.time}
            onChangeTime={alarms.setTime}
            selectedDays={alarms.selectedDays}
            onToggleDay={alarms.toggleDay}
            alarmConfig={alarms.alarmConfig}
            onChangeConfig={alarms.setAlarmConfig}
            onSchedule={alarms.scheduleAlarm}
          />

          <AlarmListSection alarms={alarms.alarms} />

          <UpdateAlarmSection
            alarmId={alarms.updateAlarmId}
            onChangeAlarmId={alarms.setUpdateAlarmId}
            time={alarms.updateTime}
            onChangeTime={alarms.setUpdateTime}
            selectedDays={alarms.updateSelectedDays}
            onToggleDay={alarms.toggleUpdateDay}
            onUpdate={alarms.handleUpdateAlarm}
          />

          <CancelAlarmSection
            alarmId={alarms.alarmIdToCancel}
            onChangeAlarmId={alarms.setAlarmIdToCancel}
            onCancel={alarms.handleClearAlarm}
          />

          <CancelAllAlarmsSection onCancelAll={alarms.handleClearAlarms} />

          <DismissedAlarmSection alarmId={alarms.dismissedAlarmId} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
