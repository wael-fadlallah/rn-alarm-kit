import { useState, useEffect } from "react";
import { Alert } from "react-native";
import ReactNativeAlarmkit from "rn-alarm-kit";
import type { AlarmInfo } from "rn-alarm-kit";
import { DEFAULT_ALARM_CONFIG } from "../constants";
import type { Time } from "../types";

const INITIAL_SCHEDULE_FORM = {
  time: { hour: "", minute: "" } as Time,
  selectedDays: [] as number[],
  config: DEFAULT_ALARM_CONFIG,
};

const INITIAL_UPDATE_FORM = {
  alarmId: "",
  time: { hour: "", minute: "" } as Time,
  selectedDays: [] as number[],
};

const INITIAL_ALARM_DATA = {
  alarms: [] as AlarmInfo[],
  alarmIdToCancel: "",
  dismissedAlarmId: null as string | null,
};

export function useAlarms() {
  const [scheduleForm, setScheduleForm] = useState(INITIAL_SCHEDULE_FORM);
  const [updateForm, setUpdateForm] = useState(INITIAL_UPDATE_FORM);
  const [alarmData, setAlarmData] = useState(INITIAL_ALARM_DATA);

  useEffect(() => {
    const subscription = ReactNativeAlarmkit.addListener(
      "onAlarmDismissed",
      (event) => {
        console.log("Alarm dismissed:", event.alarmId);
        setAlarmData((prev) => ({
          ...prev,
          dismissedAlarmId: event.alarmId,
        }));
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
  }, [alarmData.alarmIdToCancel]);

  const listAlarms = async () => {
    const scheduledAlarms = await ReactNativeAlarmkit.listAlarms();
    setAlarmData((prev) => ({ ...prev, alarms: scheduledAlarms }));
  };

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
        parseInt(scheduleForm.time.hour),
        parseInt(scheduleForm.time.minute),
        scheduleForm.selectedDays,
        scheduleForm.config,
      );
      console.log("Alarm scheduled with ID:", alarmId);
      setScheduleForm(INITIAL_SCHEDULE_FORM);
      listAlarms();
    } catch (error) {
      console.error("Failed to schedule alarm", error);
    }
  };

  const handleClearAlarms = async () => {
    await ReactNativeAlarmkit.cancelAllAlarms();
    setAlarmData((prev) => ({ ...prev, alarms: [] }));
  };

  const handleClearAlarm = async () => {
    try {
      await ReactNativeAlarmkit.cancelAlarm(alarmData.alarmIdToCancel);
      setAlarmData((prev) => ({
        ...prev,
        alarms: prev.alarms.filter(
          (alarm: any) => alarm.id !== prev.alarmIdToCancel,
        ),
        alarmIdToCancel: "",
      }));
      console.log(`Alarm ${alarmData.alarmIdToCancel} cancelled`);
    } catch (error) {
      console.error("Failed to cancel alarm", error);
    }
  };

  const toggleDay = (dayId: number) => {
    setScheduleForm((prev) => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(dayId)
        ? prev.selectedDays.filter((id) => id !== dayId)
        : [...prev.selectedDays, dayId],
    }));
  };

  const toggleUpdateDay = (dayId: number) => {
    setUpdateForm((prev) => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(dayId)
        ? prev.selectedDays.filter((id) => id !== dayId)
        : [...prev.selectedDays, dayId],
    }));
  };

  const handleUpdateAlarm = async () => {
    try {
      const updatedId = await ReactNativeAlarmkit.updateAlarm(
        updateForm.alarmId,
        parseInt(updateForm.time.hour),
        parseInt(updateForm.time.minute),
        updateForm.selectedDays,
      );
      console.log("Alarm updated:", updatedId);
      setUpdateForm(INITIAL_UPDATE_FORM);
      listAlarms();
    } catch (error) {
      console.error("Failed to update alarm", error);
    }
  };

  return {
    // Schedule form
    time: scheduleForm.time,
    setTime: (t: Time) => setScheduleForm((prev) => ({ ...prev, time: t })),
    selectedDays: scheduleForm.selectedDays,
    toggleDay,
    alarmConfig: scheduleForm.config,
    setAlarmConfig: (c: typeof DEFAULT_ALARM_CONFIG) =>
      setScheduleForm((prev) => ({ ...prev, config: c })),
    scheduleAlarm,
    // Alarm data
    alarms: alarmData.alarms,
    listAlarms,
    // Update form
    updateAlarmId: updateForm.alarmId,
    setUpdateAlarmId: (id: string) =>
      setUpdateForm((prev) => ({ ...prev, alarmId: id })),
    updateTime: updateForm.time,
    setUpdateTime: (t: Time) => setUpdateForm((prev) => ({ ...prev, time: t })),
    updateSelectedDays: updateForm.selectedDays,
    toggleUpdateDay,
    handleUpdateAlarm,
    // Cancel
    alarmIdToCancel: alarmData.alarmIdToCancel,
    setAlarmIdToCancel: (id: string) =>
      setAlarmData((prev) => ({ ...prev, alarmIdToCancel: id })),
    handleClearAlarm,
    handleClearAlarms,
    // Events
    dismissedAlarmId: alarmData.dismissedAlarmId,
    requestAuthorization,
  };
}
