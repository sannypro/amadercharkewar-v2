import { queryOptions } from '@tanstack/react-query';
export type Notification = { id: string; type: string; title: string; body: string|null; link: string|null; read_at: string|null; created_at: string };
export type NotificationSnapshot = { items: Notification[]; unread: number };
export const privateRefreshOptions = { staleTime: 30_000, retry: 1, refetchIntervalInBackground: false } as const;
/** Only the persistent bell owns the timer; panel and dashboard subscribe without timers. */
export function notificationOptions(userId: string|undefined, read: () => Promise<NotificationSnapshot>, poll = true) {
  return queryOptions({ ...privateRefreshOptions, queryKey: ['notifications', userId], enabled: !!userId,
    refetchInterval: poll ? 30_000 : false,
    queryFn: async () => { if (!userId) throw new Error('লগইন প্রয়োজন।'); return read(); },
  });
}
