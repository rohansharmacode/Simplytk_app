import { useFocusEffect } from 'expo-router';
import { Platform } from 'react-native';

import { Article, Body } from '@/components/universities';
import { Button, Group, Row, Screen, Title } from '@/components/ui';
import { openOutside } from '@/lib/open';
import { PARENTS_EMAIL, parentsSections } from '@/lib/universities/parents';
import { openSitePath } from '@/lib/web-pages';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/parents: what simplytk is, what it stores and how it keeps students safe. */
export default function ParentsScreen() {
  useFocusEffect(hideSplash);
  const sections = parentsSections(Platform.OS === 'ios');
  return (
    <Screen>
      <Title
        eyebrow="For parents"
        title="What your son or daughter is using"
        subtitle="What simplytk is, what they can do on it for free, what it stores about them, and how the AI tools and the chat are kept safe."
      />
      {sections.map((section) => (
        <Article key={section.title} title={section.title}>
          {section.paragraphs.map((paragraph) => (
            <Body key={paragraph} secondary>
              {paragraph}
            </Body>
          ))}
          {section.links ? (
            <Group>
              {section.links.map((link) => (
                <Row key={link.path} icon={{ ios: 'link', android: 'link' }} title={link.label} chevron onPress={() => openSitePath(link.path, link.label)} />
              ))}
            </Group>
          ) : null}
        </Article>
      ))}
      <Article title="Questions">
        <Body secondary>{`Email ${PARENTS_EMAIL} and a person will reply.`}</Body>
        <Button variant="secondary" label="Email simplytk" onPress={() => void openOutside(`mailto:${PARENTS_EMAIL}`, 'system')} />
      </Article>
    </Screen>
  );
}
