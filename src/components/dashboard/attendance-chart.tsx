"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { BarChart3 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AttendanceTrendPoint } from "@/hooks/dashboard/use-dashboard";

interface AttendanceChartProps {
    data: AttendanceTrendPoint[];
}

const GRID = [100, 75, 50, 25, 0];

/**
 * Attendance rate (% of expected officers present) at recent meetings.
 * Each bar links to its meeting.
 */
export function AttendanceChart({ data }: AttendanceChartProps) {
    const average = data.length
        ? Math.round(data.reduce((sum, d) => sum + d.rate, 0) / data.length)
        : 0;

    return (
        <div className="min-w-0 rounded-xl border border-border bg-card p-5">
            <div className="mb-1 flex items-center justify-between gap-3">
                <h3 className="section-header">Attendance trend</h3>
                <Link
                    href="/dashboard/meetings"
                    className="text-xs font-medium text-primary hover:underline"
                >
                    View all
                </Link>
            </div>
            <p className="mb-6 text-xs text-muted-foreground">
                Officers present at the last {data.length || ""} meeting
                {data.length === 1 ? "" : "s"}
            </p>

            {data.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-center">
                    <BarChart3 className="size-6 text-muted-foreground" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-foreground">No meetings held yet</p>
                    <p className="max-w-xs text-xs text-muted-foreground">
                        The chart fills in after the first meeting with check-ins.
                    </p>
                </div>
            ) : (
                <>
                    <div
                        className="relative mt-6 h-48"
                        role="img"
                        aria-label={`Attendance rate: ${data
                            .map((d) => `${format(new Date(d.date), "MMMM yyyy")} ${d.rate}%`)
                            .join(", ")}. Average ${average}%.`}
                    >
                        {/* Grid lines and y-axis labels */}
                        {GRID.map((value) => (
                            <div
                                key={value}
                                className="absolute inset-x-0 flex items-center"
                                style={{ bottom: `${value}%`, transform: "translateY(50%)" }}
                            >
                                <span className="w-9 pr-2 text-right text-[10px] tabular-nums text-muted-foreground">
                                    {value}%
                                </span>
                                <div
                                    className={cn(
                                        "h-px flex-1",
                                        value === 0 ? "bg-border" : "bg-border/60"
                                    )}
                                />
                            </div>
                        ))}

                        {/* Average line */}
                        <div
                            className="absolute left-9 right-0 border-t border-dashed border-muted-foreground/60"
                            style={{ bottom: `${average}%` }}
                            aria-hidden
                        >
                            <span className="absolute -top-4 right-0 rounded bg-card px-1 text-[10px] font-medium text-muted-foreground">
                                Avg {average}%
                            </span>
                        </div>

                        {/* Bars */}
                        <div className="absolute inset-y-0 left-9 right-0 flex items-end gap-2 px-1 sm:gap-4 sm:px-2">
                            {data.map((point, index) => {
                                const latest = index === data.length - 1;
                                const label = `${format(new Date(point.date), "MMMM yyyy")}: ${point.present} of ${point.expected} officers (${point.rate}%)`;
                                return (
                                    <Link
                                        key={point.meetingId}
                                        href={`/dashboard/meetings/${point.meetingId}`}
                                        title={label}
                                        aria-label={label}
                                        className="group flex h-full flex-1 flex-col items-center justify-end rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        <div
                                            className={cn(
                                                "relative w-full max-w-12 rounded-t-md transition-colors",
                                                latest
                                                    ? "bg-primary group-hover:bg-primary/90"
                                                    : "bg-primary/55 group-hover:bg-primary/70"
                                            )}
                                            style={{
                                                height: `${Math.max(point.rate, 0)}%`,
                                                minHeight: point.rate > 0 ? 3 : 0,
                                            }}
                                        >
                                            <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-semibold tabular-nums text-foreground">
                                                {point.rate}%
                                            </span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    {/* X-axis labels */}
                    <div className="ml-9 mt-2 flex gap-2 px-1 sm:gap-4 sm:px-2">
                        {data.map((point) => (
                            <div
                                key={point.meetingId}
                                className="flex-1 text-center text-[10px] text-muted-foreground"
                            >
                                {format(new Date(point.date), "MMM")}
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <div className="size-2.5 rounded-sm bg-primary" />
                                <span className="text-xs text-muted-foreground">Latest meeting</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="size-2.5 rounded-sm bg-primary/55" />
                                <span className="text-xs text-muted-foreground">Earlier</span>
                            </div>
                        </div>
                        <span className="text-xs font-medium text-foreground">
                            Average: {average}%
                        </span>
                    </div>
                </>
            )}
        </div>
    );
}

const SKELETON_HEIGHTS = [55, 70, 45, 80, 60, 72];

export function AttendanceChartSkeleton() {
    return (
        <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-6 flex items-center justify-between">
                <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                <div className="h-4 w-16 animate-pulse rounded bg-muted" />
            </div>
            <div className="mt-6 flex h-48 items-end gap-4 pl-9">
                {SKELETON_HEIGHTS.map((height, i) => (
                    <div key={i} className="flex h-full flex-1 flex-col items-center justify-end">
                        <div
                            className="w-full max-w-12 animate-pulse rounded-t-md bg-muted"
                            style={{ height: `${height}%` }}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}
