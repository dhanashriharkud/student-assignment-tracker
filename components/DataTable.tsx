"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState, Skeleton } from "./ui";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortKey?: string; // server-side sort field
  className?: string;
}

/** Table on md+ screens, stacked cards on phones. Sorting is delegated to the server through `onSort`. */
export default function DataTable<T extends { _id: string }>({
  columns,
  rows,
  loading,
  sort,
  onSort,
  empty,
  rowCount = 5,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  sort?: string;
  onSort?: (sort: string) => void;
  empty: { title: string; text?: string; action?: ReactNode };
  rowCount?: number;
}) {
  const sortField = sort?.replace(/^-/, "");
  const desc = sort?.startsWith("-");

  if (loading && rows.length === 0) {
    return (
      <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading table">
        {Array.from({ length: rowCount }).map((_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    );
  }
  if (!loading && rows.length === 0) return <EmptyState {...empty} />;

  return (
    <div className={cn("transition-opacity", loading && "opacity-60")}>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
              {columns.map((c) => {
                const active = c.sortKey && sortField === c.sortKey;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (desc ? "descending" : "ascending") : undefined}
                    className={cn("px-4 py-3 font-medium", c.className)}
                  >
                    {c.sortKey && onSort ? (
                      <button
                        className="inline-flex items-center gap-1 uppercase hover:text-fg"
                        onClick={() => onSort(active && !desc ? `-${c.sortKey}` : c.sortKey!)}
                      >
                        {c.header}
                        {active ? (
                          desc ? <ArrowDown className="h-3 w-3" aria-hidden /> : <ArrowUp className="h-3 w-3" aria-hidden />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-50" aria-hidden />
                        )}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row._id} className="transition-colors hover:bg-primary/5">
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3 align-middle", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li key={row._id} className="space-y-2 p-4">
            {columns.map((c) => (
              <div key={c.key} className="flex items-start justify-between gap-4 text-sm">
                <span className="text-xs font-medium uppercase tracking-wide text-muted">{c.header}</span>
                <span className="text-right">{c.cell(row)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
