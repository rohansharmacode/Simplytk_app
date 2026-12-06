import { BatteryRun } from '@/components/drills/battery-run';
import { TRADING_BATTERY, batteryMaxPoints } from '@/lib/drills/battery';

export function BatteryDrill() {
  return (
    <BatteryRun
      slug="battery"
      intro="Five short trading-style games, with new rules every time."
      strongRun={`Around ${batteryMaxPoints(TRADING_BATTERY)} points is a strong run, but read the breakdown rather than the total: a real battery reports a profile, and the useful information is which game you were worst at.`}
      games={TRADING_BATTERY}
    />
  );
}
