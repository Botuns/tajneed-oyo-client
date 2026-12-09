"use client";

import * as React from "react";
import { format } from "date-fns";
import { AlertTriangle } from "lucide-react";
import { ThreeMonthAbsence } from "@/app/types/attendance";

interface AbsenceAlertsProps {
    absences: ThreeMonthAbsence[];
    isLoading?: boolean;
}

const VISIBLE = 5;

/**
 * Officers who missed their last 3 consecutive meetings. The API only counts
 * meetings held since the current imarah began, so this stays empty until a
 * new Amila has had at least three meetings.
 */
export function AbsenceAlerts({ absences, isLoading }: AbsenceAlertsProps) {
    const [expanded, setExpanded] = React.useState(false);

    if (isLoading) {
        return <AbsenceAlertsSkeleton />;
    }

    if (absences.length === 0) {
        return null;
    }

    const shown = expanded ? absences : absences.slice(0, VISIBLE);

    return (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="flex items-center gap-3 border-b border-amber-200 p-4 dark:border-amber-500/25">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-500/20">
                    <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                        Attention required
                    </h3>
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        {absences.length} officer{absences.length > 1 ? "s" : ""} missed
                        their last 3 or more meetings in a row
                    </p>
                </div>
            </div>
            <ul className="divide-y divide-amber-200 dark:divide-amber-500/20">
                {shown.map((absence) => {
                    const { officer } = absence;
                    const last = absence.lastAttendance?.meetingDate;
                    return (
                        <li
                            key={officer._id}
                            className="flex items-start gap-3 p-4"
                        >
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                                {officer.firstName.charAt(0)}
                                {officer.lastName.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                                    <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                                        {officer.firstName} {officer.lastName}
                                    </p>
                                    <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                                        {absence.consecutiveAbsences} missed
                                    </span>
                                </div>
                                {officer.position && (
                                    <p className="truncate text-xs text-amber-800 dark:text-amber-200">
                                        {officer.position}
                                        {officer.uniqueCode ? ` · ${officer.uniqueCode}` : ""}
                                    </p>
                                )}
                                <p className="text-xs text-amber-700 dark:text-amber-300">
                                    Missed: {absence.months?.join(", ")}
                                </p>
                                <p className="text-xs text-amber-700/80 dark:text-amber-300/80">
                                    Last attended:{" "}
                                    {last ? format(new Date(last), "d MMM yyyy") : "no record"}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ul>
            {absences.length > VISIBLE && (
                <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="w-full border-t border-amber-200 p-3 text-center text-xs font-medium text-amber-800 hover:bg-amber-100/50 dark:border-amber-500/25 dark:text-amber-200 dark:hover:bg-amber-500/10"
                >
                    {expanded
                        ? "Show fewer"
                        : `Show all ${absences.length} officers`}
                </button>
            )}
        </div>
    );
}

export function AbsenceAlertsSkeleton() {
    return (
        <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-3">
                <div className="size-8 animate-pulse rounded-lg bg-muted" />
                <div className="space-y-1">
                    <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-48 animate-pulse rounded bg-muted" />
                </div>
            </div>
        </div>
    );
}
