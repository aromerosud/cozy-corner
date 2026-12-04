"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";

import { EmptyState } from "@/components/ui/EmptyState";
import type {
  CalendarData,
  CalendarItemKind,
  CalendarLayoutMode,
  CalendarScheduleEvent,
  CalendarViewMode,
} from "@/features/calendar/types/calendar";
import {
  MONTH_NAMES,
  SHORT_WEEKDAYS,
  addDays,
  buildEventsForDate,
  buildMonthCells,
  buildWeekDays,
  buildYearSummary,
  formatFullDate,
  formatShortDate,
  startOfLocalDay,
  toLocalDateKey,
} from "@/features/calendar/utils/calendar-dates";

interface CalendarWorkspaceProps {
  data: CalendarData;
}

const VIEW_MODES: ReadonlyArray<{ value: CalendarViewMode; label: string }> = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

const LAYOUT_MODES: ReadonlyArray<{ value: CalendarLayoutMode; label: string }> = [
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
];

type KindFilter = "all" | CalendarItemKind;

const KIND_FILTERS: ReadonlyArray<{ value: KindFilter; label: string }> = [
  { value: "all", label: "All items" },
  { value: "class", label: "Classes" },
  { value: "assignment", label: "Assignments" },
];

const DEFAULT_CUSTOM_TAGS = ["Exam", "Lab", "Study Group"] as const;

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function EventBadge({
  event,
  tags,
  onToggleTag,
  availableTags,
  compact = false,
}: {
  event: CalendarScheduleEvent;
  tags: string[];
  availableTags: string[];
  onToggleTag?: (sourceKey: string, tag: string) => void;
  compact?: boolean;
}) {
  const sourceKey = `${event.kind}:${event.sourceId}`;

  if (compact) {
    return (
      <Link
        href={event.href}
        className={`block truncate rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-warm ${focusRing}`}
        style={{ borderLeftWidth: "3px", borderLeftColor: event.color }}
        title={`${event.title} (${event.timeLabel})${event.hasConflict ? " — Schedule overlap" : ""}`}
      >
        {event.hasConflict ? "⚠ " : ""}
        {event.title}
      </Link>
    );
  }

  return (
    <article
      className="rounded-xl border border-border bg-surface p-3.5 shadow-xs transition-colors"
      style={{ borderLeftWidth: "4px", borderLeftColor: event.color }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-surface-warm px-2 py-0.5 text-[11px] font-medium text-muted">
              {event.kind === "class" ? "Class" : "Assignment"}
            </span>
            {event.hasConflict && (
              <span
                role="status"
                className="rounded-full border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700"
              >
                ⚠ Overlap
              </span>
            )}
            {event.kind === "assignment" && (
              <span className="rounded-full bg-sage/15 px-2 py-0.5 text-[11px] font-medium text-foreground">
                {event.completed ? "✓ Completed" : "Pending"}
              </span>
            )}
          </div>

          <h3 className="mt-1.5 text-sm font-semibold text-foreground">
            <Link
              href={event.href}
              className={`rounded hover:text-brand hover:underline ${focusRing}`}
            >
              {event.title}
            </Link>
          </h3>

          {event.subtitle && (
            <p className="mt-0.5 text-xs text-muted">{event.subtitle}</p>
          )}
        </div>

        <p className="shrink-0 text-xs font-medium text-muted">
          {event.timeLabel}
        </p>
      </div>

      {(tags.length > 0 || (onToggleTag && availableTags.length > 0)) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[11px] font-medium text-foreground"
            >
              #{tag}
              {onToggleTag && (
                <button
                  type="button"
                  onClick={() => onToggleTag(sourceKey, tag)}
                  aria-label={`Remove ${tag} tag from ${event.title}`}
                  className={`rounded-full px-0.5 text-muted hover:text-foreground ${focusRing}`}
                >
                  ×
                </button>
              )}
            </span>
          ))}

          {onToggleTag &&
            availableTags
              .filter((tag) => !tags.includes(tag))
              .slice(0, 3)
              .map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onToggleTag(sourceKey, tag)}
                  className={`rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-brand hover:text-foreground ${focusRing}`}
                >
                  + {tag}
                </button>
              ))}
        </div>
      )}
    </article>
  );
}

