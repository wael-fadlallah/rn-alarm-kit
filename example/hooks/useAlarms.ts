import { useState, useEffect } from "react";
import { Alert } from "react-native";
import ReactNativeAlarmkit from "rn-alarm-kit";
import type { AlarmInfo } from "rn-alarm-kit";
import { DEFAULT_ALARM_CONFIG } from "../constants";
import type { Time } from "../types";

export function useAlarms() {
  const [time, setTime] = useState<Time>({ hour: "", minute: "" });
  const [alarms, setAlarms] = useState<AlarmInfo[]>([]);
  const [alarmIdToCancel, setAlarmIdToCancel] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [updateAlarmId, setUpdateAlarmId] = useState("");
  const [updateTime, setUpdateTime] = useState<Time>({ hour: "", minute: "" });
  const [updateSelectedDays, setUpdateSelectedDays] = useState<number[]>([]);
  const [dismissedAlarmId, setDismissedAlarmId] = useState<string | null>(null);
  const [alarmConfig, setAlarmConfig] = useState(DEFAULT_ALARM_CONFIG);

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

  return {
    time,
    setTime,
    selectedDays,
    toggleDay,
    alarmConfig,
    setAlarmConfig,
    scheduleAlarm,
    alarms,
    listAlarms,
    updateAlarmId,
    setUpdateAlarmId,
    updateTime,
    setUpdateTime,
    updateSelectedDays,
    toggleUpdateDay,
    handleUpdateAlarm,
    alarmIdToCancel,
    setAlarmIdToCancel,
    handleClearAlarm,
    handleClearAlarms,
    dismissedAlarmId,
    requestAuthorization,
  };
}
