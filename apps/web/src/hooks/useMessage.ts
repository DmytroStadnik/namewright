import { useEffect, useState } from "react";

const SHOWN_FOR = 2500;

/** A short message that disappears by itself. */
export function useMessage(): [message: string, show: (message: string) => void] {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) {
      return;
    }

    const timer = setTimeout(() => setMessage(""), SHOWN_FOR);

    return () => clearTimeout(timer);
  }, [message]);

  return [message, setMessage];
}
