import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Komponen kisi interaktif (InteractiveGrid) dari 21st.dev.
 * Memenuhi SELURUH body layar penuh (full viewport) tanpa terpotong mask,
 * dan menyala terang mengikuti lintasan pointer kursor mouse di mana saja.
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
    // Ukur ukuran viewport layar window agar selalu memenuhi seluruh body
    const updateSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width > 0 && height > 0) {
        setSize({
          columns: Math.ceil(width / cellSize),
          rows: Math.ceil(height / cellSize),
        });
      }
    };

    updateSize();
    window.addEventListener("resize", updateSize);

    function onPointerMove(event) {
      const x = event.clientX;
      const y = event.clientY;

      const columns = Math.ceil(window.innerWidth / cellSize);
      const rows = Math.ceil(window.innerHeight / cellSize);

      const column = Math.floor(x / cellSize);
      const row = Math.floor(y / cellSize);

      if (column >= 0 && row >= 0 && column < columns && row < rows) {
        setActive(row * columns + column);
      } else {
        setActive(null);
      }
    }

    function onPointerLeave() {
      setActive(null);
    }

    // Dengarkan gerakan kursor mouse di seluruh layar penuh
    window.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.removeEventListener("resize", updateSize);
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
        "pointer-events-none fixed inset-0 h-screen w-screen text-blue-500/40",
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
            strokeOpacity={0.14}
            className={cn(
              "transition-[fill-opacity] ease-out motion-reduce:transition-none",
              index === active
                ? "duration-0 [fill-opacity:0.45]"
                : "duration-1000 [fill-opacity:0]",
            )}
          />
        ))}
    </svg>
  );
}

export default InteractiveGrid;
