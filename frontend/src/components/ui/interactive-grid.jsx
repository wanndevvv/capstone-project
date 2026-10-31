import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Komponen kisi interaktif (InteractiveGrid) dari 21st.dev.
 * Sel kisi akan menyala terang mengikuti lintasan pointer kursor mouse dan memudar secara halus.
 * @param {Object} props
 * @param {number} [props.cellSize=40] - Ukuran tiap kotak kisi dalam piksel.
 */
export function InteractiveGrid({
  cellSize = 40,
  className,
  ...props
}) {
  const svgRef = React.useRef(null);
  const [size, setSize] = React.useState({ columns: 0, rows: 0 });
  const [active, setActive] = React.useState(null);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const updateSize = () => {
      const { width, height } = svg.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setSize({
          columns: Math.ceil(width / cellSize),
          rows: Math.ceil(height / cellSize),
        });
      }
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(svg);

    function onPointerMove(event) {
      if (!svg) return;
      const bounds = svg.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;

      if (x < 0 || y < 0 || x > bounds.width || y > bounds.height) {
        setActive(null);
        return;
      }

      const column = Math.floor(x / cellSize);
      const row = Math.floor(y / cellSize);
      const columns = Math.ceil(bounds.width / cellSize);

      if (column >= 0 && row >= 0 && column < columns) {
        setActive(row * columns + column);
      } else {
        setActive(null);
      }
    }

    function onPointerLeave() {
      setActive(null);
    }

    // Dengarkan gerakan mouse di seluruh layar (window) agar responsif di seluruh halaman
    window.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerleave", onPointerLeave);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [cellSize]);

  return (
    <svg
      ref={svgRef}
      data-slot="interactive-grid"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full text-blue-500",
        className,
      )}
      {...props}
    >
      {size.columns > 0 &&
        Array.from({ length: size.columns * size.rows }, (_, index) => (
          <rect
            key={index}
            x={(index % size.columns) * cellSize}
            y={Math.floor(index / size.columns) * cellSize}
            width={cellSize}
            height={cellSize}
            fill="currentColor"
            stroke="currentColor"
            strokeOpacity={0.12}
            className={cn(
              "transition-[fill-opacity] ease-out motion-reduce:transition-none",
              index === active
                ? "duration-0 [fill-opacity:0.35]"
                : "duration-1000 [fill-opacity:0]",
            )}
          />
        ))}
    </svg>
  );
}

export default InteractiveGrid;
