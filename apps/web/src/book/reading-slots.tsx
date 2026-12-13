import { createContext, useContext, useState, type ReactNode, type RefCallback } from 'react';

interface ReadingSlots {
  readonly dock: HTMLElement | null;
  readonly settings: HTMLElement | null;
  readonly setDock: RefCallback<HTMLDivElement>;
  readonly setSettings: RefCallback<HTMLDivElement>;
}

const ReadingContext = createContext<ReadingSlots | null>(null);
export const useReadingSlots = () => useContext(ReadingContext);

/** An open volume hosts the table's existing controls on its binding. */
export function ReadingSlotsProvider({ children }: { readonly children: ReactNode }) {
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const [settings, setSettings] = useState<HTMLDivElement | null>(null);
  return (
    <ReadingContext.Provider value={{ dock, settings, setDock, setSettings }}>
      {children}
    </ReadingContext.Provider>
  );
}
