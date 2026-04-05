import { NativeModule, requireNativeModule } from "expo";

import {
  AlarmkitModuleEvents,
  AlarmConfig,
  AlarmInfo,
} from "./RNAlarmKit.types";

declare class AlarmkitModule extends NativeModule<AlarmkitModuleEvents> {
  requestAuthorization(): Promise<boolean>;
  scheduleAlarm(
    hour: number,
    minute: number,
    repeats: number[],
    config: AlarmConfig,
  ): Promise<string>;
  listAlarms(): Promise<AlarmInfo[]>;
  getAlarm(id: string): Promise<AlarmInfo | null>;
  cancelAlarm(id: string): Promise<void>;
  cancelAllAlarms(): Promise<void>;
  updateAlarm(
    id: string,
    hour: number,
    minute: number,
    repeats: number[],
  ): Promise<string>;
  stopSound(): void;
}

export default requireNativeModule<AlarmkitModule>("RNAlarmKit");
