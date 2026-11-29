/* Runs in <head> before first paint: applies the saved theme and sidebar state, and wires the toggles. */
(() => {
  const root = document.documentElement;
  let theme = null, sb = null;
  try { theme = localStorage.getItem("ankeeta_theme"); sb = localStorage.getItem("ankeeta_sidebar"); } catch (_) {}
  root.dataset.theme = theme === "light" ? "light" : "dark"; // the night scene is the default
  // Photo backgrounds: set before first paint. A tiny blurred copy shows instantly while the real image loads.
  const TINY = {"dark": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAPACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDlbC7jtrkXAiRzGflSVAwPHcVXnSJjlYyM9fmp9kTJOd5Y+p3HPTjmgtGCMY75yPrW0ZPqVKKtoLBIUXyw528dRnpVxjGIs2zAMByWOAc9v/1VSjkjAycA/SrN5N+6h+zbNzDD/IOefeidrGtGTTsf/9k=", "light": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAPACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDVg8QwNdXKXkaomA0G3uMdzVa81RfMz9nVlI/v8iubuLdIWtzGXCvCGf5v4s1pW0QWBBMnJyOTniqoya1N6sIvTY0or6wuAUcyoPcZH6VFPDG6utlJEjYO0O5+bPtVCIYL4Ue1WYFR7hFYfdHOOO1a1ErXYsPKV7I//9k="};
  root.classList.add("photo-dark", "photo-light");
  root.style.setProperty("--tiny-dark", `url("${TINY.dark}")`);
  root.style.setProperty("--tiny-light", `url("${TINY.light}")`);
  root.style.setProperty("--photo-dark", `url("/bg-night.webp"), url("${TINY.dark}")`);
  root.style.setProperty("--photo-light", `url("/bg-day.webp"), url("${TINY.light}")`);
  const pre = document.createElement("link");
  pre.rel = "preload"; pre.as = "image"; pre.href = root.dataset.theme === "light" ? "/bg-day.webp" : "/bg-night.webp";
  document.head.appendChild(pre);
  if (sb !== "open" && innerWidth > 900) root.classList.add("sb-closed"); // closed until the person opens it once

  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-theme-toggle]");
    if (t) {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      if (window.skyShift) window.skyShift(next);
      else {
        root.dataset.theme = next;
        try { localStorage.setItem("ankeeta_theme", next); } catch (_) {}
      }
      return;
    }
    const s = e.target.closest && e.target.closest("[data-sidebar-toggle]");
    if (s) {
      if (matchMedia("(max-width: 900px)").matches) root.classList.toggle("sb-open");
      else {
        const closed = root.classList.toggle("sb-closed");
        try { localStorage.setItem("ankeeta_sidebar", closed ? "closed" : "open"); } catch (_) {}
      }
      return;
    }
    if (e.target.closest && e.target.closest(".scrim")) root.classList.remove("sb-open");
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") root.classList.remove("sb-open"); });
})();
