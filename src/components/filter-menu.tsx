import { MenuView, type MenuAction } from '@expo/ui/community/menu';
import type { ReactNode } from 'react';

/** A menu action; `keepOpen` leaves the menu up after it is tapped, for picking several. */
export type FilterMenuAction = Omit<MenuAction, 'subactions'> & { keepOpen?: boolean; subactions?: FilterMenuAction[] };

export type FilterMenuProps = {
  actions: FilterMenuAction[];
  onPressAction: (id: string) => void;
  children: ReactNode;
};

/**
 * The tracker's filter menu. Android and the web use @expo/ui's menu as it is (it closes after
 * each tap); iOS has its own file that keeps the menu open for multi-choice filters.
 */
export function FilterMenu({ actions, onPressAction, children }: FilterMenuProps) {
  return (
    <MenuView actions={actions} onPressAction={(event) => onPressAction(event.nativeEvent.event)}>
      {children}
    </MenuView>
  );
}
