/** Layout audit helpers for social PNG export (used from export-social.mjs). */

export async function auditSlideLayout(page, { width, height }) {
  return page.evaluate(
    ({ width, height }) => {
      const TOL = 1;
      const MIN_OVERLAP = 6;
      const errors = [];

      function box(el) {
        const r = el.getBoundingClientRect();
        if (r.width < 0.5 || r.height < 0.5) return null;
        return { x: r.left, y: r.top, w: r.width, h: r.height, label: (el.textContent || "").trim().slice(0, 48) };
      }

      function overlapArea(a, b) {
        const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
        const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
        return x * y;
      }

      const boxes = [];
      document.querySelectorAll("h1, .slide-kicker, .slide-foot-source, .slide-handle, svg text").forEach((el) => {
        const b = box(el);
        if (b && b.label) boxes.push(b);
      });

      for (const b of boxes) {
        if (b.x < -TOL || b.y < -TOL || b.x + b.w > width + TOL || b.y + b.h > height + TOL) {
          errors.push(`text past canvas (${Math.round(b.x)},${Math.round(b.y)}): "${b.label}"`);
        }
      }

      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const area = overlapArea(boxes[i], boxes[j]);
          if (area >= MIN_OVERLAP) {
            errors.push(`text overlap (${Math.round(area)}px²): "${boxes[i].label}" vs "${boxes[j].label}"`);
          }
        }
      }

      const rootH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      if (rootH > height + 2) {
        errors.push(`frame overflow: content height ${rootH}px > ${height}px`);
      }

      const handle = document.querySelector(".slide-handle");
      if (!handle || !handle.textContent.includes("@beatrizdotpage")) {
        errors.push("missing @beatrizdotpage handle in footer");
      } else {
        const hb = box(handle);
        if (hb && hb.y + hb.h > height + TOL) {
          errors.push("@beatrizdotpage handle below canvas");
        }
      }

      return errors;
    },
    { width, height }
  );
}