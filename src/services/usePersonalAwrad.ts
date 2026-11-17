import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PersonalWirdItem } from "../types";
import {
  dispatchSafetyWarning,
  validateFieldsSafety,
} from "./personalAwradSafety";
import {
  loadPersonalAwrad,
  normalizePersonalWird,
  parsePersonalAwradBackup,
  persistPersonalAwrad,
  personalDayKey,
  rollPersonalDay,
  newPersonalWirdId,
  type PersonalAwradStore,
  type PersonalAwradBackup,
} from "./personalAwradState";

export type NewPersonalWird = Omit<
  PersonalWirdItem,
  "id" | "currentCount" | "totalRecitations" | "createdAt" | "updatedAt"
>;

export function usePersonalAwrad(
  legacy: PersonalWirdItem[] | undefined,
  onRecite: (amount: number, bonus: number) => void
) {
  const [store, setStore] = useState(() => loadPersonalAwrad(legacy));
  const current = useRef(store);
  const commit = useCallback(
    (
      change: (previous: PersonalAwradStore) => PersonalAwradStore,
      preferences?: Record<string, string>
    ) => {
      try {
        const next = change(rollPersonalDay(current.current));
        persistPersonalAwrad(next, preferences);
        current.current = next;
        setStore(next);
        return true;
      } catch (error) {
        dispatchSafetyWarning(
          error instanceof Error ? error.message : undefined
        );
        return false;
      }
    },
    []
  );

  useEffect(() => {
    const refresh = () => {
      if (current.current.day !== personalDayKey())
        commit((previous) => previous);
    };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [commit]);

  return useMemo(
    () => ({
      personalAwrad: store.items,
      personalAwradDailyTotal: store.dailyTotals[personalDayKey()] || 0,
      savePersonalAwradCategories: (
        categories: unknown,
        move?: { ids: string[]; to: string }
      ) => {
        try {
          const backup = parsePersonalAwradBackup({
            items: [],
            preferences: {
              personal_awrad_custom_categories_v1: JSON.stringify(categories),
            },
          });
          return commit(
            (previous) => ({
              ...previous,
              items: move
                ? previous.items.map((item) =>
                    move.ids.includes(item.id)
                      ? { ...item, customCategoryId: move.to }
                      : item
                  )
                : previous.items,
            }),
            backup.preferences
          );
        } catch (error) {
          dispatchSafetyWarning(
            error instanceof Error ? error.message : undefined
          );
          return false;
        }
      },
      addPersonalWird: (input: NewPersonalWird) =>
        commit((previous) => {
          const item = normalizePersonalWird({
            ...input,
            id: newPersonalWirdId(),
            currentCount: 0,
            totalRecitations: 0,
          });
          return { ...previous, items: [item, ...previous.items] };
        }),
      updatePersonalWird: (id: string, updates: Partial<PersonalWirdItem>) =>
        commit((previous) => ({
          ...previous,
          items: previous.items.map((item) =>
            item.id === id
              ? normalizePersonalWird({
                  ...item,
                  ...updates,
                  id,
                  updatedAt: new Date().toISOString(),
                })
              : item
          ),
        })),
      deletePersonalWird: (id: string) =>
        commit((previous) => ({
          ...previous,
          items: previous.items.filter((item) => item.id !== id),
        })),
      incrementPersonalWird: (id: string, amount = 1) => {
        const item = rollPersonalDay(current.current).items.find(
          (item) => item.id === id
        );
        if (
          !item ||
          !Number.isSafeInteger(amount) ||
          amount < 1 ||
          amount > 10000
        )
          return false;
        const safety = validateFieldsSafety([
          item.title,
          item.text,
          item.sourceOrNote,
        ]);
        if (!safety.isSafe) {
          dispatchSafetyWarning(safety.reasonAr);
          return false;
        }
        const day = personalDayKey();
        const nextCount = item.currentCount + amount;
        if (
          !Number.isSafeInteger(nextCount) ||
          !Number.isSafeInteger(item.totalRecitations + amount) ||
          !Number.isSafeInteger(
            (current.current.dailyTotals[day] || 0) + amount
          )
        )
          return false;
        const bonus =
          item.currentCount < item.targetCount && nextCount >= item.targetCount
            ? Math.min(25, Math.max(5, Math.ceil(item.targetCount / 2)))
            : 0;
        const saved = commit((previous) => ({
          ...previous,
          items: previous.items.map((value) =>
            value.id === id
              ? {
                  ...value,
                  currentCount: nextCount,
                  totalRecitations: value.totalRecitations + amount,
                  lastRecitedDate: day,
                  updatedAt: new Date().toISOString(),
                }
              : value
          ),
          dailyTotals: {
            ...previous.dailyTotals,
            [day]: (previous.dailyTotals[day] || 0) + amount,
          },
        }));
        if (saved) onRecite(amount, bonus);
        return saved;
      },
      resetPersonalWirdCount: (id: string) =>
        commit((previous) => ({
          ...previous,
          items: previous.items.map((item) =>
            item.id === id ? { ...item, currentCount: 0 } : item
          ),
        })),
      resetAllPersonalAwradDaily: () =>
        commit((previous) => ({
          ...previous,
          items: previous.items.map((item) => ({ ...item, currentCount: 0 })),
        })),
      togglePinPersonalWird: (id: string) =>
        commit((previous) => ({
          ...previous,
          items: previous.items.map((item) =>
            item.id === id ? { ...item, isPinned: !item.isPinned } : item
          ),
        })),
      reorderPersonalAwrad: (ids: string[]) =>
        commit((previous) => {
          const unique = [...new Set(ids)];
          const byId = new Map(previous.items.map((item) => [item.id, item]));
          const subset = unique
            .map((id) => byId.get(id))
            .filter((item): item is PersonalWirdItem => Boolean(item));
          const requested = new Set(unique);
          let index = 0;
          return {
            ...previous,
            items: previous.items.map((item) =>
              requested.has(item.id) ? subset[index++] : item
            ),
          };
        }),
      importPersonalAwrad: (
        items: PersonalWirdItem[],
        backup?: PersonalAwradBackup
      ) => {
        try {
          const parsed = parsePersonalAwradBackup({
            items,
            preferences: backup?.preferences,
            dailyTotals: backup?.dailyTotals,
          });
          return commit((previous) => {
            const known = new Map(
              previous.items.map((item) => [item.text, item.id])
            );
            const restoredIds = new Map<string, string>();
            const additions = parsed.items
              .filter((item) => {
                const existing = known.get(item.text);
                if (existing) {
                  restoredIds.set(item.id, existing);
                  return false;
                }
                const id = newPersonalWirdId();
                known.set(item.text, id);
                restoredIds.set(item.id, id);
                return true;
              })
              .map((item) => ({
                ...item,
                id: restoredIds.get(item.id)!,
                currentCount:
                  item.lastRecitedDate === personalDayKey()
                    ? item.currentCount
                    : 0,
              }));
            if (parsed.preferences?.personal_awrad_card_colors_v1) {
              const colors = JSON.parse(
                parsed.preferences.personal_awrad_card_colors_v1
              );
              parsed.preferences.personal_awrad_card_colors_v1 = JSON.stringify(
                Object.fromEntries(
                  Object.entries(colors).map(([id, color]) => [
                    restoredIds.get(id) || id,
                    color,
                  ])
                )
              );
            }
            const dailyTotals = { ...previous.dailyTotals };
            for (const [day, count] of Object.entries(parsed.dailyTotals || {}))
              dailyTotals[day] = Math.max(dailyTotals[day] || 0, count);
            return {
              ...previous,
              dailyTotals,
              items: [...additions, ...previous.items],
            };
          }, parsed.preferences);
        } catch (error) {
          dispatchSafetyWarning(
            error instanceof Error ? error.message : undefined
          );
          return false;
        }
      },
    }),
    [store, commit, onRecite]
  );
}
