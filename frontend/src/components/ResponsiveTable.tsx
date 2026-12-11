import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { DURATIONS, EASE_DEFAULT, createStaggerContainer, useMotionEnabled } from '../lib/motion';

export interface Column<T> {
  id?: string;
  header: React.ReactNode;
  cell?: (item: T, index: number) => React.ReactNode;
  accessor?: (item: T, index: number) => React.ReactNode;
  accessorKey?: keyof T;
  sortValue?: (item: T) => string | number;
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
  isSticky?: boolean;
  mobileLabel?: string;
  mobilePriority?: 'title' | 'badge' | 'metric' | 'action' | 'hidden';
}

interface ResponsiveTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T, index: number) => string | number;
  renderCard?: (item: T, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
  containerClassName?: string;
  tableClassName?: string;
}

const rowVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATIONS.base, ease: EASE_DEFAULT },
  },
};

export function ResponsiveTable<T>({
  data,
  columns,
  keyExtractor,
  renderCard,
  emptyState,
  containerClassName = '',
  tableClassName = '',
}: ResponsiveTableProps<T>) {
  const motionEnabled = useMotionEnabled();
  const [sortState, setSortState] = useState<{ colIdx: number; dir: 'asc' | 'desc' } | null>(null);

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns[sortState.colIdx];
    if (!col) return data;

    return [...data].sort((a, b) => {
      const valA = col.sortValue
        ? col.sortValue(a)
        : col.accessorKey
          ? (a[col.accessorKey] as string | number)
          : '';
      const valB = col.sortValue
        ? col.sortValue(b)
        : col.accessorKey
          ? (b[col.accessorKey] as string | number)
          : '';
      if (valA === valB) return 0;
      const cmp = valA > valB ? 1 : -1;
      return sortState.dir === 'asc' ? cmp : -cmp;
    });
  }, [data, columns, sortState]);

  const handleSort = (idx: number, col: Column<T>) => {
    if (!col.sortable && !col.sortValue) return;
    setSortState((prev) => {
      if (!prev || prev.colIdx !== idx) return { colIdx: idx, dir: 'asc' };
      if (prev.dir === 'asc') return { colIdx: idx, dir: 'desc' };
      return null;
    });
  };

  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const renderDefaultCard = (item: T, index: number) => {
    const titleCol = columns.find((c) => c.mobilePriority === 'title');
    const badgeCols = columns.filter((c) => c.mobilePriority === 'badge');
    const metricCols = columns.filter((c) => c.mobilePriority === 'metric' || (!c.mobilePriority && c !== titleCol));
    const actionCol = columns.find((c) => c.mobilePriority === 'action');

    const getColContent = (col: Column<T>) => {
      if (col.accessor) return col.accessor(item, index);
      if (col.cell) return col.cell(item, index);
      if (col.accessorKey) return String(item[col.accessorKey] ?? '');
      return null;
    };

    return (
      <div
        key={keyExtractor(item, index)}
        className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3 hover:border-primary/30 transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {titleCol && (
              <div className="font-semibold text-foreground text-sm truncate">
                {getColContent(titleCol)}
              </div>
            )}
          </div>
          {badgeCols.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {badgeCols.map((bCol, i) => (
                <React.Fragment key={i}>{getColContent(bCol)}</React.Fragment>
              ))}
            </div>
          )}
        </div>

        {metricCols.length > 0 && (
          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/60">
            {metricCols.map((mCol, i) => {
              const label = mCol.mobileLabel || (typeof mCol.header === 'string' ? mCol.header : `Field ${i + 1}`);
              return (
                <div key={i} className="min-w-0 p-2 rounded-lg bg-secondary/30">
                  <span className="text-[10px] text-muted-foreground block uppercase font-medium truncate">
                    {label}
                  </span>
                  <div className="font-medium text-foreground mt-0.5 truncate">
                    {getColContent(mCol)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {actionCol && (
          <div className="pt-2 border-t border-border/60 flex justify-end">
            {getColContent(actionCol)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`space-y-4 ${containerClassName}`}>
      {/* Mobile Card Layout (< md) */}
      <div className="block md:hidden space-y-3">
        {sortedData.map((item, index) =>
          renderCard ? (
            <React.Fragment key={keyExtractor(item, index)}>
              {renderCard(item, index)}
            </React.Fragment>
          ) : (
            renderDefaultCard(item, index)
          )
        )}
      </div>

      {/* Desktop / Tablet Multi-Column Table (>= md) */}
      <div className="hidden md:block rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className={`w-full text-left text-xs ${tableClassName}`}>
            <thead className="sticky top-0 z-20 bg-secondary/80 dark:bg-secondary/90 backdrop-blur-md text-muted-foreground font-semibold border-b border-border">
              <tr>
                {columns.map((col, idx) => {
                  const isSortable = Boolean(col.sortable || col.sortValue);
                  const activeSort = sortState?.colIdx === idx ? sortState.dir : null;

                  return (
                    <th
                      key={col.id || idx}
                      onClick={() => handleSort(idx, col)}
                      className={`py-3 px-3 sm:px-3.5 whitespace-nowrap ${
                        isSortable ? 'cursor-pointer select-none hover:text-foreground transition-colors' : ''
                      } ${
                        col.isSticky ? 'sticky left-0 bg-secondary/95 dark:bg-secondary backdrop-blur-md z-20' : ''
                      } ${col.headerClassName || ''}`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.header}
                        {isSortable && (
                          <span className="inline-flex text-muted-foreground/70">
                            {activeSort === 'asc' ? (
                              <ArrowUp className="h-3 w-3 text-primary" />
                            ) : activeSort === 'desc' ? (
                              <ArrowDown className="h-3 w-3 text-primary" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-50" />
                            )}
                          </span>
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <motion.tbody
              variants={motionEnabled ? createStaggerContainer(0.04, 0.02) : undefined}
              initial={motionEnabled ? 'hidden' : false}
              animate={motionEnabled ? 'visible' : undefined}
              className="divide-y divide-border/60"
            >
              {sortedData.map((item, index) => (
                <motion.tr
                  key={keyExtractor(item, index)}
                  variants={motionEnabled ? rowVariants : undefined}
                  className="group relative hover:bg-primary/[0.04] dark:hover:bg-teal-400/[0.05] transition-colors duration-150"
                >
                  {columns.map((col, idx) => (
                    <td
                      key={col.id || idx}
                      className={`py-3 px-3 sm:px-3.5 relative ${
                        idx === 0
                          ? 'before:content-[""] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-full before:bg-primary before:origin-center before:scale-y-0 group-hover:before:scale-y-100 before:transition-transform before:duration-200'
                          : ''
                      } ${
                        col.isSticky ? 'sticky left-0 bg-card group-hover:bg-card z-10' : ''
                      } ${col.className || ''}`}
                    >
                      {col.accessor ? col.accessor(item, index) : col.cell ? col.cell(item, index) : col.accessorKey ? String(item[col.accessorKey] ?? '') : null}
                    </td>
                  ))}
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
