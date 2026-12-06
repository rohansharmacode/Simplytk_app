import { StyleSheet } from 'react-native';

import { StatementsRun } from '@/components/drills/data-statements-run';
import { Text } from '@/components/text';
import { usePalette } from '@/hooks/use-palette';
import { VERBAL_STATEMENTS, verbalStatementsRun } from '@/lib/drills/verbal-statements';
import {
  VERBAL_TAB_NAMES,
  VERBAL_TABS,
  type CompanyBrief,
  type VerbalTabKey,
} from '@/lib/drills/site/verbal-statements';

export function VerbalStatementsDrill() {
  return (
    <StatementsRun
      slug="verbal-statements"
      intro="Read the company tabs, then call each statement true, false or cannot say."
      rules={[
        `${VERBAL_STATEMENTS.count} statements in 12 minutes. One point for each right answer, nothing off for a wrong one.`,
        `About ${VERBAL_STATEMENTS.cannotSay} of the ${VERBAL_STATEMENTS.count} are cannot say: the tabs neither confirm nor deny them.`,
        'A skip is final. The run ends when the clock runs out or the last statement is answered.',
        'The tab you have open is noted for the review, never scored.',
      ]}
      example={
        '"Priya Okafor, the CFO, joined the board in 2019." So "She is the CEO" is false, and "She is the highest paid" is cannot say.'
      }
      duration={VERBAL_STATEMENTS.duration}
      tabs={VERBAL_TABS}
      tabNames={VERBAL_TAB_NAMES}
      firstTab={VERBAL_STATEMENTS.firstTab}
      newRun={verbalStatementsRun}
      company={(brief: CompanyBrief) => brief.company}
      renderTab={(brief: CompanyBrief, tab: VerbalTabKey) => <Paragraphs paragraphs={brief.tabs[tab]} />}
    />
  );
}

function Paragraphs({ paragraphs }: { paragraphs: string[] }) {
  const palette = usePalette();
  return paragraphs.map((paragraph, index) => (
    <Text key={index} style={[styles.paragraph, { color: palette.text }]}>
      {paragraph}
    </Text>
  ));
}

const styles = StyleSheet.create({
  paragraph: {
    fontSize: 15,
    lineHeight: 23,
  },
});
