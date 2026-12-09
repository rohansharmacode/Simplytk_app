import { BatteryRun } from '@/components/drills/battery-run';
import { NEURO_BATTERY, batteryMaxPoints } from '@/lib/drills/battery';

export function NeuroDrill() {
  return (
    <BatteryRun
      slug="neuro"
      intro="Four longer cognitive tasks for the neuroscience style assessments."
      strongRun={`Around ${batteryMaxPoints(NEURO_BATTERY)} points is a strong run. Every response task scores hits less false alarms, so pressing on everything scores nothing.`}
      games={NEURO_BATTERY}
    />
  );
}
