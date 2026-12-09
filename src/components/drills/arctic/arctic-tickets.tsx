import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  EMPTY_TICKET_TALLY,
  pacedDueAt,
  tallyTicket,
  ticketRemindersShown,
  ticketSwitched,
  ticketsReadout,
} from '@/lib/drills/arctic-shores-style-tasks';
import { TICKETS_COUNT, TICKETS_MS, scoreCorrectMinusWrong } from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Glyph } from './arctic-shapes';
import { Pad, TaskPrompt, TaskStatus, kitStyles, useTaskEnd, type ArcticTaskProps } from './arctic-kit';

/**
 * Task switching: a ticket at the top asks about its number, at the bottom about its
 * shape, one every 1200ms, with the reminders gone after ticket 12.
 */
export function TicketsTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const tickets = session.tickets;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'none' | 'hit' | 'miss'>('none');
  const startedAt = useRef(0);
  const shownRef = useRef(0);
  const answeredRef = useRef(false);
  const tally = useRef(EMPTY_TICKET_TALLY);

  const record = (at: number, right: boolean) => {
    tally.current = tallyTicket(tally.current, ticketSwitched(tickets, at), right);
  };

  const next = useEffectEvent((at: number) => {
    if (!answeredRef.current) record(at, false);
    if (at + 1 >= tickets.length) {
      const counts = tally.current;
      end(scoreCorrectMinusWrong(counts.correct, counts.wrong, TICKETS_COUNT), ticketsReadout(counts));
      return;
    }
    shownRef.current = at + 1;
    answeredRef.current = false;
    setFlash('none');
    setIndex(at + 1);
  });

  useEffect(() => {
    if (startedAt.current === 0) startedAt.current = Date.now();
    const due = pacedDueAt(startedAt.current, index, TICKETS_MS);
    const timer = setTimeout(() => next(index), Math.max(0, due - Date.now()));
    return () => clearTimeout(timer);
  }, [index]);

  const answer = (yes: boolean) => {
    if (answeredRef.current || isEnded()) return;
    answeredRef.current = true;
    const at = shownRef.current;
    const right = yes === tickets[at].answer;
    record(at, right);
    if (right) hapticCorrect();
    else hapticWrong();
    setFlash(right ? 'hit' : 'miss');
  };

  const ticket = tickets[Math.min(index, tickets.length - 1)];
  const reminders = ticketRemindersShown(index);
  const panel = flash === 'hit' ? palette.successSoft : flash === 'miss' ? palette.dangerSoft : palette.muted;
  const top = ticket.position === 'top';

  return (
    <View style={styles.container}>
      <TaskPrompt>Top: is the number even? Bottom: is the shape a circle?</TaskPrompt>
      <View style={[styles.panel, { backgroundColor: panel }]}>
        <Text
          style={[styles.reminder, { color: palette.textSecondary }, !reminders && styles.hidden]}
          importantForAccessibility={reminders ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!reminders}>
          Top: is the number even?
        </Text>
        <View style={[styles.slot, top ? styles.slotTop : styles.slotBottom]}>
          <View
            style={[styles.ticket, { backgroundColor: palette.surface, borderColor: palette.hair }]}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Ticket ${Math.min(index + 1, TICKETS_COUNT)} at the ${ticket.position}: a ${ticket.shape} with the number ${ticket.number}`}>
            <Glyph kind={ticket.shape} size={40} color={palette.tint} />
            <Text style={[styles.number, { color: palette.text }]}>{ticket.number}</Text>
          </View>
        </View>
        <Text
          style={[styles.reminder, { color: palette.textSecondary }, !reminders && styles.hidden]}
          importantForAccessibility={reminders ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!reminders}>
          Bottom: is the shape a circle?
        </Text>
      </View>
      <View style={kitStyles.row}>
        <Pad label="Yes" onTap={() => answer(true)} disabled={ended} style={[kitStyles.flex, styles.button]}>
          <Text style={[kitStyles.padLabel, { color: palette.text }]}>Yes</Text>
        </Pad>
        <Pad label="No" onTap={() => answer(false)} disabled={ended} style={[kitStyles.flex, styles.button]}>
          <Text style={[kitStyles.padLabel, { color: palette.text }]}>No</Text>
        </Pad>
      </View>
      <TaskStatus>
        Ticket {Math.min(index + 1, TICKETS_COUNT)} of {TICKETS_COUNT} · {ticket.position}
      </TaskStatus>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  panel: {
    height: 256,
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  reminder: {
    fontSize: 13,
    textAlign: 'center',
  },
  hidden: {
    opacity: 0,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  slotTop: {
    justifyContent: 'flex-start',
    paddingTop: Spacing.two,
  },
  slotBottom: {
    justifyContent: 'flex-end',
    paddingBottom: Spacing.two,
  },
  ticket: {
    width: 160,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  number: {
    fontSize: 30,
    fontWeight: '700',
    ...Tabular,
  },
  button: {
    height: 88,
  },
});