export function CalendarWorkspace({ data }: CalendarWorkspaceProps) {
  const isMounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [layoutMode, setLayoutMode] = useState<CalendarLayoutMode>("grid");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    startOfLocalDay(new Date()),
  );

  const [customTags, setCustomTags] = useState<string[]>([
    ...DEFAULT_CUSTOM_TAGS,
  ]);
  const [newTagInput, setNewTagInput] = useState("");
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [itemTags, setItemTags] = useState<Record<string, string[]>>({});

  const today = useMemo(() => startOfLocalDay(new Date()), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const filterEvents = useCallback(
    (events: CalendarScheduleEvent[]): CalendarScheduleEvent[] => {
      return events.filter((event) => {
        if (kindFilter !== "all" && event.kind !== kindFilter) {
          return false;
        }

        if (activeTagFilter) {
          const assigned = itemTags[`${event.kind}:${event.sourceId}`] ?? [];
          return assigned.includes(activeTagFilter);
        }

        return true;
      });
    },
    [kindFilter, activeTagFilter, itemTags],
  );

  const handleToggleItemTag = (sourceKey: string, tag: string) => {
    setItemTags((prev) => {
      const existing = prev[sourceKey] ?? [];
      const next = existing.includes(tag)
        ? existing.filter((item) => item !== tag)
        : [...existing, tag];
      return { ...prev, [sourceKey]: next };
    });
  };

  const handleCreateTag = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = newTagInput.trim().slice(0, 24);
    if (!cleaned) {
      return;
    }

    const alreadyExists = customTags.some(
      (tag) => tag.toLowerCase() === cleaned.toLowerCase(),
    );

    if (!alreadyExists) {
      setCustomTags((prev) => [...prev, cleaned]);
    }

    setNewTagInput("");
  };

  const navigatePeriod = (direction: -1 | 1) => {
    setAnchorDate((prev) => {
      if (viewMode === "day") {
        return addDays(prev, direction);
      }
      if (viewMode === "week") {
        return addDays(prev, direction * 7);
      }
      if (viewMode === "month") {
        return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      }
      return new Date(prev.getFullYear() + direction, prev.getMonth(), 1);
    });
  };

  const dayEvents = useMemo(
    () =>
      filterEvents(
        buildEventsForDate(anchorDate, data.classes, data.datedAssignments),
      ),
    [anchorDate, data, filterEvents],
  );

  const weekCells = useMemo(
    () =>
      buildWeekDays(
        anchorDate,
        todayKey,
        data.classes,
        data.datedAssignments,
      ).map((cell) => ({
        ...cell,
        events: filterEvents(cell.events),
      })),
    [anchorDate, todayKey, data, filterEvents],
  );

  const monthCells = useMemo(
    () =>
      buildMonthCells(
        anchorDate,
        todayKey,
        data.classes,
        data.datedAssignments,
      ).map((cell) => ({
        ...cell,
        events: filterEvents(cell.events),
      })),
    [anchorDate, todayKey, data, filterEvents],
  );

  const yearSummary = useMemo(() => {
    const filteredClasses =
      kindFilter === "assignment"
        ? []
        : activeTagFilter
          ? data.classes.filter((item) =>
              (itemTags[`class:${item.id}`] ?? []).includes(activeTagFilter),
            )
          : data.classes;

    const filteredAssignments =
      kindFilter === "class"
        ? []
        : activeTagFilter
          ? data.datedAssignments.filter((item) =>
              (itemTags[`assignment:${item.id}`] ?? []).includes(
                activeTagFilter,
              ),
            )
          : data.datedAssignments;

    return buildYearSummary(
      anchorDate.getFullYear(),
      filteredClasses,
      filteredAssignments,
    );
  }, [anchorDate, data, kindFilter, activeTagFilter, itemTags]);

  const periodHeading = useMemo(() => {
    if (!isMounted) {
      return "Loading calendar...";
    }

    if (viewMode === "day") {
      return formatFullDate(anchorDate);
    }

    if (viewMode === "week") {
      const first = weekCells[0]?.date ?? anchorDate;
      const last = weekCells[6]?.date ?? anchorDate;
      return `${formatShortDate(first)} – ${formatShortDate(last)}, ${last.getFullYear()}`;
    }

    if (viewMode === "month") {
      return `${MONTH_NAMES[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;
    }

    return String(anchorDate.getFullYear());
  }, [anchorDate, isMounted, viewMode, weekCells]);

  const hasAnyScheduledInView = useMemo(() => {
    if (viewMode === "day") {
      return dayEvents.length > 0;
    }
    if (viewMode === "week") {
      return weekCells.some((cell) => cell.events.length > 0);
    }
    if (viewMode === "month") {
      return monthCells.some(
        (cell) => cell.inCurrentMonth && cell.events.length > 0,
      );
    }
    return yearSummary.some(
      (month) => month.classSessions > 0 || month.assignmentsDue > 0,
    );
  }, [dayEvents, monthCells, viewMode, weekCells, yearSummary]);

  const totalItemsExist =
    data.classes.length > 0 || data.datedAssignments.length > 0;

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Header & Primary Controls */}
        <section
          aria-label="Calendar controls"
          className="rounded-2xl border border-border bg-surface-warm p-5 sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Academic Schedule
              </p>
              <h1 className="mt-1 font-serif text-2xl font-bold text-foreground sm:text-3xl">
                Calendar
              </h1>
              <p className="mt-1 text-sm text-muted">
                View your recurring classes and dated assignments across Day,
                Week, Month, and Year layouts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard/classes"
                className={`inline-flex min-h-10 items-center justify-center rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-background ${focusRing}`}
              >
                Manage Classes
              </Link>
              <Link
                href="/dashboard/assignments"
                className={`inline-flex min-h-10 items-center justify-center rounded-xl bg-brand px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover ${focusRing}`}
              >
                Manage Assignments
              </Link>
            </div>
          </div>

          {/* Navigation + View / Layout Switchers */}
          <div className="mt-5 flex flex-col justify-between gap-4 border-t border-border pt-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigatePeriod(-1)}
                aria-label={`Previous ${viewMode}`}
                className={`inline-flex min-h-10 items-center rounded-xl border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-background ${focusRing}`}
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(today)}
                className={`inline-flex min-h-10 items-center rounded-xl border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-background ${focusRing}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => navigatePeriod(1)}
                aria-label={`Next ${viewMode}`}
                className={`inline-flex min-h-10 items-center rounded-xl border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-background ${focusRing}`}
              >
                Next →
              </button>

              <h2
                aria-live="polite"
                className="ml-1 font-serif text-lg font-semibold text-foreground sm:text-xl"
              >
                {periodHeading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* View Mode Switcher */}
              <div
                role="group"
                aria-label="Calendar view mode"
                className="inline-flex rounded-xl border border-border bg-surface p-1"
              >
                {VIEW_MODES.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={viewMode === mode.value}
                    onClick={() => setViewMode(mode.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      viewMode === mode.value
                        ? "bg-brand text-white"
                        : "text-muted hover:text-foreground"
                    } ${focusRing}`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {/* Grid / List Switcher */}
              <div
                role="group"
                aria-label="Calendar layout mode"
                className="inline-flex rounded-xl border border-border bg-surface p-1"
              >
                {LAYOUT_MODES.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={layoutMode === mode.value}
                    onClick={() => setLayoutMode(mode.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      layoutMode === mode.value
                        ? "bg-brand text-white"
                        : "text-muted hover:text-foreground"
                    } ${focusRing}`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Filters & Custom Tags */}
          <div className="mt-4 flex flex-col justify-between gap-3 border-t border-border/70 pt-4 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">Show:</span>
              {KIND_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={kindFilter === filter.value}
                  onClick={() => setKindFilter(filter.value)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    kindFilter === filter.value
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-surface text-foreground hover:bg-background"
                  } ${focusRing}`}
                >
                  {filter.label}
                </button>
              ))}

              <span className="ml-1 text-xs font-medium text-muted">Tags:</span>
              <button
                type="button"
                aria-pressed={activeTagFilter === null}
                onClick={() => setActiveTagFilter(null)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeTagFilter === null
                    ? "border-brand bg-brand/15 text-foreground"
                    : "border-border bg-surface text-muted hover:text-foreground"
                } ${focusRing}`}
              >
                Any tag
              </button>
              {customTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={activeTagFilter === tag}
                  onClick={() =>
                    setActiveTagFilter((prev) => (prev === tag ? null : tag))
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    activeTagFilter === tag
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  } ${focusRing}`}
                >
                  #{tag}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleCreateTag}
              className="flex items-center gap-2"
            >
              <label htmlFor="calendar-new-tag" className="sr-only">
                Add custom tag
              </label>
              <input
                id="calendar-new-tag"
                type="text"
                value={newTagInput}
                onChange={(event) => setNewTagInput(event.target.value)}
                placeholder="New custom tag..."
                maxLength={24}
                className={`w-40 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-foreground placeholder:text-muted ${focusRing}`}
              />
              <button
                type="submit"
                className={`rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-background ${focusRing}`}
              >
                Add tag
              </button>
            </form>
          </div>
        </section>

        {/* Main Calendar Body */}
        <section
          aria-label={`${viewMode} calendar view`}
          className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
        >
          {!isMounted ? (
            <p role="status" className="py-12 text-center text-sm text-muted">
              Loading your local calendar schedule...
            </p>
          ) : !totalItemsExist ? (
            <EmptyState
              title="Your calendar is clear"
              description="Add your classes and dated assignments to see your Day, Week, Month, and Year schedule."
              actionLabel="Add Class"
              actionHref="/dashboard/classes"
            />
          ) : !hasAnyScheduledInView ? (
            <EmptyState
              title="No schedule items for this period"
              description={
                activeTagFilter
                  ? `No classes or assignments tagged #${activeTagFilter} fall in this period. Clear the tag filter or switch dates.`
                  : "Nothing is scheduled here yet. Switch dates or add classes and assignments to fill your schedule."
              }
              actionLabel={activeTagFilter ? "Clear Tag Filter" : "Add Class"}
              actionHref={activeTagFilter ? undefined : "/dashboard/classes"}
              onAction={
                activeTagFilter ? () => setActiveTagFilter(null) : undefined
              }
            />
          ) : (
            <>
              {/* DAY VIEW */}
              {viewMode === "day" && (
                <div
                  className={
                    layoutMode === "grid"
                      ? "grid grid-cols-1 gap-4 md:grid-cols-2"
                      : "space-y-3"
                  }
                >
                  {dayEvents.map((event) => (
                    <EventBadge
                      key={event.id}
                      event={event}
                      tags={itemTags[`${event.kind}:${event.sourceId}`] ?? []}
                      availableTags={customTags}
                      onToggleTag={handleToggleItemTag}
                    />
                  ))}
                </div>
              )}

              {/* WEEK VIEW */}
              {viewMode === "week" &&
                (layoutMode === "grid" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-7">
                    {weekCells.map((cell) => (
                      <section
                        key={cell.dateKey}
                        aria-label={formatFullDate(cell.date)}
                        className={`flex min-h-56 flex-col rounded-xl border p-3 ${
                          cell.isToday
                            ? "border-brand bg-surface-warm"
                            : "border-border bg-background"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setAnchorDate(cell.date);
                            setViewMode("day");
                          }}
                          className={`mb-3 flex items-baseline justify-between rounded-lg px-1 py-0.5 text-left transition-colors hover:text-brand ${focusRing}`}
                        >
                          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                            {SHORT_WEEKDAYS[cell.date.getDay()]}
                          </span>
                          <span
                            className={`text-sm font-bold ${
                              cell.isToday ? "text-brand" : "text-foreground"
                            }`}
                          >
                            {cell.date.getDate()}
                          </span>
                        </button>

                        {cell.events.length === 0 ? (
                          <p className="text-xs text-muted">No items</p>
                        ) : (
                          <div className="space-y-2">
                            {cell.events.map((event) => (
                              <EventBadge
                                key={event.id}
                                event={event}
                                tags={
                                  itemTags[`${event.kind}:${event.sourceId}`] ??
                                  []
                                }
                                availableTags={customTags}
                                onToggleTag={handleToggleItemTag}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {weekCells
                      .filter((cell) => cell.events.length > 0)
                      .map((cell) => (
                        <section
                          key={cell.dateKey}
                          className="rounded-xl border border-border bg-background p-4"
                        >
                          <h3 className="mb-3 font-serif text-base font-semibold text-foreground">
                            {formatFullDate(cell.date)}
                            {cell.isToday && (
                              <span className="ml-2 rounded-full bg-brand/15 px-2 py-0.5 font-sans text-xs font-medium text-brand">
                                Today
                              </span>
                            )}
                          </h3>
                          <div className="space-y-2.5">
                            {cell.events.map((event) => (
                              <EventBadge
                                key={event.id}
                                event={event}
                                tags={
                                  itemTags[`${event.kind}:${event.sourceId}`] ??
                                  []
                                }
                                availableTags={customTags}
                                onToggleTag={handleToggleItemTag}
                              />
                            ))}
                          </div>
                        </section>
                      ))}
                  </div>
                ))}

              {/* MONTH VIEW */}
              {viewMode === "month" &&
                (layoutMode === "grid" ? (
                  <div>
                    <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-wide text-muted">
                      {SHORT_WEEKDAYS.map((day) => (
                        <div key={day} className="py-1">
                          {day}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-2">
                      {monthCells.map((cell) => (
                        <div
                          key={cell.dateKey}
                          className={`min-h-28 rounded-xl border p-2 ${
                            cell.isToday
                              ? "border-brand bg-surface-warm"
                              : cell.inCurrentMonth
                                ? "border-border bg-background"
                                : "border-border/50 bg-surface-warm/40 opacity-60"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setAnchorDate(cell.date);
                              setViewMode("day");
                            }}
                            aria-label={`Open Day view for ${formatFullDate(cell.date)}`}
                            className={`mb-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition-colors hover:bg-brand hover:text-white ${
                              cell.isToday
                                ? "bg-brand text-white"
                                : "text-foreground"
                            } ${focusRing}`}
                          >
                            {cell.date.getDate()}
                          </button>

                          <div className="space-y-1">
                            {cell.events.slice(0, 3).map((event) => (
                              <EventBadge
                                key={event.id}
                                event={event}
                                tags={[]}
                                availableTags={[]}
                                compact
                              />
                            ))}
                            {cell.events.length > 3 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAnchorDate(cell.date);
                                  setViewMode("day");
                                }}
                                className={`block w-full rounded px-1 text-left text-[11px] font-medium text-brand hover:underline ${focusRing}`}
                              >
                                +{cell.events.length - 3} more
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {monthCells
                      .filter(
                        (cell) => cell.inCurrentMonth && cell.events.length > 0,
                      )
                      .map((cell) => (
                        <section
                          key={cell.dateKey}
                          className="rounded-xl border border-border bg-background p-4"
                        >
                          <h3 className="mb-3 font-serif text-base font-semibold text-foreground">
                            {formatFullDate(cell.date)}
                          </h3>
                          <div className="space-y-2.5">
                            {cell.events.map((event) => (
                              <EventBadge
                                key={event.id}
                                event={event}
                                tags={
                                  itemTags[`${event.kind}:${event.sourceId}`] ??
                                  []
                                }
                                availableTags={customTags}
                                onToggleTag={handleToggleItemTag}
                              />
                            ))}
                          </div>
                        </section>
                      ))}
                  </div>
                ))}

              {/* YEAR VIEW */}
              {viewMode === "year" && (
                <div
                  className={
                    layoutMode === "grid"
                      ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                      : "space-y-3"
                  }
                >
                  {yearSummary.map((month) => {
                    const isCurrentMonth =
                      anchorDate.getFullYear() === today.getFullYear() &&
                      month.monthIndex === today.getMonth();

                    return (
                      <button
                        key={month.monthName}
                        type="button"
                        onClick={() => {
                          setAnchorDate(
                            new Date(
                              anchorDate.getFullYear(),
                              month.monthIndex,
                              1,
                            ),
                          );
                          setViewMode("month");
                        }}
                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors hover:border-brand ${
                          isCurrentMonth
                            ? "border-brand bg-surface-warm"
                            : "border-border bg-background"
                        } ${focusRing}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-serif text-base font-semibold text-foreground">
                            {month.monthName}
                          </h3>
                          {isCurrentMonth && (
                            <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[11px] font-medium text-brand">
                              Current
                            </span>
                          )}
                        </div>

                        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-lg border border-border bg-surface px-2.5 py-2">
                            <dt className="text-muted">Class sessions</dt>
                            <dd className="mt-0.5 text-base font-bold text-foreground">
                              {month.classSessions}
                            </dd>
                          </div>
                          <div className="rounded-lg border border-border bg-surface px-2.5 py-2">
                            <dt className="text-muted">Assignments due</dt>
                            <dd className="mt-0.5 text-base font-bold text-foreground">
                              {month.assignmentsDue}
                            </dd>
                          </div>
                        </dl>

                        {month.conflictDays > 0 && (
                          <p className="mt-2 text-xs font-medium text-red-700">
                            ⚠ {month.conflictDays} day
                            {month.conflictDays === 1 ? "" : "s"} with class
                            overlaps
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>

        {/* Undated Assignments (kept off fabricated calendar dates) */}
        {data.undatedAssignments.length > 0 && (
          <section
            aria-labelledby="undated-assignments-heading"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="undated-assignments-heading"
                  className="font-serif text-lg font-semibold text-foreground"
                >
                  Undated Assignments ({data.undatedAssignments.length})
                </h2>
                <p className="text-xs text-muted">
                  Assignments without a due date stay listed here rather than
                  being placed on a guessed calendar date.
                </p>
              </div>
              <Link
                href="/dashboard/assignments"
                className={`rounded text-sm font-medium text-brand hover:underline ${focusRing}`}
              >
                Set due dates
              </Link>
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.undatedAssignments.map((assignment) => (
                <li
                  key={assignment.id}
                  className="rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      {assignment.className ?? "No class assigned"}
                    </span>
                    <span className="rounded-full bg-surface-warm px-2 py-0.5 text-[11px] font-medium text-foreground">
                      {assignment.completed ? "✓ Completed" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {assignment.title}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
