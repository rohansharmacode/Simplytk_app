import { Button, Empty, Loading } from '@/components/ui';
import { openWebPage } from '@/lib/web-pages';

/**
 * What a failed load says. The raw error ("TypeError: Network request failed", a database
 * message) means nothing to a student, so screens show this under their own title instead.
 */
export const LOAD_ERROR_BODY = 'Check your connection and try again.';
/** The same, for a screen that has no title of its own to put above it. */
export const LOAD_ERROR_TEXT = `Couldn’t load this. ${LOAD_ERROR_BODY}`;
/** Under content that is still showing after a refresh failed. */
export const REFRESH_ERROR_TEXT = `Couldn’t refresh this. ${LOAD_ERROR_BODY}`;

/**
 * What a screen shows before its data is there: a spinner, the error with a retry, or,
 * while the website doesn't serve the app's endpoint yet, its web page instead.
 * Returns null once there's data to show.
 */
export function LoadState({
  loaded,
  error,
  missing,
  retry,
  web,
}: {
  loaded: boolean;
  error: string | null;
  missing: boolean;
  retry: () => void;
  /** The website's page for the same thing. Left out where the app has nothing to hand over to. */
  web?: { path: string; title: string };
}) {
  if (loaded) return null;
  if (missing && !web) {
    return (
      <Empty
        title="Not here yet"
        body="The app can’t load this right now. Try again in a moment."
        action={<Button variant="secondary" label="Try again" onPress={retry} />}
      />
    );
  }
  if (missing && web) {
    return (
      <Empty
        title="Coming to the app soon"
        body="This part of the app is waiting on a website update. Until then, it’s on simplytk.com."
        action={<Button label="Open on simplytk.com" onPress={() => openWebPage(web.path, web.title)} />}
      />
    );
  }
  if (error) {
    return (
      <Empty title="Couldn’t load this" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={retry} />} />
    );
  }
  return <Loading />;
}
