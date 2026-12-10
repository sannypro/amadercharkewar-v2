import { useQueryClient, useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Container } from './SiteLayout';
import { ErrorState } from './States';

/** reset alone does not reload a failed loader. Retry reads, never replay writes. */
export function RouteLoadError() {
  const router = useRouter();
  const client = useQueryClient();
  const boundary = useQueryErrorResetBoundary();
  return <Container><ErrorState onRetry={() => {
    boundary.reset();
    void client.resetQueries({ predicate: (query) => query.state.status === 'error' })
      .then(() => router.invalidate());
  }} /></Container>;
}