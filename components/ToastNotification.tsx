"use client";

import { useEffect, useState } from "react";
import { Toaster } from "sonner";

/** Mount once in the root layout; call `toast.success()` / `toast.error()` from "sonner" anywhere. */
export default function ToastNotification() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Follow the app's own light/dark switch (the `dark` class on <html>), not just the OS setting.
  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setTheme(el.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      theme={theme}
      toastOptions={{ classNames: { toast: "!rounded-xl !shadow-lift" } }}
    />
  );
}
