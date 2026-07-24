import { create } from "zustand";

interface AppState {
  currentYear: number;
  currentMonth: number;
  setCurrentMonth: (year: number, month: number) => void;
  refreshKey: number;
  triggerRefresh: () => void;
}

export const useAppStore = create<AppState>((set) => {
  const now = new Date();
  return {
    currentYear: now.getFullYear(),
    currentMonth: now.getMonth() + 1,
    setCurrentMonth: (year, month) =>
      set({ currentYear: year, currentMonth: month }),
    refreshKey: 0,
    triggerRefresh: () =>
      set((state) => ({ refreshKey: state.refreshKey + 1 })),
  };
});
